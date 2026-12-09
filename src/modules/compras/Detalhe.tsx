import { useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Ban, CheckCircle2, HelpCircle, Loader2, Send, ShieldX, ThumbsDown, ThumbsUp, Truck, UserCheck, X } from "lucide-react";
import { api } from "../../services/api";
import { useSession } from "../../stores/workspace";
import {
  CONDICAO, DECISAO, STATUS, STATUS_ITEM, atrasado, data, dataHora, dinheiro, msgErro, qtd,
  type Aprovacao, type Detalhe, type Item,
} from "./comum";
import { LinhaDoTempo, Selo, ehUrgente } from "./partes";

type Modo = "solicitante" | "painel";
type Props = { id: number; modo: Modo; onFechar: () => void; onMsg: (t: string) => void };

const FINAIS = ["concluida", "rejeitada", "cancelada"];

export default function DetalhePedido({ id, modo, onFechar, onMsg }: Props) {
  const qc = useQueryClient();
  const meuId = useSession((s) => s.user?.id);
  const q = useQuery({
    queryKey: ["compras", "detalhe", modo, id],
    queryFn: async () => (await api.get<Detalhe>(modo === "painel" ? `/purchase-requests/${id}` : `/purchase-requests/my/${id}`)).data,
    refetchInterval: 20000,
  });
  const d = q.data;
  const perm = d?.permissions || {};
  const [erro, setErro] = useState("");

  const atualizar = (novo?: Detalhe) => {
    if (novo?.request) qc.setQueryData(["compras", "detalhe", modo, id], modo === "painel" ? novo : { ...novo, permissions: d?.permissions });
    void qc.invalidateQueries({ queryKey: ["compras"] });
  };
  const executar = useMutation({
    mutationFn: async (f: () => Promise<{ data: Detalhe } | { data: unknown }>) => (await f()).data as Detalhe,
    onSuccess: (novo) => { setErro(""); atualizar(novo); },
    onError: (e) => setErro(msgErro(e)),
  });
  const rodar = (f: () => Promise<{ data: unknown }>, ok: string) => executar.mutate(f, { onSuccess: () => onMsg(ok) });

  if (q.isPending) return <Casca onFechar={onFechar} titulo="Carregando…"><div className="cp-sec"><Loader2 className="cp-spin" /></div></Casca>;
  if (q.isError || !d?.request) return <Casca onFechar={onFechar} titulo="Solicitação"><div className="cp-erro"><AlertCircle size={16} />{msgErro(q.error, "Não foi possível abrir esta solicitação.")}</div></Casca>;

  const r = d.request;
  const final = FINAIS.includes(r.status);
  const veredito = d.approvals?.[0];
  const ocupado = executar.isPending;

  return (
    <Casca
      onFechar={onFechar}
      titulo={r.code || "Rascunho"}
      subtitulo={<><Selo status={r.status} urgente={ehUrgente(r)} />{atrasado(r) ? <span className="cp-atraso" style={{ marginLeft: 8 }}>Atrasada</span> : null}</>}
    >
      {erro ? <div className="cp-erro"><AlertCircle size={16} />{erro}</div> : null}

      {veredito ? <Veredito a={veredito} /> : null}

      {modo === "painel" && perm["purchase_approval.manage"] && !final && r.status !== "rascunho" ? (
        <BarraDecisao ocupado={ocupado} onDecidir={(decision, justification) => rodar(() => api.post(`/purchase-requests/${id}/approvals`, { decision, justification }), `Decisão registrada: ${DECISAO[decision].rotulo.toLowerCase()}. O solicitante foi avisado.`)} />
      ) : null}

      <div className="cp-sec"><h3>Andamento</h3><LinhaDoTempo status={r.status} /></div>

      <div className="cp-sec">
        <h3>Dados do pedido</h3>
        <div className="cp-grade">
          {modo === "painel" ? <div><span>Solicitante</span>{r.requester?.nome || "—"}</div> : null}
          <div><span>Setor</span>{r.department?.name || r.requester?.department_name || "—"}</div>
          <div><span>Precisa até</span>{data(r.needed_at)}</div>
          <div><span>Criada em</span>{dataHora(r.created_at)}</div>
          {modo === "painel" ? <div><span>Responsável</span>{r.assigned_user?.nome || "Ninguém ainda"}</div> : null}
          {modo === "painel" && r.estimated_total != null ? <div><span>Estimado</span>{dinheiro(r.estimated_total)}</div> : null}
        </div>
        {r.justification ? <p style={{ margin: "8px 0 0", color: "var(--ink-2)" }}><b>Justificativa:</b> {r.justification}</p> : null}
        {r.notes ? <p style={{ margin: "4px 0 0", color: "var(--ink-2)" }}><b>Observações:</b> {r.notes}</p> : null}
        {r.cancellation_reason ? <p style={{ margin: "4px 0 0", color: "var(--danger)" }}><b>Motivo do cancelamento:</b> {r.cancellation_reason}</p> : null}
      </div>

      {modo === "painel" && !final && r.status !== "rascunho" ? (
        <AcoesPainel d={d} meuId={meuId} ocupado={ocupado} rodar={rodar} />
      ) : null}

      <div className="cp-sec">
        <h3>Itens ({d.items.length})</h3>
        <TabelaItens itens={d.items} />
        {modo === "painel" && perm["purchase_quote.manage"] && !final ? <Cotacoes itens={d.items} verValores={!!perm["purchase_financial.view"]} ocupado={ocupado} rodar={rodar} /> : null}
        {modo === "painel" && perm["purchase_order.manage"] && ["aprovada_para_compra", "compra_realizada", "recebida_parcialmente"].includes(r.status) ? <RegistrarCompra id={id} itens={d.items} ocupado={ocupado} rodar={rodar} /> : null}
        {modo === "painel" && perm["purchase_receipt.manage"] && ["compra_realizada", "recebida_parcialmente"].includes(r.status) ? <Recebimento itens={d.items} pedidos={d.orders || []} ocupado={ocupado} rodar={rodar} /> : null}
      </div>

      <Conversa id={id} modo={modo} comentarios={d.comments} meuId={meuId} ocupado={ocupado} rodar={rodar} />

      {modo === "solicitante" ? <AcoesSolicitante id={id} status={r.status} ocupado={ocupado} rodar={rodar} /> : null}

      <details className="cp-sec">
        <summary style={{ cursor: "pointer", fontWeight: 700, color: "var(--ink-3)" }}>Histórico ({d.history?.length || 0})</summary>
        <ul className="cp-hist" style={{ marginTop: 8 }}>
          {(d.history || []).map((h) => <li key={h.id}>{dataHora(h.created_at)} · {h.user?.nome || "Sistema"} · {h.action}</li>)}
        </ul>
      </details>
    </Casca>
  );
}

