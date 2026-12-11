import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../services/api";

export interface PainelClube {
  geradoEm: string;
  participantes: number;
  numeros: { pagamentoEmDia: number; missoes: number; total: number };
  missoes: Array<{ key: string; titulo: string; bilhetes: number; feitas: number; pendentes: number }>;
  indicacoes: {
    pendentes: Array<{ protocolo: string; nome: string; cidade: string; status: string; criadoEm: string; codigo: string }>;
    confirmadas: Array<{ codigo: string | null; contrato: string; pedido: string | null; numeros: number; confirmadaEm: string }>;
  };
  quitaram: Array<{ nome: string | null; cpf: string | null; contrato: string | null; em: string }>;
  ultimasMissoes: Array<{ nome: string | null; missao: string; em: string }>;
}

/** Os dados vêm do chat interno, que guarda o token do servidor do Clube e só entrega a quem tem a área Marketing. */
export function usePainelClube() {
  return useQuery({
    queryKey: ["clube-painel"],
    queryFn: async () => (await api.get<PainelClube>("/clube/painel")).data,
    refetchInterval: 60_000,
    staleTime: 20_000,
  });
}

export function useConfirmarIndicacao() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { protocolo: string; contrato: string }) => (await api.post<{ ok: boolean; numeros: number[] }>("/clube/indicacoes/confirmar", v)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["clube-painel"] }),
  });
}
