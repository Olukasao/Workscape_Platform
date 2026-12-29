import { useQuery } from "@tanstack/react-query";
import { clients } from "./api";
import { useSession } from "../stores/workspace";
import type { ListaAvisos } from "./avisosZabbixCartoes";

const CHAVE = "workspace:avisos-zabbix";
/** Preferência deste computador. Ligado por padrão. */
export const avisarNaTela = () => { try { return localStorage.getItem(CHAVE) !== "0"; } catch { return true; } };
export const definirAvisarNaTela = (v: boolean) => { try { localStorage.setItem(CHAVE, v ? "1" : "0"); } catch { /* fica ligado */ } };

export function useAvisosZabbix() {
  const user = useSession((s) => s.user);
  return useQuery({
    queryKey: ["zabbix-avisos", user?.id], enabled: !!user, refetchInterval: 60_000, retry: 1,
    queryFn: async () => (await clients.chat.get<ListaAvisos>("/integrations/zabbix/avisos")).data,
  });
}