function Casca({ titulo, subtitulo, onFechar, children }: { titulo: string; subtitulo?: React.ReactNode; onFechar: () => void; children: React.ReactNode }) {
  // Fora da página animada (transform quebra o position: fixed) e abaixo da barra de título do Windows.
  return createPortal(
    <div className="cp-fundo" onMouseDown={(e) => { if (e.target === e.currentTarget) onFechar(); }}>
      <aside className="cp-gaveta" role="dialog" aria-modal="true" aria-label={`Solicitação ${titulo}`}>
        <header className="cp-gaveta-topo">
          <div><h2>{titulo}</h2>{subtitulo}</div>
          <button type="button" className="btn btn--ghost btn--icon" onClick={onFechar} aria-label="Fechar"><X size={18} /></button>
        </header>
        <div className="cp-gaveta-corpo">{children}</div>
      </aside>
    </div>,
    document.body,
  );
}

function Veredito({ a }: { a: Aprovacao }) {
  const v = DECISAO[a.decision];
  const Icone = a.decision === "aprovado" ? ThumbsUp : a.decision === "rejeitado" ? ThumbsDown : HelpCircle;
  return (
    <div className={`cp-veredito ${v.tom}`}>
      <span className="cp-veredito-icone"><Icone size={22} /></span>
      <div>
        <strong>{v.rotulo}</strong>
        <small>por {a.approver?.nome || "um administrador"} em {dataHora(a.decided_at)}</small>
        {a.justification ? <p>{a.justification}</p> : null}
      </div>
    </div>
  );
}

