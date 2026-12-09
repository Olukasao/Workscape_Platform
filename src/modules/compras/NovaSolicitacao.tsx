import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, FileText, FileUp, Loader2, Plus, Send, Trash2, X } from "lucide-react";
import { api } from "../../services/api";
import { useSession } from "../../stores/workspace";
import { minhasOpcoes, msgErro, type RascunhoIa } from "./comum";
import { CaixaIa } from "./partes";

type ItemForm = { description: string; category_name: string; requested_quantity: string; unit: string; brand: string; model: string; purchase_reason: string };
const itemVazio = (): ItemForm => ({ description: "", category_name: "", requested_quantity: "1", unit: "unidade", brand: "", model: "", purchase_reason: "" });
const TIPOS: Record<string, string> = { normal: "Normal", urgente: "Urgente", mensal: "Mensal" };

type Erros = { data?: boolean; itens: Record<number, { descricao?: boolean; quantidade?: boolean }> };

export default function NovaSolicitacao({ rascunhoIa, onFechar, onCriada }: { rascunhoIa: RascunhoIa | null; onFechar: () => void; onCriada: (msg: string, id?: number) => void }) {
  const qc = useQueryClient();
  const user = useSession((s) => s.user) as { setor_id?: number; setor_nome?: string; empresa_nome?: string } | null;
  const opcoes = useQuery({ queryKey: ["compras", "opcoes"], queryFn: minhasOpcoes, staleTime: 300000 });
  const [tipo, setTipo] = useState("normal");
  const [neededAt, setNeededAt] = useState("");
  const [setorId, setSetorId] = useState(user?.setor_id ? String(user.setor_id) : "");
  const [unidade, setUnidade] = useState(user?.empresa_nome || "");
  const [justificativa, setJustificativa] = useState("");
  const [notas, setNotas] = useState("");
  const [itens, setItens] = useState<ItemForm[]>([itemVazio()]);
  const [anexos, setAnexos] = useState<File[]>([]);
  const [erros, setErros] = useState<Erros>({ itens: {} });
  const [mensagem, setMensagem] = useState("");
  const [salvando, setSalvando] = useState(false);
  const corpo = useRef<HTMLDivElement>(null);

  function aplicarIa(r: RascunhoIa) {
    setItens((atual) => [...atual.filter((i) => i.description.trim()), ...r.items.map((i) => ({ ...itemVazio(), ...i, requested_quantity: String(i.requested_quantity || 1) }))]);
    if (r.urgent && (opcoes.data?.request_types || ["urgente"]).includes("urgente")) setTipo("urgente");
    if (r.justification) setJustificativa((j) => j || r.justification);
    setMensagem("");
    setErros({ itens: {} });
  }
  useEffect(() => { if (rascunhoIa) aplicarIa(rascunhoIa); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const mudarItem = (i: number, campo: keyof ItemForm, valor: string) => {
    setItens((atual) => atual.map((x, k) => (k === i ? { ...x, [campo]: valor } : x)));
    if (campo === "description" || campo === "requested_quantity") {
      setMensagem("");
      setErros((e) => { const resto = { ...e.itens }; delete resto[i]; return { ...e, itens: resto }; });
    }
  };

  function validar(): boolean {
    const itensErro: Erros["itens"] = {};
    const problemas: string[] = [];
    itens.forEach((it, i) => {
      const descricao = !it.description.trim();
      const quantidade = !(Number(it.requested_quantity) > 0);
      if (descricao || quantidade) itensErro[i] = { descricao, quantidade };
      if (descricao) problemas.push(`item ${i + 1} sem descrição`);
      if (quantidade) problemas.push(`item ${i + 1} sem quantidade`);
    });
    const semData = !neededAt;
    if (semData) problemas.unshift("data necessária");
    if (!problemas.length) { setErros({ itens: {} }); setMensagem(""); return true; }
    setErros({ data: semData, itens: itensErro });
    setMensagem(`Falta preencher: ${problemas.join(", ")}. Os campos estão marcados em vermelho.`);
    requestAnimationFrame(() => {
      const primeiro = corpo.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      primeiro?.scrollIntoView({ block: "center", behavior: "smooth" });
      primeiro?.focus({ preventScroll: true });
    });
    return false;
  }

  async function salvar(acao: "draft" | "submit") {
    if (acao === "submit" && !validar()) return;
    setSalvando(true);
    setMensagem("");
    try {
      const fd = new FormData();
      const setor = opcoes.data?.departments.find((d) => String(d.id) === setorId);
      fd.append("action", acao);
      fd.append("request_type", tipo);
      fd.append("needed_at", neededAt);
      fd.append("justification", justificativa);
      fd.append("notes", notas);
      fd.append("department_id", setorId);
      fd.append("department_name", setor?.name || user?.setor_nome || "");
      fd.append("company_unit", unidade);
      fd.append("cost_center", "");
      fd.append("is_monthly", tipo === "mensal" ? "1" : "0");
      fd.append("items", JSON.stringify(itens.filter((i) => acao === "submit" || i.description.trim())));
      anexos.forEach((f) => fd.append("attachments", f));
      const { data } = await api.post<{ request?: { id: number } }>("/purchase-requests", fd);
      void qc.invalidateQueries({ queryKey: ["compras"] });
      onCriada(acao === "submit" ? "Solicitação enviada! Você será avisado a cada novidade." : "Rascunho salvo.", data?.request?.id);
    } catch (e) {
      setMensagem(msgErro(e, "Não foi possível salvar a solicitação."));
    } finally {
      setSalvando(false);
    }
  }

  return createPortal(
    <div className="cp-modal-fundo" onMouseDown={(e) => { if (e.target === e.currentTarget && !salvando) onFechar(); }}>
      <div className="cp-modal" role="dialog" aria-modal="true" aria-label="Nova solicitação">
        <header className="cp-modal-topo">
          <h2>Nova solicitação</h2>
          <button type="button" className="btn btn--ghost btn--icon" onClick={onFechar} disabled={salvando} aria-label="Fechar"><X size={18} /></button>
        </header>
        <div className="cp-modal-corpo" ref={corpo}>
          <CaixaIa compacta onResultado={aplicarIa} />

          <div className="cp-campos">
            <label className="cp-campo">Tipo
              <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
                {(opcoes.data?.request_types || Object.keys(TIPOS)).map((t) => <option key={t} value={t}>{TIPOS[t] || t}</option>)}
              </select>
            </label>
            <label className="cp-campo">Data necessária *
              <input type="date" value={neededAt} className={erros.data ? "invalido" : ""} aria-invalid={erros.data ? "true" : undefined}
                onChange={(e) => { setNeededAt(e.target.value); if (erros.data) { setErros((x) => ({ ...x, data: false })); setMensagem(""); } }} />
              {erros.data ? <span className="cp-aviso-campo">Informe a data necessária.</span> : null}
            </label>
            <label className="cp-campo">Setor
              <select value={setorId} onChange={(e) => setSetorId(e.target.value)}>
                <option value="">—</option>
                {(opcoes.data?.departments || []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </label>
            <label className="cp-campo">Empresa ou unidade<input value={unidade} onChange={(e) => setUnidade(e.target.value)} /></label>
            <label className="cp-campo largo">Justificativa (por que precisa?)<textarea rows={2} value={justificativa} onChange={(e) => setJustificativa(e.target.value)} /></label>
          </div>

          <div className="cp-btn-row" style={{ justifyContent: "space-between" }}>
            <strong style={{ fontSize: "var(--fs-lg)" }}>Itens</strong>
            <button type="button" className="btn btn--outline btn--sm" onClick={() => setItens((a) => [...a, itemVazio()])}><Plus size={15} /> Adicionar item</button>
          </div>
          {itens.map((it, i) => {
            const e = erros.itens[i];
            return (
              <article key={i} className={`cp-item-form${e ? " erro" : ""}`}>
                <header>
                  <span>Item {i + 1}</span>
                  {itens.length > 1 ? <button type="button" className="btn btn--ghost btn--icon btn--icon-sm" onClick={() => setItens((a) => a.filter((_, k) => k !== i))} aria-label={`Remover item ${i + 1}`}><Trash2 size={15} /></button> : null}
                </header>
                <div className="cp-campos">
                  <label className="cp-campo largo">Descrição *
                    <input value={it.description} className={e?.descricao ? "invalido" : ""} aria-invalid={e?.descricao ? "true" : undefined} onChange={(ev) => mudarItem(i, "description", ev.target.value)} />
                    {e?.descricao ? <span className="cp-aviso-campo">Descreva o item.</span> : null}
                  </label>
                  <label className="cp-campo">Quantidade *
                    <input type="number" min="0" step="0.001" value={it.requested_quantity} className={e?.quantidade ? "invalido" : ""} aria-invalid={e?.quantidade ? "true" : undefined} onChange={(ev) => mudarItem(i, "requested_quantity", ev.target.value)} />
                    {e?.quantidade ? <span className="cp-aviso-campo">Informe a quantidade.</span> : null}
                  </label>
                  <label className="cp-campo">Unidade
                    <select value={it.unit} onChange={(ev) => mudarItem(i, "unit", ev.target.value)}>
                      {(opcoes.data?.units || ["unidade"]).map((u) => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </label>
                  <label className="cp-campo">Categoria
                    <input list="cp-categorias" value={it.category_name} onChange={(ev) => mudarItem(i, "category_name", ev.target.value)} />
                  </label>
                  <label className="cp-campo">Marca<input value={it.brand} onChange={(ev) => mudarItem(i, "brand", ev.target.value)} /></label>
                  <label className="cp-campo">Modelo<input value={it.model} onChange={(ev) => mudarItem(i, "model", ev.target.value)} /></label>
                  <label className="cp-campo largo">Motivo da compra<input value={it.purchase_reason} onChange={(ev) => mudarItem(i, "purchase_reason", ev.target.value)} /></label>
                </div>
              </article>
            );
          })}
          <datalist id="cp-categorias">{(opcoes.data?.categories || []).map((c) => <option key={c.id} value={c.name} />)}</datalist>

          <label className="cp-campo largo">Observações gerais<textarea rows={2} value={notas} onChange={(e) => setNotas(e.target.value)} /></label>
          <label className="btn btn--outline btn--sm" style={{ justifySelf: "start", cursor: "pointer" }}>
            <FileUp size={15} /> {anexos.length ? `${anexos.length} anexo(s)` : `Anexar arquivos (até ${opcoes.data?.upload_limit_mb ?? 10} MB)`}
            <input type="file" multiple hidden onChange={(e) => setAnexos(Array.from(e.target.files || []))} />
          </label>
        </div>
        <footer className="cp-modal-rodape">
          {mensagem ? <div className="cp-alerta-form" role="alert" style={{ flex: "1 1 100%" }}><AlertCircle size={16} />{mensagem}</div> : null}
          <button type="button" className="btn btn--ghost" onClick={onFechar} disabled={salvando}>Cancelar</button>
          <button type="button" className="btn btn--outline" onClick={() => salvar("draft")} disabled={salvando}><FileText size={15} /> Salvar rascunho</button>
          <button type="button" className="btn btn--primary" onClick={() => salvar("submit")} disabled={salvando}>
            {salvando ? <Loader2 size={15} className="cp-spin" /> : <Send size={15} />} Enviar solicitação
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
