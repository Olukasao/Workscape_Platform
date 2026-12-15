// Escalas: demanda real da Agenda (últimas 4 semanas fechadas), para sugerir mínimos e mostrar os furos.
import { useQuery } from "@tanstack/react-query";
import { addDays, today } from "../../../services/agenda";
import { clients } from "../../../services/api";
import { capacidadePorTecnico, type OsDia } from "./logica";

export const SEMANAS_DE_HISTORICO = 4;
export interface DemandaEquipe { osPorDia: OsDia[]; capacidade: number; totalOs: number; tecnicos: number }
export interface DemandaHistorico { de: string; ate: string; datas: string[]; manutencao: DemandaEquipe; instalacao: DemandaEquipe }

const cancelada = (status: unknown) => /cancel/i.test(String(status ?? ""));
const tecnicoDe = (o: { tecnico?: unknown }) => String(o.tecnico ?? "").trim();

/** As últimas 4 semanas completas (segunda a domingo), terminando no domingo passado. */
export function periodoDoHistorico(hoje = today()) {
  const dow = new Date(`${hoje}T12:00:00Z`).getUTCDay();
  const ate = addDays(hoje, -(dow === 0 ? 7 : dow));
  const de = addDays(ate, -(SEMANAS_DE_HISTORICO * 7 - 1));
  return { de, ate, datas: Array.from({ length: SEMANAS_DE_HISTORICO * 7 }, (_, i) => addDays(de, i)) };
}

async function emLotes<T, R>(itens: T[], tamanho: number, f: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < itens.length; i += tamanho) out.push(...(await Promise.all(itens.slice(i, i + tamanho).map(f))));
  return out;
}

export function useDemandaHistorico(ativo: boolean) {
  const { de, ate, datas } = periodoDoHistorico();
  return useQuery<DemandaHistorico>({
    queryKey: ["escalas", "demanda", de, ate],
    enabled: ativo,
    staleTime: 30 * 60_000,
    retry: false,
    queryFn: async () => {
      // Manutenção: indicadores do servidor da Agenda (total por dia e por técnico).
      const ind = (await clients.agenda.get<{ porDia: Array<{ data: string; total: number }>; ranking: Array<{ tecnico: string; total: number }> }>("/agenda-tecnicos/indicadores", { params: { de, ate }, timeout: 120000 })).data;
      const manut: DemandaEquipe = {
        osPorDia: ind.porDia.map((d) => ({ data: d.data, total: d.total })),
        totalOs: ind.porDia.reduce((a, d) => a + d.total, 0),
        tecnicos: ind.ranking.filter((r) => r.tecnico !== "Sem técnico").length,
        capacidade: capacidadePorTecnico(ind.ranking.filter((r) => r.tecnico !== "Sem técnico").map((r) => r.total), SEMANAS_DE_HISTORICO),
      };
      // Instalação: a agenda de cada dia (poucos pedidos de cada vez para não sobrecarregar o servidor).
      const dias = await emLotes(datas, 3, async (data) => {
        const r = (await clients.agenda.get<{ items?: Array<{ tecnico?: string; status?: string }> }>("/agenda-instalacao/agenda", { params: { data }, timeout: 60000 })).data;
        return { data, items: (r.items ?? []).filter((o) => !cancelada(o.status)) };
      });
      const porTecnico = new Map<string, number>();
      for (const d of dias) for (const o of d.items) { const t = tecnicoDe(o); if (t) porTecnico.set(t, (porTecnico.get(t) ?? 0) + 1); }
      const inst: DemandaEquipe = {
        osPorDia: dias.map((d) => ({ data: d.data, total: d.items.length })),
        totalOs: dias.reduce((a, d) => a + d.items.length, 0),
        tecnicos: porTecnico.size,
        capacidade: capacidadePorTecnico([...porTecnico.values()], SEMANAS_DE_HISTORICO),
      };
      return { de, ate, datas, manutencao: manut, instalacao: inst };
    },
  });
}
