import { useRef, useState } from "react";
import { Camera, Loader2, Plus, Sparkles, X } from "lucide-react";
import { ETAPAS, STATUS, TOM, etapaAtual, msgErro, pedirRascunhoIa, type Pedido, type RascunhoIa } from "./comum";

export function Selo({ status, urgente }: { status: string; urgente?: boolean }) {
  return (
    <span style={{ display: "inline-flex", gap: 6 }}>
      {urgente ? <span className="cp-selo urgente">Urgente</span> : null}
      <span className={`cp-selo ${TOM[status] || "neutro"}`}>{STATUS[status] || status}</span>
    </span>
  );
}

export function LinhaDoTempo({ status }: { status: string }) {
  if (["rejeitada", "cancelada"].includes(status)) return <span className="cp-tempo-parado">{STATUS[status]}</span>;
  const atual = etapaAtual(status);
  if (atual < 0) return <span className="cp-tempo-parado">Ainda não enviada</span>;
  return (
    <ol className="cp-tempo" aria-label="Andamento do pedido">
      {ETAPAS.map((e, i) => (
        <li key={e.chave} className={i < atual ? "feito" : i === atual ? "agora" : ""}>
          <i />
          <span>{e.rotulo}</span>
        </li>
      ))}
    </ol>
  );
}

export const ehUrgente = (p: Pedido) => p.priority === "urgente" || p.request_type === "urgente";

/** Caixa "Pedido rápido com IA": texto e/ou foto viram itens de um pedido. */
export function CaixaIa({ compacta = false, onResultado, onManual }: { compacta?: boolean; onResultado: (r: RascunhoIa) => void; onManual?: () => void }) {
  const [texto, setTexto] = useState("");
  const [foto, setFoto] = useState<File | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState("");
  const arquivo = useRef<HTMLInputElement>(null);

  async function montar() {
    if (ocupado || (!texto.trim() && !foto)) return;
    setOcupado(true);
    setAviso("");
    try {
      const r = await pedirRascunhoIa(texto.trim(), foto);
      onResultado(r);
      setTexto("");
      setFoto(null);
      setAviso(`Pronto! ${r.items.length} item(ns) preenchido(s). Confira antes de enviar.`);
    } catch (e) {
      setAviso(msgErro(e, "Não foi possível usar a IA agora."));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section className="cp-ia" style={compacta ? { gridTemplateColumns: "1fr", padding: "var(--sp-3) var(--sp-4)", borderRadius: "var(--r-lg)" } : undefined}>
      <div>
        <h2 style={compacta ? { fontSize: "var(--fs-lg)", margin: 0 } : undefined}><Sparkles size={compacta ? 16 : 20} /> {compacta ? "Preencher com IA" : "Pedido rápido com IA"}</h2>
        {compacta ? null : <p>Escreva o que você precisa ou tire uma foto do material. A IA monta o pedido e você só confere.</p>}
      </div>
      <div className="cp-ia-box">
        <textarea
          rows={compacta ? 2 : 3}
          maxLength={1500}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Ex.: preciso de 20 conectores SC/APC e 2 rolos de cabo drop para a próxima semana"
        />
        <div className="cp-btn-row">
          <button type="button" className="btn btn--outline btn--sm" onClick={() => arquivo.current?.click()} disabled={ocupado}>
            <Camera size={15} /> {foto ? "Trocar foto" : "Enviar foto"}
          </button>
          <input ref={arquivo} type="file" accept="image/*" hidden onChange={(e) => { setFoto(e.target.files?.[0] || null); e.target.value = ""; }} />
          {foto ? (
            <span className="cp-chip"><span>{foto.name}</span><button type="button" aria-label="Remover foto" onClick={() => setFoto(null)}><X size={12} /></button></span>
          ) : null}
          <span style={{ flex: 1 }} />
          {!compacta && onManual ? <button type="button" className="btn btn--outline btn--sm" onClick={onManual}><Plus size={15} /> Preencher manualmente</button> : null}
          <button type="button" className="btn btn--primary btn--sm" onClick={montar} disabled={ocupado || (!texto.trim() && !foto)}>
            {ocupado ? <Loader2 size={15} className="cp-spin" /> : <Sparkles size={15} />} {ocupado ? "Montando…" : "Montar pedido"}
          </button>
        </div>
        {aviso ? <small style={{ color: "var(--ink-2)" }}>{aviso}</small> : null}
      </div>
    </section>
  );
}
