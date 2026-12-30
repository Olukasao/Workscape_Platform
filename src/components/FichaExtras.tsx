import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Barcode, Check, KeyRound, Link2, ListChecks, Pencil, PhoneCall, PhoneIncoming, PhoneMissed, PhoneOutgoing, QrCode, Send, StickyNote, X, type LucideIcon } from "lucide-react";
import { errorMessage } from "../services/api";
import { formatarTelefone } from "../services/chamador";
import { copiarTexto } from "../services/copiar";
import { dataCurta, type ChamadoResumo } from "../services/clienteLigacao";
import { chaveAnotacao, lembrarDiscada, montarHistorico, numeroParaDiscar, quandoFoi, salvarAnotacao, semAcesso, useAnotacao, useFaturas, useLinhaDoTempo, type FaturaAberta, type ItemHistorico } from "../services/fichaExtras";

const msgDe = (e: unknown) => (isAxiosError(e) && e.response?.data?.error ? String(e.response.data.error) : errorMessage(e));
const moeda = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const manter = () => { void window.desktop?.fichaManter?.().catch(() => undefined); };

/** Botão com texto que copia e confirma ali mesmo. */
function CopiarCom({ texto, rotulo, descricao, Icone }: { texto: string; rotulo: string; descricao: string; Icone: LucideIcon }) {
  const [ok, setOk] = useState<boolean | null>(null);
  const I = ok ? Check : ok === false ? X : Icone;
  return (
    <button type="button" className={`fc-copiar-com${ok ? " ok" : ""}`} aria-label={ok === null ? descricao : undefined} title={descricao}
      onClick={() => { void copiarTexto(texto).then((deu) => { setOk(deu); window.setTimeout(() => setOk(null), 1800); }); }}>
      <I size={13} aria-hidden="true" /> {ok ? "Copiado" : ok === false ? "Não copiou" : rotulo}
    </button>
  );
}

const Fatura = ({ f }: { f: FaturaAberta }) => {
  const qual = `da fatura de ${dataCurta(f.vencimento)}`;
  return (
    <li className={f.vencida ? "vencida" : ""}>
      <p><b>{moeda(f.valor)}</b><span>{f.vencida ? "Venceu" : "Vence"} em {dataCurta(f.vencimento)}</span></p>
      <div>
        {f.pix ? <CopiarCom texto={f.pix} rotulo="PIX" descricao={`Copiar o PIX ${qual}`} Icone={QrCode} /> : null}
        {f.link ? <CopiarCom texto={f.link} rotulo="Link do boleto" descricao={`Copiar o link do boleto ${qual}`} Icone={Link2} /> : null}
        {f.linhaDigitavel ? <CopiarCom texto={f.linhaDigitavel} rotulo="Código de barras" descricao={`Copiar a linha digitável ${qual}`} Icone={Barcode} /> : null}
        {!f.pix && !f.link && !f.linhaDigitavel ? <small>O SGP não tem PIX nem boleto desta fatura.</small> : null}
      </div>
    </li>
  );
};

/** Financeiro > segunda via: copia o PIX, o link do boleto ou a linha digitável para mandar ao cliente. */
export function SegundaVia({ contrato }: { contrato: string }) {
  const q = useFaturas(contrato);
  const [todas, setTodas] = useState(false);
  if (q.isError && semAcesso(q.error)) return null;
  if (q.isLoading) return <p className="fc-vazio" role="status">Buscando boletos e PIX…</p>;
  if (q.isError) return <p className="fc-vazio" role="alert">Não foi possível buscar os boletos. <button type="button" className="fc-texto-botao" onClick={() => void q.refetch()}>Tentar de novo</button></p>;
  const itens = q.data?.itens ?? [];
  if (!itens.length) return <p className="fc-vazio">Nenhum boleto em aberto.</p>;
  // Vencidas sempre à vista; das que vão vencer, só a próxima até a pessoa pedir as outras.
  const vencidas = itens.filter((f) => f.vencida).length;
  const mostrar = todas ? itens : itens.slice(0, Math.max(2, vencidas + 1));
  return (
    <div className="fc-segunda-via" data-tour="ficha-segunda-via">
      <h4>Segunda via</h4>
      <ul>{mostrar.map((f) => <Fatura key={f.id} f={f} />)}</ul>
      {itens.length > mostrar.length ? <button type="button" className="fc-texto-botao" onClick={() => setTodas(true)}>Mostrar mais {itens.length - mostrar.length}</button> : null}
    </div>
  );
}

