// Chamados que devem ser da mesma queda. Só "mesma PON" não basta (vizinhos caem em dias diferentes por motivos
// diferentes): os clientes precisam estar fora agora e ter caído praticamente juntos.
import type { EstabilidadeResposta } from "../../services/redeOlt";

export interface GrupoCausa { ids: string[]; pon: string; de: number; ate: number; energia: boolean }
const JUNTOS_MS = 10 * 60_000;

export function agruparPorCausa(chamados: { id: string; onu: EstabilidadeResposta | undefined }[]): GrupoCausa[] {
  const porPon = new Map<string, { id: string; t: number; energia: boolean }[]>();
  for (const { id, onu } of chamados) {
    const eqs = onu?.encontrado !== false ? onu?.equipamentos ?? [] : [];
    if (!eqs.length || eqs.some((e) => /^online$/i.test(e.status.trim()))) continue;
    const e = eqs[0], t = Date.parse(e.ultimas[0] ?? "");
    if (!Number.isFinite(t) || !e.pon) continue;
    const chave = `${e.slot}/${e.pon} de ${e.olt}`;
    porPon.set(chave, [...(porPon.get(chave) ?? []), { id, t, energia: /power|energia/i.test(e.status) }]);
  }
  const grupos: GrupoCausa[] = [];
  for (const [pon, lista] of porPon) {
    lista.sort((a, b) => a.t - b.t);
    for (let i = 0; i < lista.length;) {
      const junto = lista.slice(i).filter((x) => x.t - lista[i].t <= JUNTOS_MS);
      if (junto.length > 1) grupos.push({ ids: junto.map((x) => x.id), pon, de: junto[0].t, ate: junto.at(-1)!.t, energia: junto.every((x) => x.energia) });
      i += junto.length;
    }
  }
  return grupos;
}

const hora = (t: number) => new Date(t).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(",", "");
export const textoGrupo = (g: GrupoCausa) =>
  `${g.ids.length} chamados, provavelmente a mesma causa: PON ${g.pon}, caíram juntos em ${hora(g.de)}. ${g.energia ? "Todos sem energia: confirme se falta luz na rua." : "Confira a caixa e o cabo antes de ir às casas."}`;
