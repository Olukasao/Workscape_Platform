import { useCallback, useEffect, useState } from "react";
import { mostrarAviso, useAvisos } from "../stores/avisos";

const ID_AVISO = "microsip-aberto";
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

  const fechar = useCallback(async () => {
    if (!window.confirm("Fechar o MicroSIP agora? Se houver uma ligação em andamento nele, ela será encerrada.")) return;
    setFechando(true); setErro("");
    try {
      const ok = await d!.fecharMicrosip!();
      if (ok) setAberto(false); else setErro("Não consegui fechar. Feche o MicroSIP pelo ícone ao lado do relógio.");
    } catch { setErro("Não consegui fechar. Feche o MicroSIP pelo ícone ao lado do relógio."); }
    finally { setFechando(false); }
  }, [d]);

  // O aviso aparece na pilha de avisos (nível atenção, fica até alguém dispensar ou o MicroSIP fechar).
  useEffect(() => {
    if (!aberto || dispensado) {
      useAvisos.setState((s) => ({ fila: s.fila.filter((x) => x.id !== ID_AVISO) }));
      return;
    }
    mostrarAviso({
      id: ID_AVISO,
      titulo: "O MicroSIP está aberto neste computador",
      texto: "Ele usa o mesmo ramal e pode estar tomando as ligações: o telefone do Workspace pode não tocar.",
      detalhe: erro || undefined,
      nivel: "atencao",
      duracaoMs: 0,
      acao: { rotulo: fechando ? "Fechando…" : "Fechar o MicroSIP", aoClicar: () => { if (!fechando) void fechar(); } },
      aoSair: () => setDispensado(true),
    });
  }, [aberto, dispensado, erro, fechando, fechar]);
  useEffect(() => () => { useAvisos.setState((s) => ({ fila: s.fila.filter((x) => x.id !== ID_AVISO) })); }, []);
  return null;
}
