import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../services/api";

export interface FaturaAberta { id: string | number; vencimento: string; valor: number; valorCorrigido: number; vencida: boolean; diasAtraso: number; link: string | null }
export interface ClienteAberto {
  contrato: string; nome: string; documento: string; faturas: FaturaAberta[];
  emAtraso: boolean; comFaturaAVencer: boolean; qtdVencidas: number; qtdAVencer: number;
  totalVencido: number; totalAVencer: number; diasAtraso: number; proximoVencimento: string | null;
}
export interface Inadimplencia {
  geradoEm: string; demorouSegundos: number; faturasLidas: number;
  periodo: { de: string; ate: string; hoje: string };
  totais: { emAtraso: number; emAtrasoEAVencer: number; soAVencer: number; valorVencido: number; valorAVencer: number };
  clientes: ClienteAberto[];
}
export interface RespostaInadimplencia {
  dados: Inadimplencia | null;
  atualizando: { lidas: number; total: number; desde: string } | null;
  erro: string | null;
}

/** Vem do chat interno, que lê o SGP em segundo plano e guarda por 1 hora. Enquanto lê, pergunta de 5 em 5 s. */
export function useInadimplencia() {
  return useQuery({
    queryKey: ["cobranca-inadimplencia"],
    queryFn: async () => (await api.get<RespostaInadimplencia>("/cobranca/inadimplencia")).data,
    refetchInterval: (q) => (q.state.data?.atualizando ? 5_000 : 5 * 60_000),
    staleTime: 4_000,
  });
}

export function useAtualizarInadimplencia() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => (await api.post<RespostaInadimplencia>("/cobranca/inadimplencia/atualizar")).data,
    onSuccess: (d) => qc.setQueryData(["cobranca-inadimplencia"], d),
  });
}
