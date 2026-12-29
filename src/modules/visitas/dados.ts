import { useMemo } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { clients } from "../../services/api";
import { addDays, today } from "../../services/agenda";
import { useServers } from "../../stores/workspace";
import { feriadoEm } from "../agenda/escalas/feriados";
import { minutos, type DiaAgenda, type TecnicoDia, type VisitaMarcada } from "./sugestao";

export interface Chamado {
  id: string; numero?: string; fila: string; status?: string; cliente?: string; contrato?: string | null; motivo?: string;
  minutosAberto?: number | null; tempoAbertoLabel?: string; prioridadeAntiga?: boolean; tecnicoResponsavelNome?: string | null; telefone?: string | null;
  endereco: { bairro?: string; cidade?: string; enderecoCompleto?: string };
  latitude: number | null; longitude: number | null; fonteLocalizacao?: string;
  visitaSgp?: VisitaSgp | null;
}
/** Ordem de serviço do chamado no SGP: a aberta ou, sem nenhuma, a última encerrada. */
export interface VisitaSgp { aberta: boolean; data: string | null; tecnico: string | null }
/** Texto do cartão. O chamado pode continuar aberto depois da visita encerrada: avisar evita mandar outro técnico à toa. Puro. */
export function textoVisitaSgp(v: VisitaSgp | null | undefined): string {
  if (!v) return "";
  const dia = v.data?.split("-").reverse().slice(0, 2).join("/");
  const resto = `${dia ? ` ${v.aberta ? "para" : "em"} ${dia}` : ""}${v.tecnico ? `, com ${v.tecnico}` : ""}`;
  return v.aberta ? `Ordem de serviço aberta no SGP${resto}` : `Já teve visita encerrada${resto}. Confira se ainda precisa de outra.`;
}
interface SemLocal { id: string; numero?: string; cliente?: string; contrato?: string | null; fila: string; motivo?: string; enderecoCompleto?: string; visitaSgp?: VisitaSgp | null }
interface Mapa { geradoEm?: string; chamados: Chamado[]; naoLocalizados: SemLocal[] }

/** Hoje e os próximos dias de trabalho (sem domingo nem feriado nacional). */
export function diasDeTrabalho(hoje: string, quantos = 3): string[] {
  const dias = [hoje];
  for (let i = 1; dias.length < quantos && i < 15; i++) {
    const d = addDays(hoje, i);
    if (new Date(`${d}T12:00:00Z`).getUTCDay() !== 0 && !feriadoEm(d)) dias.push(d);
  }
  return dias;
}
const MOTIVOS_FORA: Record<string, string> = { folga: "folga", ferias: "férias", atestado: "atestado", medico: "médico", falta: "falta" };
const segunda = (d: string) => addDays(d, -((new Date(`${d}T12:00:00Z`).getUTCDay() + 6) % 7));

type Bruto = Record<string, any>;
const emSaoPaulo = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const [data, hora] = d.toLocaleString("sv-SE", { timeZone: "America/Sao_Paulo" }).split(" ");
  return { data, hora: hora.slice(0, 5) };
};
/**
 * Com o carro desligado o rastreador passa horas sem enviar, e o carro segue no mesmo lugar (96% das 315 pausas de 26 a 29/12/2026).
 * Por isso a última posição de hoje vale, desde que a leitura do rastreador esteja em dia (`leituraEmDia`).
 */
