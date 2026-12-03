import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../services/api";
import { urlDoServidor } from "../cursos/api";

export interface PostAcervo {
  id: number;
  tipo: "imagem" | "video";
  legenda: string;
  autor: { id: number; nome: string };
  criadoEm: string;
  atualizadoEm: string;
  fixado: boolean;
  largura: number | null;
  altura: number | null;
  tamanho: number;
  nomeOriginal: string;
  url: string;
  urlDownload: string;
  curtidas: number;
  curtiu: boolean;
  podeEditar: boolean;
}
interface Lista { itens: PostAcervo[]; expiraEm: number }

/** Endereço completo no servidor do Chat (dentro do app, "/api/..." sozinho apontaria para o próprio app). */
export const urlMidia = (rel: string) => urlDoServidor(rel);

const CHAVE = ["acervo", "posts"] as const;

export function useAcervo() {
  return useQuery({
    queryKey: CHAVE,
    queryFn: async () => (await api.get<Lista>("/acervo/posts")).data,
    // os links assinados valem 6 h; recarregar de tempos em tempos também traz publicações novas
    refetchInterval: 90_000,
    staleTime: 30_000,
    retry: false,
  });
}

export function usePodePublicar() {
  return useQuery({
    queryKey: ["acervo", "eu"],
    queryFn: async () => (await api.get<{ podePublicar: boolean; nome: string }>("/acervo/eu")).data,
    staleTime: 5 * 60_000,
    retry: false,
  });
}

function trocar(qc: ReturnType<typeof useQueryClient>, fn: (itens: PostAcervo[]) => PostAcervo[]) {
  qc.setQueryData<Lista>(CHAVE, (atual) => (atual ? { ...atual, itens: fn(atual.itens) } : atual));
}

/** Pinned primeiro, depois do mais novo para o mais antigo (mesma ordem do servidor). */
const ordenar = (itens: PostAcervo[]) => [...itens].sort((a, b) => Number(b.fixado) - Number(a.fixado) || b.id - a.id);

export function usePublicar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { arquivo: File; legenda: string; largura?: number; altura?: number }) => {
      const form = new FormData();
      form.append("legenda", v.legenda);
      if (v.largura) form.append("largura", String(v.largura));
      if (v.altura) form.append("altura", String(v.altura));
      form.append("arquivo", v.arquivo);
      return (await api.post<PostAcervo>("/acervo/posts", form, { timeout: 15 * 60_000 })).data;
    },
    onSuccess: (novo) => trocar(qc, (itens) => ordenar([novo, ...itens.filter((p) => p.id !== novo.id)])),
  });
}

export function useEditar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { id: number; legenda?: string; fixado?: boolean }) => {
      const { id, ...corpo } = v;
      return (await api.patch<PostAcervo>(`/acervo/posts/${id}`, corpo)).data;
    },
    onSuccess: (p) => trocar(qc, (itens) => ordenar(itens.map((x) => (x.id === p.id ? p : x)))),
  });
}

export function useExcluir() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => { await api.delete(`/acervo/posts/${id}`); return id; },
    onSuccess: (id) => trocar(qc, (itens) => itens.filter((p) => p.id !== id)),
  });
}

export function useCurtir() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => ({ id, ...(await api.post<{ curtiu: boolean; curtidas: number }>(`/acervo/posts/${id}/curtir`)).data }),
    // atualiza na hora, antes da resposta do servidor
    onMutate: (id) => {
      const antes = qc.getQueryData<Lista>(CHAVE);
      trocar(qc, (itens) => itens.map((p) => (p.id === id ? { ...p, curtiu: !p.curtiu, curtidas: p.curtidas + (p.curtiu ? -1 : 1) } : p)));
      return { antes };
    },
    onError: (_e, _id, ctx) => { if (ctx?.antes) qc.setQueryData(CHAVE, ctx.antes); },
    onSuccess: (r) => trocar(qc, (itens) => itens.map((p) => (p.id === r.id ? { ...p, curtiu: r.curtiu, curtidas: r.curtidas } : p))),
  });
}

export * from "./formatos";