const ICONES: Record<ItemHistorico["icone"], LucideIcon> = { recebida: PhoneIncoming, feita: PhoneOutgoing, perdida: PhoneMissed, recado: Send, wifi: KeyRound, chamado: ListChecks };
const PRIMEIROS = 6;

/** Ligações, recados, trocas do Wi-Fi e chamados numa lista só, do mais novo para o mais antigo. */
export function HistoricoContato({ contrato, chamados }: { contrato: string; chamados: ChamadoResumo[] }) {
  const q = useLinhaDoTempo(contrato);
  const [todos, setTodos] = useState(false);
  if (q.isLoading) return <p className="fc-vazio" role="status">Carregando o histórico…</p>;
  if (q.isError) return <p className="fc-vazio" role="alert">{msgDe(q.error)} <button type="button" className="fc-texto-botao" onClick={() => void q.refetch()}>Tentar de novo</button></p>;
  const itens = montarHistorico(q.data?.itens ?? [], chamados);
  const mostrar = todos ? itens : itens.slice(0, PRIMEIROS);
  return (
    <>
      {q.data?.faltou.length ? <p className="fc-atencao">Não foi possível carregar agora: {q.data.faltou.join(", ")}.</p> : null}
      {!itens.length ? <p className="fc-vazio">Nenhum contato registrado nos últimos {Math.round((q.data?.dias ?? 180) / 30)} meses.</p> : (
        <ol className="fc-historico">
          {mostrar.map((i) => {
            const I = ICONES[i.icone];
            return (
              <li key={i.id} className={i.icone}>
                <span className="fc-historico-icone" aria-hidden="true"><I size={13} /></span>
                <div><strong>{i.titulo}</strong>{i.detalhe ? <small>{i.detalhe}</small> : null}<time dateTime={new Date(i.ms).toISOString()}>{quandoFoi(i.ms, undefined, i.comHora)}</time></div>
              </li>
            );
          })}
        </ol>
      )}
      {itens.length > mostrar.length ? <button type="button" className="fc-texto-botao" onClick={() => setTodos(true)}>Mostrar mais {itens.length - mostrar.length}</button> : null}
    </>
  );
}

