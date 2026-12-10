// Workscape Pulse | Calendário colaborativo: chamadas ao Chat Interno (/api/calendario-colaborativo) e tempo real.
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { clients } from "../../../services/api";
import { serviceEndpoint } from "../../../services/live";
import { socket } from "../../../services/socket";
import { useServers } from "../../../stores/workspace";

export const api = clients.chat;
export const BASE = "/calendario-colaborativo";

export type Prioridade = "normal" | "importante" | "urgente";
export type Pessoa = { id: number; nome: string; avatar?: string | null; setor?: string | null };
export type Anexo = { id: number; nome: string; mime: string; tamanho: number; url: string };
export type NotaAtiva = {
  id: number;
  data: string;
  excluida?: false;
  conteudo: string;
  prioridade: Prioridade;
  os: string | null;
  fixada: boolean;
  lembrete: string | null;
  editada: boolean;
  editadaPor: { id: number; nome: string } | null;
  editadaEm: string | null;
  versao: number;
  criadoEm: string;
  atualizadoEm: string;
  serieId: number | null;
  autor: Pessoa;
  comentarios: number;
  ciencias: { id: number; nome: string }[];
  euCiente: boolean;
  checklistTotal: number;
  checks: number[];
  anexos: Anexo[];
  podeEditar: boolean;
  podeExcluir: boolean;
  podeFixar: boolean;
};
export type NotaApagada = {
  id: number;
  data: string;
  excluida: true;
  excluidaEm: string;
  excluidaPor: { id: number; nome: string };
  autor: Pessoa;
  criadoEm: string;
};
export type Nota = NotaAtiva | NotaApagada;
export type ContagemDia = { total: number; urgentes: number; importantes: number; fixadas: number; pendentes: number };
export type Comentario = {
  id: number;
  texto: string;
  em: string;
  autor: Pessoa;
  podeExcluir: boolean;
  excluido?: boolean;
  excluidoEm?: string;
  excluidoPor?: { id: number; nome: string };
};

export const chaves = {
  status: ["calendario", "status"] as const,
  mes: (mes: string) => ["calendario", "mes", mes] as const,
  dia: (data: string) => ["calendario", "dia", data] as const,
  comentarios: (id: number) => ["calendario", "comentarios", id] as const,
  pessoas: ["calendario", "pessoas"] as const,
};

/**
 * A aba só existe quando o servidor diz que está ligada. Com a chave
 * WORKSCAPE_PULSE_CALENDAR_ENABLED desligada o servidor responde 404 e nada aparece.
 */
export function useCalendarioStatus() {
  return useQuery({
    queryKey: chaves.status,
    queryFn: async () => {
      try {
        return (await api.get<{ enabled: boolean; podeModerar: boolean; eu: { id: number; nome: string } }>(`${BASE}/status`)).data;
      } catch (e) {
        if (axios.isAxiosError(e) && (e.response?.status === 404 || e.response?.status === 503)) return { enabled: false, podeModerar: false, eu: null };
        throw e;
      }
    },
    staleTime: 5 * 60_000,
    retry: false,
  });
}

export function useMes(mes: string, ativo: boolean) {
  return useQuery({
    queryKey: chaves.mes(mes),
    queryFn: async () => (await api.get<{ mes: string; dias: Record<string, ContagemDia> }>(`${BASE}/mes`, { params: { mes } })).data.dias,
    enabled: ativo,
    staleTime: 30_000,
  });
}

export function useDia(data: string, ativo: boolean) {
  return useQuery({
    queryKey: chaves.dia(data),
    queryFn: async () => (await api.get<{ data: string; notas: Nota[] }>(`${BASE}/dia/${data}`)).data.notas,
    enabled: ativo,
    staleTime: 15_000,
  });
}

export function usePessoas(ativo: boolean) {
  return useQuery({
    queryKey: chaves.pessoas,
    queryFn: async () => (await api.get<{ pessoas: Pessoa[] }>(`${BASE}/pessoas`)).data.pessoas,
    enabled: ativo,
    staleTime: 10 * 60_000,
  });
}

/** Endereço completo de um anexo (o servidor devolve o caminho com assinatura de 1 hora). */
export function urlAnexo(caminho: string) {
  const origem = useServers.getState().config.chat;
  return origem ? `${serviceEndpoint("chat", origem)}${caminho}` : caminho;
}

export const estaApagada = (n: Nota): n is NotaApagada => n.excluida === true;

/**
 * Tempo real: entra na sala do dia (quem está vendo, quem está digitando) e,
 * quando qualquer anotação muda, recarrega só o dia e os contadores afetados.
 */
export function useTempoReal(data: string, ativo: boolean) {
  const qc = useQueryClient();
  const [presentes, setPresentes] = useState<{ id: number; nome: string }[]>([]);
  const [digitando, setDigitando] = useState<{ id: number; nome: string; ate: number }[]>([]);
  useEffect(() => {
    if (!ativo) return;
    const s = socket;
    const entrar = () => s.emit("calendario:entrar", { data });
    const mudou = (e: { data?: string }) => {
      if (!e?.data) return;
      void qc.invalidateQueries({ queryKey: chaves.dia(e.data) });
      void qc.invalidateQueries({ queryKey: chaves.mes(e.data.slice(0, 7)) });
      void qc.invalidateQueries({ queryKey: ["calendario", "comentarios"] });
    };
    const quem = (e: { data: string; pessoas: { id: number; nome: string }[] }) => { if (e?.data === data) setPresentes(e.pessoas || []); };
    const digita = (e: { data: string; usuario: { id: number; nome: string } }) => {
      if (e?.data !== data || !e.usuario) return;
      setDigitando((l) => [...l.filter((x) => x.id !== e.usuario.id), { ...e.usuario, ate: Date.now() + 4000 }]);
    };
    // Voltou a conexão: entra de novo e recarrega (pode ter perdido mudanças enquanto estava fora).
    const reconectou = () => { entrar(); void qc.invalidateQueries({ queryKey: ["calendario"] }); };
    s.on("calendario:mudou", mudou);
    s.on("calendario:presentes", quem);
    s.on("calendario:digitando", digita);
    s.on("connect", reconectou);
    if (s.connected) entrar();
    const limpar = setInterval(() => setDigitando((l) => (l.some((x) => x.ate < Date.now()) ? l.filter((x) => x.ate >= Date.now()) : l)), 1000);
    return () => {
      s.emit("calendario:sair");
      s.off("calendario:mudou", mudou);
      s.off("calendario:presentes", quem);
      s.off("calendario:digitando", digita);
      s.off("connect", reconectou);
      clearInterval(limpar);
      setPresentes([]);
      setDigitando([]);
    };
  }, [data, ativo, qc]);
  return { presentes, digitando };
}

let ultimoAviso = 0;
export function avisarDigitando(notaId?: number) {
  if (Date.now() - ultimoAviso < 2000) return;
  ultimoAviso = Date.now();
  socket.emit("calendario:digitando", { notaId });
}
