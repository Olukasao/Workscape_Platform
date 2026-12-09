import { useEffect } from "react";
import { socket } from "./socket";
import { useFuncoes } from "./funcoes";
import { useNotices, useSession } from "../stores/workspace";

interface ChamadoSite {
  protocolo: string;
  cliente: string;
  contrato: string;
  assunto: string;
  abertoEm: string;
}

const quem = (c: ChamadoSite) => c.cliente || (c.contrato ? `Contrato ${c.contrato}` : "Cliente");

/**
 * Aviso para a equipe quando um cliente abre um chamado pelo site (evento chamado:site do chat interno).
 * Quem tem a área Chamados recebe. O aviso leva só nome, assunto e protocolo, nunca o CPF.
 */
export function useChamadosSiteAviso() {
  const user = useSession((s) => s.user);
  const { pode } = useFuncoes();
  const liberado = pode("chamados");
  useEffect(() => {
    if (!user || !liberado) return;
    const nova = ({ itens = [], total = itens.length }: { itens?: ChamadoSite[]; total?: number } = {}) => {
      if (!itens.length) return;
      const c = itens[0];
      const title = total > 1 ? `${total} chamados novos abertos pelo site` : "Novo chamado aberto pelo site";
      const body = total > 1
        ? `Mais recente: ${quem(c)}${c.assunto ? ` — ${c.assunto}` : ""}`
        : [quem(c), c.assunto, `protocolo ${c.protocolo}`].filter(Boolean).join(" — ");
      const target = "/chamados?aba=site";
      useNotices.getState().add({ id: `chamado-site:${itens.map((i) => i.protocolo).join(",")}`, title, body, target, time: new Date().toISOString() });
      if (!location.hash.startsWith("#/chamados") || !document.hasFocus())
        void window.desktop?.notify({ title, body, target, context: "Chamado do site", kind: "system", size: "grande", tone: "info" });
    };
    socket.on("chamado:site", nova);
    return () => { socket.off("chamado:site", nova); };
  }, [user?.id, liberado]);
}
