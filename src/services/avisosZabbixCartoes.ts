import type { NivelAviso } from "../stores/avisos";

/** Aviso do Zabbix na hora em que acontece: os mesmos que vão para o Telegram. */
export interface AvisoZabbix { id: string; gatilho: string; voltou: boolean; gravidade: number; equipamento: string; texto: string; quando: string; pon?: { olt: string; slotPon: string } }
export interface LinhaAviso { id: string; gravidade: number; equipamento: string; texto: string; inicio: string; fim: string | null }
export interface ListaAvisos { configurado: boolean; atualizadoEm: string | null; atrasado: boolean; horas: number; avisos: LinhaAviso[] }
export interface CartaoAviso { id: string; chave: string; titulo: string; texto: string; nivel: NivelAviso; voltou: boolean; pon?: AvisoZabbix["pon"] }

export const GRAVIDADES: Record<number, string> = { 3: "Média", 4: "Alta", 5: "Desastre" };
const LOTE = 3; // mais que isso de uma vez vira um cartão só

/** Até 3 avisos, um cartão para cada; em rajada, um resumo. Puro. */
export function cartoesDosAvisos(itens: AvisoZabbix[]): CartaoAviso[] {
  if (itens.length <= LOTE) return itens.map((a) => ({
    id: a.voltou ? `zabbix:voltou:${a.gatilho}` : `zabbix:${a.gatilho}`, chave: `zabbix:${a.id}`,
    titulo: a.voltou ? `Resolvido: ${a.equipamento}` : a.equipamento, texto: a.texto.slice(0, 480),
    nivel: a.voltou ? "info" : a.gravidade >= 5 ? "critico" : "atencao", voltou: a.voltou, ...(a.pon ? { pon: a.pon } : {}),
  }));
  const problemas = itens.filter((a) => !a.voltou), voltas = itens.length - problemas.length;
  const nomes = [...new Set((problemas.length ? problemas : itens).map((a) => a.equipamento))];
  const titulo = [problemas.length ? `${problemas.length} ${problemas.length === 1 ? "problema" : "problemas"}` : "", voltas ? `${voltas} ${voltas === 1 ? "resolvido" : "resolvidos"}` : ""].filter(Boolean).join(" e ");
  return [{
    id: "zabbix:lote", chave: `zabbix:lote:${itens[itens.length - 1].id}`, titulo: `Rede: ${titulo}`,
    texto: `${nomes.slice(0, 4).join(", ")}${nomes.length > 4 ? ` e mais ${nomes.length - 4}` : ""}`.slice(0, 480),
    nivel: !problemas.length ? "info" : problemas.some((a) => a.gravidade >= 5) ? "critico" : "atencao", voltou: !problemas.length,
  }];
}
