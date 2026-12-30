import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { api } from "./api";
import type { ChamadoResumo } from "./clienteLigacao";

/** Segunda via, histórico do contato e anotação da equipe na ficha do cliente. */
export interface FaturaAberta { id: string; vencimento: string; valor: number; vencida: boolean; pix: string | null; linhaDigitavel: string | null; link: string | null }
export interface AnotacaoFicha { texto: string; versao: number; autor: string; em: string | null }
type Base = { id: string; em: string; quem: string };
export type EventoContato =
  | (Base & { tipo: "ligacao"; direcao: "in" | "out"; resultado: string; duracaoSeg: number })
  | (Base & { tipo: "recado"; texto: string; para: string })
  | (Base & { tipo: "wifi"; texto: string; nome?: string });
export interface LinhaDoTempo { dias: number; itens: EventoContato[]; faltou: string[] }

const status = (e: unknown) => (isAxiosError(e) ? e.response?.status ?? 0 : 0);
/** A função da pessoa não tem acesso: o bloco some em vez de mostrar erro. */
export const semAcesso = (e: unknown) => status(e) === 403;
const retry = (n: number, e: unknown) => n < 1 && !(status(e) >= 400 && status(e) < 500);

export const chaveAnotacao = (contrato: string) => ["ficha-anotacao", contrato];
const CAMINHO = "/clientes/ligacao";
export const useFaturas = (contrato: string) => useQuery({ queryKey: ["ficha-faturas", contrato], staleTime: 60_000, retry, queryFn: async () => (await api.get<{ total: number; itens: FaturaAberta[] }>(`${CAMINHO}/faturas/contrato/${contrato}`)).data });
export const useLinhaDoTempo = (contrato: string) => useQuery({ queryKey: ["ficha-linha-do-tempo", contrato], staleTime: 30_000, retry, queryFn: async () => (await api.get<LinhaDoTempo>(`${CAMINHO}/linha-do-tempo/contrato/${contrato}`)).data });
export const useAnotacao = (contrato: string) => useQuery({ queryKey: chaveAnotacao(contrato), staleTime: 30_000, retry, queryFn: async () => (await api.get<AnotacaoFicha>(`${CAMINHO}/anotacao/contrato/${contrato}`)).data });
export const salvarAnotacao = async (contrato: string, texto: string, versao: number) => (await api.put<AnotacaoFicha>(`${CAMINHO}/anotacao/contrato/${contrato}`, { texto, versao })).data;

const p2 = (n: number) => String(n).padStart(2, "0");
/** "Hoje às 15:04", "Ontem às 09:10" ou "12/12 às 15:04" (com o ano quando não é o atual). */
export function quandoFoi(ms: number, agora = Date.now(), comHora = true): string {
  const d = new Date(ms), h = new Date(agora);
  const dias = Math.round((new Date(h.getFullYear(), h.getMonth(), h.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86_400_000);
  const dia = dias === 0 ? "Hoje" : dias === 1 ? "Ontem" : `${p2(d.getDate())}/${p2(d.getMonth() + 1)}${d.getFullYear() === h.getFullYear() ? "" : `/${d.getFullYear()}`}`;
  return comHora ? `${dia} às ${p2(d.getHours())}:${p2(d.getMinutes())}` : dia;
}
export const duracao = (s: number) => (s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ""}`);

/** Data do SGP: "25/08/2026 10:49:12" ou "2026-08-25 10:49". */
export function dataDoChamado(t: string): { ms: number; comHora: boolean } | null {
  const br = /^(\d{2})\/(\d{2})\/(\d{4})(?:[ T](\d{2}):(\d{2}))?/.exec(t), iso = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/.exec(t);
  const m = br ? [br[3], br[2], br[1], br[4], br[5]] : iso ? iso.slice(1, 6) : null;
  if (!m) return null;
  return { ms: new Date(+m[0], +m[1] - 1, +m[2], +(m[3] ?? 0), +(m[4] ?? 0)).getTime(), comHora: m[3] !== undefined };
}

export interface ItemHistorico { id: string; icone: "recebida" | "feita" | "perdida" | "recado" | "wifi" | "chamado"; ms: number; comHora: boolean; titulo: string; detalhe: string }

function daLigacao(e: Extract<EventoContato, { tipo: "ligacao" }>): Pick<ItemHistorico, "icone" | "titulo" | "detalhe"> {
  const quem = e.quem || "Alguém da equipe";
  if (e.resultado === "atendida") return { icone: e.direcao === "in" ? "recebida" : "feita", titulo: e.direcao === "in" ? `${quem} atendeu o cliente` : `${quem} ligou para o cliente`, detalhe: e.duracaoSeg ? `Conversa de ${duracao(e.duracaoSeg)}` : "" };
  if (e.direcao === "in") return { icone: "perdida", titulo: "O cliente ligou e ninguém atendeu", detalhe: e.quem ? `Tocou para ${e.quem}` : "" };
  return { icone: "perdida", titulo: e.resultado === "falhou" ? `${quem} tentou ligar e não completou` : `${quem} ligou e o cliente não atendeu`, detalhe: "" };
}

/** Junta os contatos com os chamados que a ficha já tem, do mais novo para o mais antigo. */
export function montarHistorico(eventos: EventoContato[], chamados: ChamadoResumo[]): ItemHistorico[] {
  const itens: ItemHistorico[] = eventos.map((e) => {
    const base = { id: e.id, ms: Date.parse(e.em), comHora: true };
    if (e.tipo === "ligacao") return { ...base, ...daLigacao(e) };
    if (e.tipo === "recado") return { ...base, icone: "recado", titulo: `${e.quem || "Alguém da equipe"} enviou um recado${e.para ? ` para ${e.para}` : ""}`, detalhe: e.texto };
    return { ...base, icone: "wifi", titulo: e.quem ? `${e.quem} ${e.texto}` : e.texto, detalhe: e.nome ? `Nome novo: ${e.nome}` : "" };
  });
  chamados.forEach((c, i) => {
    const d = dataDoChamado(c.abertoEm);
    if (d) itens.push({ id: `cha-${c.protocolo || i}`, icone: "chamado", ...d, titulo: `Chamado: ${c.tipo || "sem tipo"}`, detalhe: [c.status, c.protocolo && `protocolo ${c.protocolo}`].filter(Boolean).join(" · ") });
  });
  return itens.sort((a, b) => b.ms - a.ms);
}

/** Número pronto para discar (com DDD), ou vazio se o cadastro não tem um telefone completo. */
export function numeroParaDiscar(bruto: string): string {
  let d = bruto.replace(/\D/g, "");
  if (d.startsWith("55") && (d.length === 12 || d.length === 13)) d = d.slice(2);
  if (d.startsWith("0") && (d.length === 11 || d.length === 12)) d = d.slice(1);
  return /^[1-9]\d{9,10}$/.test(d) ? d : "";
}

// Ligação feita pela própria ficha: a janela passa para o modo "ligação" sem perder de qual contrato a pessoa clicou.
let discada: { numero: string; contrato: string } | null = null;
export const lembrarDiscada = (numero: string, contrato: string) => { discada = { numero, contrato }; };
export const contratoDaDiscada = (numero: string, direcao: "in" | "out") => (direcao === "out" && discada && numeroParaDiscar(numero) === discada.numero ? discada.contrato : "");