function BarraDecisao({ onDecidir, ocupado }: { onDecidir: (d: "aprovado" | "rejeitado" | "ajustes", j: string) => void; ocupado: boolean }) {
  const [escolha, setEscolha] = useState<"aprovado" | "rejeitado" | "ajustes" | null>(null);
  const [just, setJust] = useState("");
  const [tentou, setTentou] = useState(false);
  const exige = escolha === "rejeitado" || escolha === "ajustes";
  const falta = exige && !just.trim();
  return (
    <section className="cp-decisao">
      <h3>Sua decisão</h3>
      <div className="cp-decisao-botoes">
        <button type="button" className={`cp-dec ok${escolha === "aprovado" ? " on" : ""}`} onClick={() => setEscolha("aprovado")}><ThumbsUp size={16} /> Aprovar</button>
        <button type="button" className={`cp-dec aviso${escolha === "ajustes" ? " on" : ""}`} onClick={() => setEscolha("ajustes")}><HelpCircle size={16} /> Pedir ajustes</button>
        <button type="button" className={`cp-dec perigo${escolha === "rejeitado" ? " on" : ""}`} onClick={() => setEscolha("rejeitado")}><ThumbsDown size={16} /> Reprovar</button>
      </div>
      {escolha ? (
        <>
          <textarea rows={3} value={just} onChange={(e) => setJust(e.target.value)} placeholder={exige ? "Explique o motivo (obrigatório) — o solicitante vai ler." : "Observação para o solicitante (opcional)"} style={tentou && falta ? { borderColor: "var(--danger)" } : undefined} />
          {tentou && falta ? <small style={{ color: "var(--danger)", fontWeight: 700 }}>Escreva o motivo para continuar.</small> : null}
          <div className="cp-btn-row">
            <button type="button" className="btn btn--primary" disabled={ocupado} onClick={() => { if (falta) { setTentou(true); return; } onDecidir(escolha, just.trim()); setEscolha(null); setJust(""); setTentou(false); }}>
              {ocupado ? <Loader2 size={15} className="cp-spin" /> : <CheckCircle2 size={15} />} Confirmar {DECISAO[escolha].verbo.toLowerCase()}
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => { setEscolha(null); setTentou(false); }}>Cancelar</button>
          </div>
        </>
      ) : <small style={{ color: "var(--ink-3)" }}>Escolha uma opção. Quem pediu recebe a resposta aqui e no Chat Interno.</small>}
    </section>
  );
}

