import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../services/api";
import { urlDoServidor } from "../cursos/api";

/** Uma imagem ou vídeo da publicação (carrossel). A publicação sempre tem pelo menos uma. */
export interface MidiaAcervo {
  id: number;
  tipo: "imagem" | "video";
  url: string;
  urlDownload: string;
  nomeOriginal: string;
  tamanho: number;
  largura: number | null;
  altura: number | null;
}
export interface PostAcervo {
  id: number;
  tipo: "imagem" | "video";
  legenda: string;
  autor: { id: number; nome: string; avatar?: string | null };
  criadoEm: string;
  atualizadoEm: string;
  fixado: boolean;
  pastaId: number | null;
  marca?: string | null;
  largura: number | null;
  altura: number | null;
  tamanho: number;
  nomeOriginal: string;
  url: string;
  urlDownload: string;
  /** Servidor novo: todas as mídias, na ordem. Servidor antigo não manda (a publicação tem 1 só). */
  midias?: MidiaAcervo[];
  /** .zip com todas as mídias (só quando há mais de uma). */
  urlZip?: string | null;
  curtidas: number;
  curtiu: boolean;
  podeEditar: boolean;
}
export interface PastaAcervo {
  id: number;
  nome: string;
  total: number;
  capa: { tipo: "imagem" | "video"; url: string } | null;
}
interface Lista { itens: PostAcervo[]; avatares?: Record<string, string>; expiraEm: number }

/** Endereço completo no servidor do Chat (dentro do app, "/api/..." sozinho apontaria para o próprio app). */
/** Mídias do post em ordem; publicações antigas viram uma lista de 1. */
export const midiasDe = (p: PostAcervo): MidiaAcervo[] =>
  p.midias?.length ? p.midias : [{ id: 0, tipo: p.tipo, url: p.url, urlDownload: p.urlDownload, nomeOriginal: p.nomeOriginal, tamanho: p.tamanho, largura: p.largura, altura: p.altura }];

export const urlMidia = (rel: string) => urlDoServidor(rel);

const CHAVE = ["acervo", "posts"] as const;

export function useAcervo() {
  return useQuery({
    queryKey: CHAVE,
    queryFn: async () => {
      const d = (await api.get<Lista>("/acervo/posts")).data;
      // a foto de perfil vem uma vez por autor; aqui ela é entregue a cada publicação
      const av = d.avatares ?? {};
      return { ...d, itens: d.itens.map((p) => (av[p.autor.id] ? { ...p, autor: { ...p.autor, avatar: av[p.autor.id] } } : p)) };
    },
    // os links assinados valem 6 h; recarregar de tempos em tempos também traz publicações novas
    refetchInterval: 90_000,
    staleTime: 30_000,
    retry: false,
  });
}

const CHAVE_PASTAS = ["acervo", "pastas"] as const;

export function usePastas() {
  return useQuery({
    queryKey: CHAVE_PASTAS,
    queryFn: async () => (await api.get<{ itens: PastaAcervo[] }>("/acervo/pastas")).data.itens,
    refetchInterval: 90_000,
    staleTime: 30_000,
    retry: false,
  });
}

export function useCriarPasta() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (nome: string) => (await api.post<PastaAcervo>("/acervo/pastas", { nome })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: CHAVE_PASTAS }),
  });
}

export function useRenomearPasta() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { id: number; nome: string }) => (await api.patch<{ id: number; nome: string }>(`/acervo/pastas/${v.id}`, { nome: v.nome })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: CHAVE_PASTAS }),
  });
}

export function useExcluirPasta() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => { await api.delete(`/acervo/pastas/${id}`); return id; },
    // as publicações da pasta voltam para a raiz: recarrega as duas listas
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: CHAVE_PASTAS }), qc.invalidateQueries({ queryKey: CHAVE })]),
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

/** A resposta de publicar/editar não traz a foto de perfil (ela só vem na lista): reaproveita a que já está na tela. */
function comFoto(novo: PostAcervo, itens: PostAcervo[]): PostAcervo {
  if (novo.autor.avatar) return novo;
  const foto = itens.find((p) => p.autor.id === novo.autor.id && p.autor.avatar)?.autor.avatar;
  return foto ? { ...novo, autor: { ...novo.autor, avatar: foto } } : novo;
}

/** Pinned primeiro, depois do mais novo para o mais antigo (mesma ordem do servidor). */
const ordenar = (itens: PostAcervo[]) => [...itens].sort((a, b) => Number(b.fixado) - Number(a.fixado) || b.id - a.id);

export function usePublicar() {
  const qc = useQueryClient();
  return useMutation({
    // vários arquivos no mesmo envio viram UMA publicação com carrossel (a 1ª é a capa)
    mutationFn: async (v: { arquivos: Array<{ arquivo: File; largura?: number; altura?: number }>; legenda: string; pastaId?: number | null; marca?: string | null }) => {
      const form = new FormData();
      if (v.pastaId) form.append("pastaId", String(v.pastaId));
      if (v.marca) form.append("marca", v.marca);
      form.append("legenda", v.legenda);
      // largura/altura sempre uma por arquivo (0 = desconhecida), para manter a ordem
      for (const a of v.arquivos) { form.append("largura", String(a.largura ?? 0)); form.append("altura", String(a.altura ?? 0)); }
      for (const a of v.arquivos) form.append("arquivo", a.arquivo);
      return (await api.post<PostAcervo>("/acervo/posts", form, { timeout: 15 * 60_000 })).data;
    },
    onSuccess: (novo) => {
      trocar(qc, (itens) => ordenar([comFoto(novo, itens), ...itens.filter((p) => p.id !== novo.id)]));
      void qc.invalidateQueries({ queryKey: CHAVE }); // traz a foto de perfil também quando é a 1ª publicação da pessoa
      void qc.invalidateQueries({ queryKey: CHAVE_PASTAS });
    },
  });
}

export function useEditar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { id: number; legenda?: string; fixado?: boolean; pastaId?: number | null; marca?: string | null }) => {
      const { id, ...corpo } = v;
      return (await api.patch<PostAcervo>(`/acervo/posts/${id}`, corpo)).data;
    },
    onSuccess: (p) => {
      trocar(qc, (itens) => ordenar(itens.map((x) => (x.id === p.id ? comFoto(p, itens) : x))));
      void qc.invalidateQueries({ queryKey: CHAVE_PASTAS });
    },
  });
}

export function useExcluir() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => { await api.delete(`/acervo/posts/${id}`); return id; },
    onSuccess: (id) => {
      trocar(qc, (itens) => itens.filter((p) => p.id !== id));
      void qc.invalidateQueries({ queryKey: CHAVE_PASTAS });
    },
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
