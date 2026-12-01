import { useEffect, useState } from "react";
import { TriangleAlert, X } from "lucide-react";
import { useSession } from "../stores/workspace";
import { usePhone } from "../stores/phone";

/**
 * Avisa quando o MicroSIP está aberto neste computador: ele usa o mesmo ramal e pode estar "roubando" as ligações do
 * Workspace (a central entrega a chamada só para quem registrou por último). Só aparece para quem tem ramal.
 */
export default function AvisoMicrosip() {
  const logado = useSession((s) => !!s.user);
  const temRamal = usePhone((s) => !!s.snapshot.ramal);
  const [aberto, setAberto] = useState(false);
  const [dispensado, setDispensado] = useState(false);
  const [fechando, setFechando] = useState(false);
  const [erro, setErro] = useState("");
  const d = window.desktop;
  const suportado = !!d?.microsipAberto;

  useEffect(() => {
    if (!logado || !temRamal || !suportado) return;
    let ativo = true;
    const conferir = async () => { try { const r = await d!.microsipAberto!(); if (ativo) setAberto(r); } catch { /* sem resposta: não avisa */ } };
    const primeiro = setTimeout(() => void conferir(), 15_000);
    const timer = setInterval(() => void conferir(), 60_000);
    return () => { ativo = false; clearTimeout(primeiro); clearInterval(timer); };
  }, [logado, temRamal, suportado, d]);

  if (!aberto || dispensado) return null;
  const fechar = async () => {
    if (!window.confirm("Fechar o MicroSIP agora? Se houver uma ligação em andamento nele, ela será encerrada.")) return;
    setFechando(true); setErro("");
    try {
      const ok = await d!.fecharMicrosip!();
      if (ok) setAberto(false); else setErro("Não consegui fechar. Feche o MicroSIP pelo ícone ao lado do relógio.");
    } catch { setErro("Não consegui fechar. Feche o MicroSIP pelo ícone ao lado do relógio."); }
    finally { setFechando(false); }
  };
  return (
    <div role="alert" style={{ position: "fixed", left: 16, bottom: 16, zIndex: 90, maxWidth: 380, display: "grid", gap: 8, padding: "12px 14px", borderRadius: "var(--r-lg)", border: "1px solid color-mix(in srgb, var(--warn) 55%, transparent)", background: "var(--surface)", boxShadow: "var(--shadow-pop)" }}>
      <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
        <TriangleAlert size={18} aria-hidden="true" style={{ color: "var(--warn)", flex: "none", marginTop: 2 }} />
        <p style={{ margin: 0, fontSize: "var(--fs-sm)" }}>
          <strong>O MicroSIP está aberto neste computador.</strong> Ele usa o mesmo ramal e pode estar tomando as ligações: o telefone do Workspace pode não tocar.
        </p>
        <button type="button" aria-label="Dispensar aviso" onClick={() => setDispensado(true)} style={{ border: 0, background: "transparent", color: "var(--ink-3)", cursor: "pointer", flex: "none" }}><X size={16} /></button>
      </div>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <button type="button" className="aval-destacar" disabled={fechando} onClick={() => void fechar()}>{fechando ? "Fechando…" : "Fechar o MicroSIP"}</button>
        {erro ? <small role="alert" className="form-error">{erro}</small> : null}
      </div>
    </div>
  );
}
