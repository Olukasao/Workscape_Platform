import { useEffect } from "react";
import { api } from "./api";
import { socket } from "./socket";
import { abrirFichaCliente } from "./clienteLigacao";
import { useNotices, useSession } from "../stores/workspace";

/** Recado com a ficha do cliente ("Enviar para alguém"), de uma pessoa da equipe para outra ou para um setor. */
export interface RecadoFicha { id: number; contrato: string; cliente: string; texto: string; de: string; criadoEm: string }
export interface DestinosRecado { pessoas: { id: number; nome: string; setor: string }[]; setores: { id: number; nome: string; pessoas: number }[] }

const PREFIXO = "ficha-recado:";
export const alvoDoRecado = (r: Pick<RecadoFicha, "id" | "contrato">) => `/?ficha=${r.contrato}&recado=${r.id}`;
export const recadoDoAlvo = (target: string) => { const m = /^\/\?ficha=(\d{1,20})(?:&recado=(\d{1,12}))?$/.exec(target); return m ? { contrato: m[1], recado: m[2] ?? "" } : null; };
export const textoDoRecado = (r: RecadoFicha) => ({
  title: `${r.de || "Alguém da equipe"} enviou um cliente para você`.slice(0, 120),
  body: `${r.cliente || `Contrato ${r.contrato}`}: ${r.texto}`.slice(0, 480),
});

const marcarVisto = (id: string | number) => { void api.post(`/clientes/ligacao/recados/${id}/visto`).catch(() => undefined); };

/** Abre o destino de um aviso. Aviso que é só a ficha abre a janela dela e deixa a pessoa na tela em que estava. */
export function abrirAviso(navigate: (alvo: string) => void, target: string) {
  const ficha = recadoDoAlvo(target);
  if (ficha?.recado) marcarVisto(ficha.recado);
  if (ficha && abrirFichaCliente(ficha.contrato)) return;
  navigate(target);
}

/** Recebe os recados na hora e, ao abrir o Workspace, os que chegaram com ele fechado. Voltam a aparecer até serem vistos. */
export function useRecadosFicha(ativo = true) {
  const user = useSession((s) => s.user);
  useEffect(() => {
    if (!user || !ativo) return;
    const mostrados = new Set<number>();
    const guardar = (r: RecadoFicha) => {
      if (mostrados.has(r.id)) return false;
      mostrados.add(r.id);
      useNotices.getState().add({ id: `${PREFIXO}${r.id}`, ...textoDoRecado(r), target: alvoDoRecado(r), time: r.criadoEm });
      return true;
    };
    const popup = (title: string, body: string, target: string) =>
      void window.desktop?.notify({ title, body, target, context: "Clique para abrir a ficha do cliente", kind: "system", size: "grande", tone: "info" });
    const novo = ({ recado }: { recado?: RecadoFicha } = {}) => {
      if (recado && guardar(recado)) { const t = textoDoRecado(recado); popup(t.title, t.body, alvoDoRecado(recado)); }
    };
    const buscar = async () => {
      try {
        const itens = (await api.get<{ itens: RecadoFicha[] }>("/clientes/ligacao/recados/pendentes")).data.itens.filter(guardar);
        const ultimo = itens.at(-1);
        if (!ultimo) return;
        const t = textoDoRecado(ultimo);
        popup(itens.length > 1 ? `${itens.length} clientes enviados para você` : t.title, itens.length > 1 ? `Mais recente, de ${ultimo.de || "alguém da equipe"}: ${t.body}. Os outros estão em Notificações.`.slice(0, 500) : t.body, alvoDoRecado(ultimo));
      } catch { /* Sem servidor: tenta de novo quando a conexão voltar. */ }
    };
    // Lido ou limpo na lista de Notificações também conta como visto.
    const parar = useNotices.subscribe((agora, antes) => {
      for (const n of antes.items) {
        if (n.read || !n.id.startsWith(PREFIXO)) continue;
        const atual = agora.items.find((x) => x.id === n.id);
        if (!atual || atual.read) marcarVisto(n.id.slice(PREFIXO.length));
      }
    });
    void buscar();
    const conectou = () => void buscar();
    socket.on("ficha:recado", novo);
    socket.on("connect", conectou);
    return () => { parar(); socket.off("ficha:recado", novo); socket.off("connect", conectou); };
  }, [user?.id, ativo]);
}