export function situacaoSinal(t: Bruto, hoje: string, leituraEmDia: boolean): { sinal: "recente" | "parado" | "antigo"; desde?: string } {
  if (["tempo_real", "atual"].includes(t.statusPosicaoGps)) return { sinal: "recente" };
  const em = t.ultimaAtualizacaoLocalizacao ? emSaoPaulo(t.ultimaAtualizacaoLocalizacao) : null;
  return leituraEmDia && t.veiculo?.ignicao === false && em?.data === hoje ? { sinal: "parado", desde: em.hora } : { sinal: "antigo" };
}
/** O servidor está conseguindo ler o rastreador? Se não, um carro "parado" pode já ter saído. */
export function leituraEmDia(dados: Bruto | undefined, agora = Date.now()): boolean {
  const em = Date.parse(dados?.sincronizadoEm || "");
  return Number.isFinite(em) && agora - em < 10 * 60_000 && !dados?.erro && !(dados?.fontes || []).some((f: Bruto) => f.erro);
}
export interface Falta { technician_id: string; absence_reason: string; completed_at?: string | null }
/** A marcação da agenda não tem data de fim. Folga vale só para hoje; férias, atestado e médico valem até alguém retirar. */
export function situacaoFolga(tecnico: string, ausenteNaAgenda: boolean, faltas: Falta[], eHoje: boolean, incluirFolga: boolean): { ausente: boolean; aviso?: string } {
  if (!ausenteNaAgenda) return { ausente: false };
  const dele = faltas.filter((f) => f.technician_id === tecnico && !f.completed_at);
  if (!dele.length || dele.some((f) => f.absence_reason !== "folga")) return { ausente: true };
  if (!eHoje) return { ausente: false, aviso: "Está de folga hoje, confirme se volta neste dia" };
  return incluirFolga ? { ausente: false, aviso: "Marcado de folga hoje" } : { ausente: true };
}
const posicaoDoCarro = (t: Bruto, hoje: string, emDia: boolean): Pick<TecnicoDia, "posicaoAtual" | "paradoDesde"> => {
  if (t.fonteLocalizacao !== "gps_rastreame") return { posicaoAtual: false };
  const { sinal, desde } = situacaoSinal(t, hoje, emDia);
  return { posicaoAtual: sinal !== "antigo", paradoDesde: desde };
};
/** Junta agenda do dia, cadastro, turnos e almoços no formato do cálculo. `manutencao` = quem atende suporte. */
export function montarDia(data: string, rota: Bruto, manutencao: Set<string>, horarios: Bruto, almocos: Bruto, faltas: Falta[] = [], hoje = data, incluirFolga = false, rastreadorEmDia = false): DiaAgenda {
  const turnos = new Map<string, TecnicoDia["turno"]>();
  for (const s of horarios?.shifts || []) {
    const inicio = minutos(s.startTime), fim = minutos(s.endTime);
    if (s.active !== false && inicio !== null && fim !== null) for (const t of s.technicians || []) turnos.set(String(t.id), { inicio, fim });
  }
  const pausas = new Map<string, TecnicoDia["almoco"]>();
  for (const a of almocos?.almocos || []) {
    const inicio = minutos(a.horaInicio), fim = minutos(a.horaFim);
    if (inicio !== null && fim !== null && !a.finalizado) pausas.set(String(a.tecnicoId), { inicio, fim });
  }
  return {
    data,
    tecnicos: (rota?.tecnicos || []).filter((t: Bruto) => manutencao.has(t.id)).map((t: Bruto): TecnicoDia => ({
      id: t.id, latitude: t.latitude, longitude: t.longitude, ...situacaoFolga(t.id, t.status === "ausente", faltas, data === hoje, incluirFolga),
      ...posicaoDoCarro(t, hoje, rastreadorEmDia),
      turno: turnos.get(t.id) ?? null, almoco: pausas.get(t.id) ?? null,
    })),
    visitas: (rota?.chamados || []).map((c: Bruto): VisitaMarcada => ({
      id: String(c.id), contratoId: String(c.contratoId || ""), tecnico: c.tecnicoAtualId, hora: c.horario || "", motivo: c.motivo, status: c.status,
      cliente: c.cliente, latitude: c.latitude, longitude: c.longitude,
    })),
  };
}

