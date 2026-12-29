import { useQuery } from "@tanstack/react-query";
import { clients } from "./api";
import { useServers, useSession } from "../stores/workspace";
import type { Pendente } from "../modules/rede/semOnu";

export interface PendentesResposta {
  configurada: boolean; atualizadoEm?: string; semApelido?: boolean; porOlt?: Array<{ olt: string; total: number; semContrato: number }>;
  base?: { lidaEm: string | null; lendo: { lidas: number; total: number } | null; erro: string | null; contratos: number };
  pendentes?: Pendente[];
  /** Os chamados abertos não puderam ser lidos da Agenda: a lista vem sem eles. */
  semChamados?: boolean;
}

export function useContratosSemOnu() {
  const user = useSession((s) => s.user), agenda = useServers((s) => s.config.agenda);
  return useQuery({
    queryKey: ["rede", "contratos-sem-onu", user?.id],
    enabled: !!user, staleTime: 60000, retry: 1,
    // Enquanto o servidor lê a base no SGP (~4 min) ou a lista de ONUs, volta logo para mostrar o resultado.
    refetchInterval: (q) => (q.state.data?.base?.lendo || q.state.data?.semApelido ? 15000 : 5 * 60000),
    queryFn: async (): Promise<PendentesResposta> => {
      let chamados: Array<{ contrato: string; nome?: string; endereco?: string }> = [], semChamados = !agenda;
      if (agenda) try {
        const d = (await clients.agenda.get("/agenda-tecnicos/mapa-chamados", { params: { grupo: "campo" }, timeout: 90000 })).data;
        chamados = [...(d.chamados ?? []), ...(d.naoLocalizados ?? [])].filter((c) => c.contrato).map((c) => ({ contrato: String(c.contrato), nome: c.cliente, endereco: c.endereco?.enderecoCompleto ?? c.enderecoCompleto }));
      } catch { semChamados = true; }
      return { ...(await clients.chat.post<PendentesResposta>("/integrations/olt/cadastro-pendente", { chamados }, { timeout: 90000 })).data, semChamados };
    },
  });
}
