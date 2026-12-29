import { useQuery } from "@tanstack/react-query";
import { clients } from "./api";
import { useServers, useSession } from "../stores/workspace";

export interface PainelMonitoramento { uid: string; titulo: string }
export interface PastaMonitoramento { pasta: string; antiga: boolean; paineis: PainelMonitoramento[] }
export interface Monitoramento { configurado: boolean; base: string; grupos: PastaMonitoramento[] }

/** Painéis do Grafana e o caminho com o passe da pessoa (vale de 12 a 24 h; relido a cada hora). */
export function useMonitoramento() {
  const user = useSession((s) => s.user);
  return useQuery({
    queryKey: ["monitoramento", user?.id],
    enabled: !!user, staleTime: 30 * 60000, refetchInterval: 60 * 60000, retry: 1,
    queryFn: async () => (await clients.chat.get<Monitoramento>("/integrations/monitoramento")).data,
  });
}
/** Endereço do painel dentro do servidor do chat. Os painéis foram desenhados para o tema escuro. */
export const enderecoPainel = (chat: string, base: string, uid: string) =>
  `${chat.replace(/\/+$/, "")}${base}/d/${encodeURIComponent(uid)}?kiosk&theme=dark&timezone=browser`;
export const useServidorChat = () => useServers((s) => s.config.chat);
