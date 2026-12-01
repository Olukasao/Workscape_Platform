import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { textoDoRascunho, type RascunhoChamado } from "../services/transcricaoLigacao";

/** Rascunho de chamado gerado a partir da ligação: o atendente confere, ajusta e copia para abrir o chamado. Nada é aberto sozinho. */
export default function RascunhoChamadoCartao({ rascunho }: { rascunho: RascunhoChamado }) {
  const [copiado, setCopiado] = useState(false);
  const copiar = () => {
    void navigator.clipboard?.writeText(textoDoRascunho(rascunho)).then(() => { setCopiado(true); window.setTimeout(() => setCopiado(false), 1600); }).catch(() => {});
  };
  return (
    <div style={{ marginTop: 10, padding: "10px 12px", borderRadius: "var(--r-md)", border: "1px solid var(--line)", background: "var(--surface-sunken)", display: "grid", gap: 4 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <b>Rascunho do chamado</b>
        <button type="button" className="aval-destacar" onClick={copiar} title="Copia o rascunho para colar no chamado">
          {copiado ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />} {copiado ? "Copiado" : "Copiar"}
        </button>
      </div>
      {rascunho.assunto ? <p style={{ margin: 0 }}><b>Assunto:</b> {rascunho.assunto}</p> : null}
      {rascunho.descricao ? <p style={{ margin: 0, whiteSpace: "pre-wrap" }}><b>Descrição:</b> {rascunho.descricao}</p> : null}
      {rascunho.proximoPasso ? <p style={{ margin: 0 }}><b>Próximo passo:</b> {rascunho.proximoPasso}</p> : null}
      <small className="muted">Gerado por IA a partir da transcrição, que pode ter erros. Confira antes de usar.</small>
    </div>
  );
}
