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

/* ------------------------- Sorteios, prêmios e ganhadores ------------------------- */

export type EstadoSorteio = "DRAFT" | "SANDBOX_TESTING" | "SCHEDULED" | "ACTIVE" | "PAUSED" | "CLOSED" | "SNAPSHOT_LOCKED" | "DRAWN" | "ARCHIVED";
export type AcaoSorteio = "publicar" | "abrir" | "pausar" | "encerrar" | "apurar" | "voltar_rascunho" | "arquivar";

export interface PremioSorteio { position: number; name: string; description: string | null; image: string | null; referenceValueCents: number | null }
export interface GanhadorSorteio {
  id: string;
  position: number;
  luckyNumber: number;
  prize: string | null;
  contract: string | null;
  drawnAt: string;
  deliveredAt: string | null;
  deliveryNote: string | null;
  cliente: { nome: string | null; telefone: string | null; cidade: string | null; cpf: string | null } | null;
}
export interface Sorteio {
  id: string;
  title: string;
  summary: string;
  state: EstadoSorteio;
  heroImage: string | null;
  startsAt: string | null;
  endsAt: string | null;
  drawAt: string | null;
  winnersCount: number;
  editable: boolean;
  actions: AcaoSorteio[];
  numeros: number;
  participantes: number;
  regulationVersion: number;
  prizes: PremioSorteio[];
  draw: { executedAt: string; entries: number; sha256: string } | null;
  winners: GanhadorSorteio[];
}
export interface PainelSorteios { campaigns: Sorteio[]; prizeImages: string[] }

/** Mesmo caminho do painel: chat interno (área Marketing) → servidor do Clube. Ninguém escolhe ganhador. */
export function useSorteios() {
  return useQuery({
    queryKey: ["clube-sorteios"],
    queryFn: async () => (await api.get<PainelSorteios>("/clube/admin/painel")).data,
    staleTime: 15_000,
  });
}

export async function regulamentoSorteio(id: string) {
  return (await api.get<{ version: number; body: string }>(`/clube/admin/campanhas/${id}/regulamento`)).data;
}

export function useAcaoClube<T = unknown>(caminho: "/campanhas" | "/campanhas/editar" | "/premios" | "/premios/remover" | "/regulamento" | "/acao" | "/ganhadores/entrega") {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (corpo: Record<string, unknown>) => (await api.post<T>(`/clube/admin${caminho}`, corpo)).data,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["clube-sorteios"] });
      void qc.invalidateQueries({ queryKey: ["clube-painel"] });
    },
  });
}
