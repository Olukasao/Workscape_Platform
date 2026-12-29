// Quedas de PON abertas agora, juntando os alertas da OLT Cloud e o Zabbix (a mesma PON conta uma vez). Tudo puro.
import type { IncidenteRede, PonComProblema } from "./redeOlt";
import type { Massivos } from "./massivos";

export interface PonAberta { olt: string; regiao: string; slotPon: string; desde: string; clientes: number | null; energia: boolean }
const DIA = 24 * 3600_000;
/** "GPON-OLT-DAS-001" -> "DAS", a mesma sigla das filas de backbone do SGP. */
export const regiaoDaOlt = (olt: string) => /OLT-([A-Z]+)/i.exec(olt)?.[1].toUpperCase() ?? olt;
const limpar = (slotPon: string) => slotPon.split("/").map((x) => x.trim()).join("/");

export function ponsAbertas(incidentes: IncidenteRede[] = [], pons: PonComProblema[] = [], agora = Date.now()): PonAberta[] {
  const mapa = new Map<string, PonAberta>();
  const juntar = (p: PonAberta) => {
    const t = Date.parse(p.desde), chave = `${p.olt}|${p.slotPon}`, antes = mapa.get(chave);
    // Porta parada há mais de uma semana ou com um cliente só é ruído (mesma regra dos avisos).
    if (!Number.isFinite(t) || agora - t > 7 * DIA || (p.clientes !== null && p.clientes < 2)) return;
    if (!antes) mapa.set(chave, p);
    else mapa.set(chave, { ...antes, energia: antes.energia && p.energia, clientes: antes.clientes ?? p.clientes, desde: Date.parse(antes.desde) <= t ? antes.desde : p.desde });
  };
  for (const i of incidentes) if (i.tipo.startsWith("pon_") && i.slotPon && i.inicio) juntar({ olt: i.olt, regiao: regiaoDaOlt(i.olt), slotPon: limpar(i.slotPon), desde: i.inicio, clientes: i.dispositivosAtivos, energia: i.tipo === "pon_no_power" });
  for (const p of pons) if (p.tipo === "fora") juntar({ olt: p.olt, regiao: regiaoDaOlt(p.olt), slotPon: `${p.slot}/${p.pon}`, desde: p.desde, clientes: p.clientes ?? null, energia: false });
  return [...mapa.values()].sort((a, b) => (b.clientes ?? 0) - (a.clientes ?? 0));
}

const CARENCIA_MS = 5 * 60_000;
/**
 * Regiões com PON fora há mais de 5 min e nenhum chamado de backbone no SGP. O SGP só dá a contagem por região:
 * se já existe um massivo aberto ali, não dá para saber se é desta PON, e a região não entra. Falta de luz também não,
 * nem PON sem contagem de clientes (pode ser porta vazia).
 */
export function regioesSemChamado(massivos: Massivos | null, abertas: PonAberta[], agora = Date.now()): { regiao: string; pons: PonAberta[] }[] {
  if (!massivos) return [];
  const com = new Set(massivos.regioes.map((r) => r.nome.toUpperCase())), mapa = new Map<string, PonAberta[]>();
  for (const p of abertas) if (!p.energia && p.clientes !== null && !com.has(p.regiao) && agora - Date.parse(p.desde) >= CARENCIA_MS) mapa.set(p.regiao, [...(mapa.get(p.regiao) ?? []), p]);
  return [...mapa].map(([regiao, pons]) => ({ regiao, pons }));
}
