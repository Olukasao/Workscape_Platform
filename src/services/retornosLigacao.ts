import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { clients, errorMessage } from "./api";
import { useSession } from "../stores/workspace";

/** Ligação externa que ninguém atendeu e que ainda precisa de retorno. A tarefa some sozinha quando alguém conversa com o número. */
export interface RetornoLigacao {
  callId: number; usuarioId: number; nome?: string; numero: string; resultado: string;
  vezes: number; tentativasDeRetorno: number; desde: string; ultimaEm: string; prazoEm: string; atrasada: boolean; atrasadaMin: number;
}

export const RETORNOS_KEY = ["phone", "retornos"];

/** Retornos pendentes do próprio ramal (atualiza a cada minuto). */
export function useRetornos(ativo = true) {
  const user = useSession((s) => s.user);
  return useQuery({
    queryKey: [...RETORNOS_KEY, user?.id],
    enabled: !!user && ativo,
    refetchInterval: 60_000,
    staleTime: 20_000,
    retry: 0,
    queryFn: async () => (await clients.chat.get<{ retornos: RetornoLigacao[] }>("/phone/retornos")).data.retornos,
  });
}

export function useDispensarRetorno() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (callId: number) => (await clients.chat.post(`/phone/retornos/${callId}/dispensar`)).data,
    onSuccess: () => { void qc.invalidateQueries({ queryKey: RETORNOS_KEY }); },
  });
}

export const erroRetorno = errorMessage;

/** "há 12 min", "há 3 h 10 min", "há 2 dias". */
export function haQuanto(iso: string, agora = Date.now()) {
  const min = Math.max(0, Math.round((agora - Date.parse(iso)) / 60_000));
  if (min < 1) return "agora há pouco";
  if (min < 60) return `há ${min} min`;
  if (min < 24 * 60) return `há ${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ""}`;
  const d = Math.floor(min / (24 * 60));
  return `há ${d} ${d === 1 ? "dia" : "dias"}`;
}