const MAX_ANOTACAO = 300;
/** Lembrete da equipe, fixo no topo da ficha ("tem cachorro bravo"). Vale para todos; mostra quem escreveu. */
export function Anotacao({ contrato }: { contrato: string }) {
  const q = useAnotacao(contrato);
  const cliente = useQueryClient();
  const [rascunho, setRascunho] = useState<{ texto: string; versao: number } | null>(null);
  const salvar = useMutation({
    mutationFn: (v: { texto: string; versao: number }) => salvarAnotacao(contrato, v.texto, v.versao),
    onSuccess: (nova) => { cliente.setQueryData(chaveAnotacao(contrato), nova); setRascunho(null); },
    // Outra pessoa salvou antes: traz o texto dela e mantém o que foi digitado aqui.
    onError: async (e) => { if (isAxiosError(e) && e.response?.status === 409) { const r = await q.refetch(); if (r.data) setRascunho((a) => a && { ...a, versao: r.data.versao }); } },
  });
  const a = q.data;
  if (!a) return q.isError && !semAcesso(q.error) ? <p className="fc-atencao" role="alert">Não foi possível carregar a anotação da equipe. <button type="button" className="fc-texto-botao" onClick={() => void q.refetch()}>Tentar de novo</button></p> : null;
  const editar = () => { manter(); salvar.reset(); setRascunho({ texto: a.texto, versao: a.versao }); };
  const atual = a.texto ? (
    <div className="fc-lembrete">
      <StickyNote size={16} aria-hidden="true" />
      <p><strong>{a.texto}</strong><small>{[a.autor, a.em && quandoFoi(Date.parse(a.em))].filter(Boolean).join(" · ")}</small></p>
      {rascunho ? null : <button type="button" className="fc-copiar" aria-label="Editar a anotação da equipe" title="Editar a anotação" onClick={editar}><Pencil size={13} aria-hidden="true" /></button>}
    </div>
  ) : null;
  if (!rascunho) return atual ?? <button type="button" className="fc-texto-botao fc-anotar" onClick={editar}><StickyNote size={14} aria-hidden="true" /> Anotar um lembrete para a equipe</button>;
  const texto = rascunho.texto.trim();
  return (
    <>
      {salvar.isError ? atual : null}
      <form className="fc-enviar aberto" aria-label="Anotação da equipe" onSubmit={(e) => { e.preventDefault(); if (!salvar.isPending) salvar.mutate({ ...rascunho, texto }); }}>
        <label>Lembrete para a equipe
          <textarea autoFocus rows={2} maxLength={MAX_ANOTACAO} value={rascunho.texto} onChange={(e) => setRascunho({ ...rascunho, texto: e.target.value })} placeholder="Ex.: tem cachorro bravo, só atende depois das 18h"
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } else if (e.key === "Escape") setRascunho(null); }} />
        </label>
        {salvar.isError ? <p className="fc-erro" role="alert">{msgDe(salvar.error)}</p> : null}
        <div>
          <button type="submit" className="fc-enviar-abrir" disabled={salvar.isPending || (!texto && !a.texto)}>{salvar.isPending ? "Salvando…" : !texto && a.texto ? "Tirar o lembrete" : "Salvar"}</button>
          <button type="button" className="fc-enviar-sec" onClick={() => setRascunho(null)}>Cancelar</button>
        </div>
      </form>
    </>
  );
}

/** Contatos > ligar pelo Workscape Phone. Some quando o computador não tem o telefone ou o número está incompleto. */
export function LigarCliente({ telefone, contrato, aoFalhar }: { telefone: string; contrato: string; aoFalhar: (motivo: string) => void }) {
  const d = window.desktop;
  const numero = numeroParaDiscar(telefone);
  const [ligando, setLigando] = useState(false);
  const motor = useQuery({ queryKey: ["ficha-telefone"], enabled: Boolean(d?.phoneState && d.phoneCall), staleTime: 60_000, retry: false, queryFn: async () => (await d!.phoneState!()).motor !== "indisponivel" });
  if (!numero || !motor.data) return null;
  const ligar = async () => {
    setLigando(true); aoFalhar("");
    try {
      const s = await d!.phoneState!();
      if (s.registro !== "registrado") return aoFalhar("O telefone não está conectado. Confira o Workscape Phone.");
      if (s.chamadas.some((c) => c.estado !== "encerrada")) return aoFalhar("Você já está em uma ligação. Encerre antes de ligar.");
      lembrarDiscada(numero, contrato);
      const r = await d!.phoneCall!(numero);
      if (!r.ok) aoFalhar(r.erro || "Não foi possível ligar.");
    } catch { aoFalhar("Não foi possível ligar."); }
    finally { setLigando(false); }
  };
  return <button type="button" className="fc-copiar fc-ligar" disabled={ligando} aria-label={`Ligar para ${formatarTelefone(numero)}`} title="Ligar pelo Workscape Phone" onClick={() => void ligar()}><PhoneCall size={13} aria-hidden="true" /></button>;
}