export function useDadosVisitas(incluirFolga: boolean, rastreadorEmDia: boolean) {
  const ligado = !!useServers((s) => s.config.agenda);
  const hoje = today(), dias = diasDeTrabalho(hoje);
  const get = async (caminho: string, params?: object) => (await clients.agenda.get(caminho, { params, timeout: 90000 })).data;
  // Offline e Atenuação: chamados de campo do SGP. O Mapa de Chamados da Agenda segue com as filas de suporte.
  const mapa = useQuery<Mapa>({ queryKey: ["agenda", "mapa-chamados", "campo"], enabled: ligado, refetchInterval: 60_000, queryFn: () => get("/agenda-tecnicos/mapa-chamados", { grupo: "campo" }) });
  const cadastro = useQuery<Set<string>>({
    queryKey: ["agenda", "visitas", "cadastro"], enabled: ligado, staleTime: 10 * 60_000,
    // "Noc" é uma coluna da agenda, não uma pessoa que vai à rua.
    queryFn: async () => new Set<string>(((await get("/agenda-tecnicos/tecnicos")).tecnicos || []).filter((t: string) => t.toLowerCase() !== "noc")),
  });
  const faltas = useQuery<Falta[]>({ queryKey: ["agenda", "visitas", "faltas"], enabled: ligado, refetchInterval: 60_000, queryFn: async () => (await get("/technician-absences", { date: hoje })).absences || [] });
  const agendas = useQueries({
    queries: dias.map((data) => ({
      queryKey: ["agenda", "visitas", "dia", data], enabled: ligado, refetchInterval: 60_000,
      queryFn: async () => {
        const [rota, horarios, almocos] = await Promise.all([
          get("/agenda-tecnicos/coordenador-rota", { data }),
          get("/agenda-tecnicos/horarios-semana", { weekStart: segunda(data) }),
          get("/agenda-tecnicos/almocos", { data }),
        ]);
        return { data, rota, horarios, almocos };
      },
    })),
  });
  const pronto = !!cadastro.data && !!faltas.data && agendas.every((a) => a.data);
  return {
    ligado, dias,
    mapa: mapa.data,
    agenda: pronto ? agendas.map((a) => montarDia(a.data!.data, a.data!.rota, cadastro.data!, a.data!.horarios, a.data!.almocos, faltas.data!, hoje, incluirFolga, rastreadorEmDia)) : null,
    motivoFora: (tecnico: string) => { const f = (faltas.data || []).find((x) => x.technician_id === tecnico && !x.completed_at); return f ? MOTIVOS_FORA[f.absence_reason] ?? "" : ""; },
    foraHoje: (faltas.data || []).filter((f) => cadastro.data?.has(f.technician_id) && !f.completed_at && MOTIVOS_FORA[f.absence_reason]).map((f) => `${f.technician_id} (${MOTIVOS_FORA[f.absence_reason]})`),
    temFolga: (faltas.data || []).some((f) => cadastro.data?.has(f.technician_id) && f.absence_reason === "folga"),
    erro: mapa.error || cadastro.error || faltas.error || agendas.find((a) => a.error)?.error || null,
    buscando: mapa.isFetching || agendas.some((a) => a.isFetching),
    atualizadoEm: Math.min(mapa.dataUpdatedAt || Infinity, ...agendas.map((a) => a.dataUpdatedAt || Infinity)),
    atualizar: () => { void mapa.refetch(); void faltas.refetch(); agendas.forEach((a) => void a.refetch()); },
  };
}

export interface Carro { tecnico: string; veiculo: string; latitude: number; longitude: number; sinal: "recente" | "parado" | "antigo"; em: string | null; velocidade: number; ligado: boolean }
/** Técnicos com carro vinculado e posição do rastreador. Sinal parado há muito tempo não pode parecer a posição de agora. */
export function montarCarros(dados: Bruto | undefined, hoje = today(), emDia = leituraEmDia(dados)): Carro[] {
  return (dados?.tecnicos || []).filter((t: Bruto) => t.veiculo && t.fonteLocalizacao === "gps_rastreame" && t.latitude && t.longitude).map((t: Bruto): Carro => ({
    tecnico: t.nome || t.id, latitude: t.latitude, longitude: t.longitude,
    veiculo: [t.veiculo.nomeVeiculo || t.veiculo.nome, t.veiculo.placa].filter(Boolean).join(" · "),
    sinal: situacaoSinal(t, hoje, emDia).sinal,
    em: t.ultimaAtualizacaoLocalizacao || t.veiculo.dataPosicao || null,
    velocidade: Math.round(Number(t.veiculo.velocidade) || 0), ligado: !!t.veiculo.ignicao,
  }));
}
/** Mesma consulta do Coordenador de Rota (a cada 15 s): as duas telas dividem a resposta. */
export function useCarros() {
  const configurado = !!useServers((s) => s.config.agenda);
  const q = useQuery<Bruto>({
    queryKey: ["agenda", "posicoes-tempo-real"], enabled: configurado, refetchInterval: 15_000,
    queryFn: async () => (await clients.agenda.get("/agenda-tecnicos/coordenador-rota/posicoes-tempo-real")).data,
  });
  return { carros: useMemo(() => montarCarros(q.data), [q.data]), falhou: q.isError, emDia: !q.isError && leituraEmDia(q.data) };
}