function TabelaItens({ itens }: { itens: Item[] }) {
  return (
    <div className="cp-rolagem">
      <table className="cp-tabela">
        <thead><tr><th>Item</th><th className="cp-num">Pedido</th><th className="cp-num">Aprovado</th><th className="cp-num">Recebido</th><th>Situação</th></tr></thead>
        <tbody>
          {itens.map((i) => (
            <tr key={i.id}>
              <td><b>{i.description}</b><small>{[i.category_name, i.brand, i.model].filter(Boolean).join(" · ") || "—"}</small>{i.purchase_reason ? <small>Motivo: {i.purchase_reason}</small> : null}</td>
              <td className="cp-num">{qtd(i.requested_quantity)} {i.unit}</td>
              <td className="cp-num">{qtd(i.approved_quantity)}</td>
              <td className="cp-num">{qtd(i.received_quantity)}</td>
              <td><span className="cp-selo">{STATUS_ITEM[i.item_status] || i.item_status}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type Rodar = (f: () => Promise<{ data: unknown }>, ok: string) => void;

function AcoesPainel({ d, meuId, ocupado, rodar }: { d: Detalhe; meuId?: number; ocupado: boolean; rodar: Rodar }) {
  const perm = d.permissions || {};
  const r = d.request;
  const [novo, setNovo] = useState("");
  const [motivo, setMotivo] = useState("");
  const precisaMotivo = ["rejeitada", "cancelada"].includes(novo);
  return (
    <div className="cp-sec">
      <h3>Atendimento</h3>
      <div className="cp-btn-row">
        {perm["purchase_request.assign"] && r.assigned_user?.id !== meuId ? (
          <button type="button" className="btn btn--outline btn--sm" disabled={ocupado} onClick={() => rodar(() => api.post(`/purchase-requests/${r.id}/assign`, { assigned_user_id: meuId }), "Você assumiu esta solicitação.")}><UserCheck size={15} /> Assumir</button>
        ) : null}
        {perm["purchase_request.change_status"] ? (
          <>
            <select value={novo} onChange={(e) => setNovo(e.target.value)} style={{ width: "auto" }} aria-label="Mudar situação">
              <option value="">Mudar situação…</option>
              {Object.entries(STATUS).filter(([k]) => k !== r.status && k !== "rascunho").map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            {novo ? (
              <>
                {precisaMotivo ? <input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Motivo (obrigatório)" style={{ width: 220 }} /> : null}
                <button type="button" className="btn btn--primary btn--sm" disabled={ocupado || (precisaMotivo && !motivo.trim())} onClick={() => { rodar(() => api.post(`/purchase-requests/${r.id}/status`, { status: novo, justification: motivo.trim() }), `Situação alterada para ${STATUS[novo].toLowerCase()}.`); setNovo(""); setMotivo(""); }}>Aplicar</button>
              </>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  );
}

function Cotacoes({ itens, verValores, ocupado, rodar }: { itens: Item[]; verValores: boolean; ocupado: boolean; rodar: Rodar }) {
  const [aberto, setAberto] = useState<number | null>(null);
  const [f, setF] = useState({ supplier_name: "", unit_price: "", quantity: "", delivery_days: "" });
  return (
    <div className="cp-sec" style={{ marginTop: 12 }}>
      <h3>Cotações</h3>
      {itens.map((i) => (
        <div key={i.id} style={{ marginBottom: 10 }}>
          <div className="cp-btn-row" style={{ justifyContent: "space-between" }}>
            <b style={{ fontSize: "var(--fs-md)" }}>{i.description}</b>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setAberto(aberto === i.id ? null : i.id); setF({ supplier_name: "", unit_price: "", quantity: String(i.requested_quantity), delivery_days: "" }); }}>{aberto === i.id ? "Fechar" : "Adicionar cotação"}</button>
          </div>
          {(i.quotes || []).map((c) => (
            <div key={c.id} className={`cp-cotacao${c.status === "selecionada" ? " escolhida" : ""}`}>
              <span><b>{c.supplier_name || "Fornecedor"}</b>{verValores ? ` · ${dinheiro(c.unit_price)}/un` : ""}{c.delivery_days ? ` · ${c.delivery_days} dia(s)` : ""}</span>
              {c.status === "selecionada" ? <span className="cp-selo ok">Escolhida</span> : <button type="button" className="btn btn--outline btn--sm" disabled={ocupado} onClick={() => rodar(() => api.post(`/purchase-quotes/${c.id}/select`), "Cotação escolhida.")}>Escolher</button>}
            </div>
          ))}
          {aberto === i.id ? (
            <div className="cp-mini">
              <label>Fornecedor<input value={f.supplier_name} onChange={(e) => setF({ ...f, supplier_name: e.target.value })} /></label>
              <label>Preço unitário (R$)<input type="number" min="0" step="0.01" value={f.unit_price} onChange={(e) => setF({ ...f, unit_price: e.target.value })} /></label>
              <label>Quantidade<input type="number" min="0" step="0.001" value={f.quantity} onChange={(e) => setF({ ...f, quantity: e.target.value })} /></label>
              <label>Prazo (dias)<input type="number" min="0" value={f.delivery_days} onChange={(e) => setF({ ...f, delivery_days: e.target.value })} /></label>
              <button type="button" className="btn btn--primary btn--sm" style={{ alignSelf: "end" }} disabled={ocupado || !f.supplier_name.trim() || !(Number(f.unit_price) > 0)} onClick={() => { rodar(() => api.post(`/purchase-request-items/${i.id}/quotes`, f), "Cotação registrada."); setAberto(null); }}>Salvar</button>
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}

function RegistrarCompra({ id, itens, ocupado, rodar }: { id: number; itens: Item[]; ocupado: boolean; rodar: Rodar }) {
  const pend = itens.filter((i) => Number(i.approved_quantity) - Number(i.purchased_quantity) > 0);
  const [aberto, setAberto] = useState(false);
  const [c, setC] = useState({ supplier_name: "", order_number: "", expected_delivery_at: "" });
  const [precos, setPrecos] = useState<Record<number, string>>({});
  if (!pend.length) return null;
  const pronto = c.supplier_name.trim() && pend.every((i) => Number(precos[i.id]) > 0);
  return (
    <div className="cp-sec" style={{ marginTop: 12 }}>
      <h3>Compra</h3>
      {!aberto ? <button type="button" className="btn btn--outline btn--sm" onClick={() => setAberto(true)}><Truck size={15} /> Registrar compra</button> : (
        <div className="cp-mini">
          <label>Fornecedor<input value={c.supplier_name} onChange={(e) => setC({ ...c, supplier_name: e.target.value })} /></label>
          <label>Nº do pedido<input value={c.order_number} onChange={(e) => setC({ ...c, order_number: e.target.value })} /></label>
          <label>Entrega prevista<input type="date" value={c.expected_delivery_at} onChange={(e) => setC({ ...c, expected_delivery_at: e.target.value })} /></label>
          {pend.map((i) => (
            <label key={i.id}>{i.description.slice(0, 28)} — R$/un<input type="number" min="0" step="0.01" value={precos[i.id] || ""} onChange={(e) => setPrecos({ ...precos, [i.id]: e.target.value })} /></label>
          ))}
          <button type="button" className="btn btn--primary btn--sm" style={{ alignSelf: "end" }} disabled={ocupado || !pronto} onClick={() => {
            const fd = new FormData();
            fd.append("supplier_name", c.supplier_name);
            fd.append("order_number", c.order_number);
            fd.append("expected_delivery_at", c.expected_delivery_at);
            fd.append("items", JSON.stringify(pend.map((i) => ({ request_item_id: i.id, quantity: Number(i.approved_quantity) - Number(i.purchased_quantity), unit_price: Number(precos[i.id]) }))));
            rodar(() => api.post(`/purchase-requests/${id}/purchases`, fd), "Compra registrada.");
            setAberto(false);
          }}>Salvar compra</button>
        </div>
      )}
    </div>
  );
}

function Recebimento({ itens, pedidos, ocupado, rodar }: { itens: Item[]; pedidos: { id: number }[]; ocupado: boolean; rodar: Rodar }) {
  const abertos = itens.filter((i) => Number(i.purchased_quantity) - Number(i.received_quantity) > 0);
  const [aberto, setAberto] = useState<number | null>(null);
  const [f, setF] = useState({ quantity_received: "", condition_status: "correto", storage_location: "" });
  if (!abertos.length) return null;
  return (
    <div className="cp-sec" style={{ marginTop: 12 }}>
      <h3>Recebimento</h3>
      {abertos.map((i) => (
        <div key={i.id} style={{ marginBottom: 8 }}>
          <div className="cp-btn-row" style={{ justifyContent: "space-between" }}>
            <span><b>{i.description}</b> — falta chegar {qtd(Number(i.purchased_quantity) - Number(i.received_quantity))}</span>
            <button type="button" className="btn btn--outline btn--sm" onClick={() => { setAberto(aberto === i.id ? null : i.id); setF({ quantity_received: String(Number(i.purchased_quantity) - Number(i.received_quantity)), condition_status: "correto", storage_location: "" }); }}>Receber</button>
          </div>
          {aberto === i.id ? (
            <div className="cp-mini">
              <label>Quantidade recebida<input type="number" min="0" step="0.001" value={f.quantity_received} onChange={(e) => setF({ ...f, quantity_received: e.target.value })} /></label>
              <label>Condição<select value={f.condition_status} onChange={(e) => setF({ ...f, condition_status: e.target.value })}>{Object.entries(CONDICAO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
              <label>Guardado em<input value={f.storage_location} onChange={(e) => setF({ ...f, storage_location: e.target.value })} /></label>
              <button type="button" className="btn btn--primary btn--sm" style={{ alignSelf: "end" }} disabled={ocupado || !(Number(f.quantity_received) > 0)} onClick={() => { rodar(() => api.post(`/purchase-request-items/${i.id}/receive`, { ...f, purchase_order_id: pedidos[0]?.id }), "Recebimento registrado."); setAberto(null); }}>Salvar</button>
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}

function Conversa({ id, modo, comentarios, meuId, ocupado, rodar }: { id: number; modo: Modo; comentarios: Detalhe["comments"]; meuId?: number; ocupado: boolean; rodar: Rodar }) {
  const [texto, setTexto] = useState("");
  return (
    <div className="cp-sec">
      <h3>Conversa {modo === "solicitante" ? "com o almoxarifado" : "com o solicitante"}</h3>
      <div className="cp-cx">
        {comentarios.map((c) => (
          <div key={c.id} className={`cp-cx-item${c.user?.id === meuId ? " meu" : ""}`}>
            <header><b>{c.user?.nome || "—"}</b><span>{dataHora(c.created_at)}</span></header>
            <p>{c.message}</p>
          </div>
        ))}
        {!comentarios.length ? <small style={{ color: "var(--ink-3)" }}>Nenhuma mensagem ainda.</small> : null}
        <div className="cp-btn-row" style={{ alignItems: "stretch" }}>
          <textarea rows={2} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Escreva uma mensagem…" style={{ flex: 1, minWidth: 200 }} />
          <button type="button" className="btn btn--primary" disabled={ocupado || !texto.trim()} onClick={() => { const m = texto.trim(); setTexto(""); rodar(() => api.post(`/purchase-requests/${id}/comments`, { message: m }), "Mensagem enviada."); }}><Send size={15} /> Enviar</button>
        </div>
      </div>
    </div>
  );
}

function AcoesSolicitante({ id, status, ocupado, rodar }: { id: number; status: string; ocupado: boolean; rodar: Rodar }) {
  const [cancelando, setCancelando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const podeCancelar = !["concluida", "cancelada", "compra_realizada", "recebida_parcialmente"].includes(status);
  return (
    <div className="cp-sec">
      <h3>Ações</h3>
      <div className="cp-btn-row">
        {status === "rascunho" ? <button type="button" className="btn btn--primary" disabled={ocupado} onClick={() => rodar(() => api.post(`/purchase-requests/${id}/submit`), "Solicitação enviada.")}><Send size={15} /> Enviar solicitação</button> : null}
        {podeCancelar && !cancelando ? <button type="button" className="btn btn--outline" onClick={() => setCancelando(true)}><Ban size={15} /> Cancelar pedido</button> : null}
      </div>
      {cancelando ? (
        <div className="cp-mini" style={{ gridTemplateColumns: "1fr auto auto" }}>
          <label>Motivo do cancelamento<input value={motivo} onChange={(e) => setMotivo(e.target.value)} /></label>
          <button type="button" className="btn btn--danger btn--sm" style={{ alignSelf: "end" }} disabled={ocupado || !motivo.trim()} onClick={() => { rodar(() => api.post(`/purchase-requests/${id}/cancel`, { justification: motivo.trim() }), "Pedido cancelado."); setCancelando(false); }}><ShieldX size={15} /> Cancelar pedido</button>
          <button type="button" className="btn btn--ghost btn--sm" style={{ alignSelf: "end" }} onClick={() => setCancelando(false)}>Voltar</button>
        </div>
      ) : null}
    </div>
  );
}
