import { useEffect } from "react";
import { socket } from "./socket";
import { useSession } from "../stores/workspace";

/**
 * Informa ao servidor se o Windows está com o Workspace no mudo (a Administração mostra quem está assim)
 * e obedece ao pedido de um administrador para desmutar.
 */
export function useSomWindows() {
  const user = useSession((s) => s.user);
  useEffect(() => {
    const d = window.desktop;
    if (!user || !d?.verificarSom) return;
    let ativo = true;
    const informar = async (corrigir: boolean, nivel?: number, exato?: boolean, windows?: boolean) => {
      try {
        const r = await (corrigir ? d.reativarSom!(nivel, exato, windows) : d.verificarSom!());
        if (!ativo) return;
        // Falhou no Windows: avisa o servidor (só o motivo), para a Administração saber que não deu certo neste PC.
        if (!r.ok) { socket.emit("workspace_som_erro", { mensagem: String(r.mensagem || "").slice(0, 300) }); return; }
        // agente = Microsip Audio Agent deste PC (null quando o Windows ainda não registrou som dele).
        socket.emit("workspace_som", { mudo: corrigir ? false : r.mudo, sessoes: r.sessoes, nivel: r.nivel ?? null, agente: r.agente ?? null });
      } catch { /* sem informação: o painel mostra "sem informação" */ }
    };
    // Pedido do Admin: ajusta em silêncio, sem aviso nenhum na tela da pessoa. windows = também o volume geral do Windows.
    const desmutar = (e?: { nivel?: number; exato?: boolean; windows?: boolean }) => { void informar(true, typeof e?.nivel === "number" ? e.nivel : undefined, e?.exato === true, e?.windows === true); };
    socket.on("workspace:desmutar", desmutar);
    // Reenvia ao reconectar, porque o servidor perde o estado quando a conexão cai.
    const reenviar = () => { void informar(false); };
    socket.on("connect", reenviar);
    const primeiro = setTimeout(reenviar, 40_000);
    const timer = setInterval(reenviar, 5 * 60_000);
    return () => { ativo = false; clearTimeout(primeiro); clearInterval(timer); socket.off("workspace:desmutar", desmutar); socket.off("connect", reenviar); };
  }, [user?.id]);
}
