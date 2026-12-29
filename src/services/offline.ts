import { useEffect } from "react";
import { dehydrate, hydrate, type DehydratedState, type Query, type QueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { create } from "zustand";
import { usuarioDoToken, VALIDADE_OFFLINE_MS } from "../../electron/cofreOffline.dados";
import { useSession, type User } from "../stores/workspace";
import { api } from "./api";
import { socket } from "./socket";
import type { WorkOrder } from "./agenda";

// Modo sem servidor: com a VM fora, o app abre com os últimos dados recebidos (cifrados neste computador). O telefone fala
// direto com a central; a agenda mostra a última resposta. Nada é gravado enquanto o servidor não voltar.
export const useOffline = create<{ ativo: boolean }>(() => ({ ativo: false }));

/** O servidor não respondeu (ou respondeu que está fora). Uma recusa de verdade (401, 404…) não conta. */
export const servidorFora = (e: unknown) => !isAxiosError(e) || !e.response || e.response.status >= 500;

const ler = async (nome: string): Promise<any> => (await window.desktop?.offlineLer?.(nome).catch(() => null)) ?? null;
const gravar = (nome: string, valor: unknown) => void window.desktop?.offlineGravar?.(nome, valor).catch(() => undefined);
const recente = (em: unknown): em is number => typeof em === "number" && Date.now() - em < VALIDADE_OFFLINE_MS;

const ESPERA_MS = 8000;
/** Confere a sessão no servidor sem deixar a pessoa esperando 30 s por um servidor desligado. */
export async function conferirSessao(): Promise<User> {
  let timer = 0;
  try {
    return await Promise.race([
      api.get<User>("/me").then((r) => r.data),
      new Promise<never>((_, falhar) => { timer = window.setTimeout(() => falhar(new Error("O servidor não respondeu.")), ESPERA_MS); }),
    ]);
  } finally { window.clearTimeout(timer); }
}

/** Perfil da pessoa deste token, se o servidor a confirmou neste computador nos últimos 7 dias. */
export async function perfilSalvo(token: string): Promise<User | null> {
  const v = await ler("perfil");
  const id = usuarioDoToken(token);
  return v && id !== null && Number(v.usuario?.id) === id && recente(v.em) ? (v.usuario as User) : null;
}

// ---- Consultas que o menu, o telefone e a agenda precisam para continuar úteis ----
const guardavel = (q: Query) => {
  const [a, b] = q.queryKey;
  return a === "funcoes" || a === "access" || (a === "phone" && b === "diretorio") || (a === "agenda" && (b === "instalacao" || b === "manutencao"));
};
export function consultasParaGuardar(client: QueryClient): DehydratedState {
  const estado = dehydrate(client, { shouldDehydrateQuery: (q) => guardavel(q) && q.state.data !== undefined && recente(q.state.dataUpdatedAt) });
  // Uma atualização que falhou mantém os dados anteriores: eles voltam como dados bons, só mais antigos.
  estado.queries = estado.queries.map(({ promise: _p, ...q }) => ({ ...q, state: { ...q.state, status: "success", error: null, fetchStatus: "idle", fetchFailureCount: 0, fetchFailureReason: null } }));
  return estado;
}
export function restaurarConsultas(client: QueryClient, estado: DehydratedState) {
  // Sem descarte: numa queda longa, a tela aberta horas depois ainda encontra os dados.
  hydrate(client, { ...estado, queries: estado.queries.filter((q) => recente(q.state.dataUpdatedAt)) }, { defaultOptions: { queries: { gcTime: Infinity } } });
}
export async function carregarConsultas(client: QueryClient, usuarioId: number) {
  for (const nome of ["consultas", "consultas-agenda"]) {
    const v = await ler(nome);
    if (v?.usuarioId === usuarioId && Array.isArray(v.estado?.queries))
      try { restaurarConsultas(client, v.estado); } catch { /* formato de outra versão: ignora */ }
  }
}

// ---- Agenda de manutenção (chega pela conexão em tempo real, um dia por vez) ----
type Dia = { em: number; items: WorkOrder[] };
let dias: Record<string, Dia> = {};
let diasDe: number | null = null;
let carregando: Promise<void> | null = null;
let timerAgenda = 0, gravadaEm = 0;
const carregarDias = async (usuarioId: number) => {
  if (diasDe === usuarioId) return carregando;
  diasDe = usuarioId;
  dias = {};
  carregando = (async () => {
    const v = await ler("agenda");
    if (diasDe === usuarioId && v?.usuarioId === usuarioId && v.dias) dias = { ...v.dias, ...dias };
  })();
  return carregando;
};
export async function agendaSalva(usuarioId: number, dia: string): Promise<Dia | null> {
  await carregarDias(usuarioId);
  const d = dias[dia];
  return d && Array.isArray(d.items) && recente(d.em) ? d : null;
}
export async function guardarAgenda(usuarioId: number, dia: string, items: WorkOrder[]) {
  if (!window.desktop?.offlineGravar) return;
  await carregarDias(usuarioId);
  dias[dia] = { em: Date.now(), items };
  // A agenda chega a cada 10 s; no disco basta uma vez por minuto.
  timerAgenda ||= window.setTimeout(() => {
    timerAgenda = 0;
    gravadaEm = Date.now();
    if (useSession.getState().user?.id !== usuarioId) return;
    dias = Object.fromEntries(Object.entries(dias).filter(([, d]) => recente(d.em)));
    gravar("agenda", { usuarioId, dias });
  }, Math.max(3000, gravadaEm + 60_000 - Date.now()));
}

/** Guarda o que chega enquanto há servidor. Na janela destacada da agenda só as consultas dela. */
export function useGuardarOffline(client: QueryClient, janelaAgenda = false) {
  const user = useSession((s) => s.user), ativo = useOffline((s) => s.ativo);
  useEffect(() => {
    if (!user || ativo || janelaAgenda) return;
    const salvar = () => gravar("perfil", { usuario: user, em: Date.now() });
    // Só renova a data com o servidor de fato respondendo.
    const timer = window.setInterval(() => { if (socket?.connected) salvar(); }, 3600_000);
    salvar();
    return () => window.clearInterval(timer);
  }, [user, ativo, janelaAgenda]);
  const id = user?.id;
  useEffect(() => {
    if (!id || !window.desktop?.offlineGravar) return;
    let timer = 0;
    const parar = client.getQueryCache().subscribe((e) => {
      if (timer || e.type !== "updated" || e.action.type !== "success" || !guardavel(e.query)) return;
      timer = window.setTimeout(() => {
        timer = 0;
        if (useSession.getState().user?.id === id) gravar(janelaAgenda ? "consultas-agenda" : "consultas", { usuarioId: id, estado: consultasParaGuardar(client) });
      }, 5000);
    });
    return () => { parar(); window.clearTimeout(timer); };
  }, [client, id, janelaAgenda]);
}

const CONFERIR_MS = 15_000;
/** Percebe a queda com o app aberto e a volta do servidor, sem recarregar a tela nem interromper ligação. */
export function useVigiaServidor(client: QueryClient) {
  const token = useSession((s) => s.token), id = useSession((s) => s.user?.id);
  useEffect(() => {
    if (!token || !id) return;
    let falhas = 0, ocupado = false, parado = false;
    const timer = window.setInterval(async () => {
      const { ativo } = useOffline.getState();
      if (ocupado || (!ativo && socket?.connected)) { if (!ativo) falhas = 0; return; }
      ocupado = true;
      try {
        const user = await conferirSessao();
        falhas = 0;
        if (parado || !useOffline.getState().ativo) return;
        useSession.getState().setSession(token, user);
        useOffline.setState({ ativo: false });
        if (socket && !socket.connected) socket.connect();
        void client.invalidateQueries();
      } catch (e) {
        // Sessão recusada já é tratada em api.ts (volta para a tela de acesso).
        if (!parado && servidorFora(e) && ++falhas >= 2) useOffline.setState({ ativo: true });
      } finally { ocupado = false; }
    }, CONFERIR_MS);
    return () => { parado = true; window.clearInterval(timer); };
  }, [client, token, id]);
}
