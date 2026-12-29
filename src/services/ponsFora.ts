// PONs fora do ar (Zabbix, pelo chat). O servidor manda a lista inteira ao conectar e a cada mudança;
// aqui se decide o que é novidade, sem repetir o que a OLT Cloud já avisou.
export interface PonFora { pop: string; olt: string; slot: string; pon: string; desde: string; clientes: number | null }

const REPETIDO_MS = 15 * 60_000;
export const chavePon = (olt: string, slotPon: string) => `${olt}|${slotPon}`;
const chaveDe = (p: PonFora) => chavePon(p.olt, `${p.slot}/${p.pon}`);

/** O que mudou desde a última lista vista. Caiu de novo (outro horário) conta como novidade. Puro. */
export function compararPons(vistas: PonFora[], atuais: PonFora[]): { novas: PonFora[]; voltaram: PonFora[] } {
  const horario = new Map(vistas.map((p) => [chaveDe(p), p.desde]));
  const agora = new Set(atuais.map(chaveDe));
  return { novas: atuais.filter((p) => horario.get(chaveDe(p)) !== p.desde), voltaram: vistas.filter((p) => !agora.has(chaveDe(p))) };
}

const quando = (iso: string, agora: number) => {
  const d = new Date(iso);
  const hora = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  return d.toDateString() === new Date(agora).toDateString() ? `às ${hora}` : `em ${d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })} às ${hora}`;
};
const quantos = (n: number) => `${n.toLocaleString("pt-BR")} ${n === 1 ? "cliente" : "clientes"}`;

/** Um cartão por OLT, com todas as PONs fora dela. Puro. */
export function cartaoDaOlt(pons: PonFora[], agora = Date.now()): { titulo: string; texto: string } {
  const total = pons.reduce((s, p) => s + (p.clientes ?? 0), 0);
  const linhas = pons.slice(0, 4).map((p) => `${p.slot}/${p.pon}${p.clientes == null ? "" : `: ${quantos(p.clientes)}`}, caiu ${quando(p.desde, agora)}`);
  if (pons.length > 4) linhas.push(`e mais ${pons.length - 4}`);
  return {
    titulo: `${pons.length === 1 ? "PON fora do ar" : `${pons.length} PONs fora do ar`} no ${pons[0].pop}${total ? ` (${quantos(total)})` : ""}`,
    texto: `${pons[0].olt} · ${linhas.join(" · ")}`.slice(0, 480),
  };
}

const avisados = new Map<string, number>();
/** Verdadeiro só para o primeiro aviso da mesma PON em 15 min, venha da OLT Cloud ou do Zabbix. */
export function primeiroAviso(tipo: "fora" | "voltou", chave: string, agora = Date.now()): boolean {
  const k = `${tipo}|${chave}`, antes = avisados.get(k);
  if (antes !== undefined && agora - antes < REPETIDO_MS) return false;
  avisados.set(k, agora);
  avisados.delete(`${tipo === "fora" ? "voltou" : "fora"}|${chave}`); // caiu, voltou e caiu: avisa de novo
  return true;
}
export const chaveDaPon = chaveDe;

const GUARDADO = "workspace:pons-fora";
export const lerVistas = (): PonFora[] => { try { const v = JSON.parse(localStorage.getItem(GUARDADO) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
export const guardarVistas = (l: PonFora[]) => { try { localStorage.setItem(GUARDADO, JSON.stringify(l)); } catch { /* sem espaço: no máximo repete o aviso */ } };
