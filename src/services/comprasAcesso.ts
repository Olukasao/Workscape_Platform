import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import { useSession } from "../stores/workspace";

type AcessoCompras = { can_access?: boolean; can_requester_access?: boolean; unread_notifications?: number };

/** Quem pode abrir Compras (permissões do módulo) e quantos avisos ainda não leu. */
export function useComprasAcesso(liberado: boolean) {
  const user = useSession((s) => s.user);
  const q = useQuery({
    queryKey: ["compras-acesso", user?.id],
    queryFn: async () => (await api.get<AcessoCompras>("/purchase-permissions/me")).data,
    enabled: !!user && liberado,
    staleTime: 60000,
    refetchInterval: 120000,
    retry: false,
  });
  const dados = q.data;
  return {
    visivel: liberado && !!dados?.can_access,
    naoLidas: Number(dados?.unread_notifications || 0),
  };
}
