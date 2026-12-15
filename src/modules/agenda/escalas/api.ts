// Escalas: chamadas ao Chat Interno (/api/escalas) e tempo real.
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { clients } from "../../../services/api";
import { socket } from "../../../services/socket";
import type { DiaEscala, Extra, Grupo, Padrao, Pessoa, Regras, SaldoBanco } from "./logica";

const api = clients.chat;
const BASE = "/escalas";

export interface EscalaMes { mes: string; pessoas: Pessoa[]; dias: DiaEscala[]; extras: Extra[]; banco: SaldoBanco[]; regras: Regras; podeEditar: boolean; admin: boolean }
export interface ExtraEntrada { pessoaId: number; data: string; minutos: number; destino: "pagar" | "banco"; motivo?: string }
export interface Permissoes { modo: "todos" | "lista"; ids: number[] }
export interface PessoaEntrada { nome: string; grupo: Grupo; entrada: string; saida: string; padrao?: Padrao | null; equipe?: "manutencao" | "instalacao" | null }

/** A aba só existe quando o servidor diz que está ligada (chave WORKSCAPE_ESCALAS_ENABLED); desligada, ele responde 404. */
export function useEscalasStatus() {
  return useQuery({
    queryKey: ["escalas", "status"],
    queryFn: async () => {
      try {
        return (await api.get<{ enabled: boolean; podeEditar: boolean; admin: boolean }>(`${BASE}/status`)).data;
      } catch (e) {
        if (axios.isAxiosError(e) && (e.response?.status === 404 || e.response?.status === 503)) return { enabled: false, podeEditar: false, admin: false };
        throw e;
      }
    },
    staleTime: 5 * 60_000,
    retry: false,
  });
}

export function useEscala(mes: string, ativo: boolean) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!ativo) return;
    const mudou = () => void qc.invalidateQueries({ queryKey: ["escalas", "mes"] });
    socket.on("escala:mudou", mudou);
    socket.on("connect", mudou);
    return () => { socket.off("escala:mudou", mudou); socket.off("connect", mudou); };
  }, [ativo, qc]);
  return useQuery({
    queryKey: ["escalas", "mes", mes],
    enabled: ativo,
    staleTime: 20_000,
    queryFn: async () => (await api.get<EscalaMes>(BASE, { params: { mes } })).data,
  });
}

function useMut<T>(fn: (v: T) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries({ queryKey: ["escalas", "mes"] }) });
}

export type ItemDia = Omit<DiaEscala, "tipo"> & { tipo: DiaEscala["tipo"] | "limpar" };
export const useSalvarDias = () => useMut(async (itens: ItemDia[]) => {
  // em lotes: o servidor aceita até 1.500 por vez
  for (let i = 0; i < itens.length; i += 1000) await api.put(`${BASE}/dias`, { itens: itens.slice(i, i + 1000) });
});
export const useAdicionarPessoa = () => useMut(async (p: PessoaEntrada) => (await api.post(`${BASE}/pessoas`, p)).data);
export const useEditarPessoa = () => useMut(async (p: PessoaEntrada & { id: number }) => (await api.put(`${BASE}/pessoas/${p.id}`, p)).data);
export const useRemoverPessoa = () => useMut(async (id: number) => (await api.delete(`${BASE}/pessoas/${id}`)).data);
export const useSalvarRegras = () => useMut(async (r: Regras) => (await api.put(`${BASE}/regras`, r)).data);
export const useLancarExtra = () => useMut(async (x: ExtraEntrada) => (await api.post(`${BASE}/extras`, x)).data);
export const useApagarExtra = () => useMut(async (id: number) => (await api.delete(`${BASE}/extras/${id}`)).data);

/** Painel do administrador: quem pode editar a escala. */
export function usePermissoes(ativo: boolean) {
  return useQuery({
    queryKey: ["escalas", "permissoes"],
    enabled: ativo,
    queryFn: async () => (await api.get<Permissoes & { usuarios: Array<{ id: number; nome: string; setor: string | null }> }>(`${BASE}/permissoes`)).data,
  });
}
export function useSalvarPermissoes() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (p: Permissoes) => (await api.put<Permissoes>(`${BASE}/permissoes`, p)).data,
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["escalas"] }); },
  });
}
