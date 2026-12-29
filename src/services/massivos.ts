// Massivos abertos: chamados do SGP nas filas "Backbone GPON", os mesmos números do Dashboard.
const PREFIXO = "BACKBONE GPON ACESSANET";
export interface Massivos { total: number; regioes: { nome: string; total: number }[] }

/** Recebe os grupos já normalizados do Dashboard. Fila de região nova entra sozinha. Puro. */
export function massivosAbertos(grupos: Record<string, number> | null | undefined): Massivos | null {
  if (!grupos) return null;
  const regioes = Object.entries(grupos)
    .filter(([k, n]) => k.startsWith(PREFIXO) && n > 0)
    .map(([k, n]) => ({ nome: k.slice(PREFIXO.length).replace(/^[\s|]+/, "") || "Outros", total: n }))
    .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome));
  return { total: regioes.reduce((s, r) => s + r.total, 0), regioes };
}

/**
 * Quem fechou o cartão só volta a vê-lo quando abre massivo novo. `fechadoEm` é a contagem na hora de fechar;
 * ela acompanha as baixas, para 2 → 1 → 2 contar como novo. Devolve null quando o cartão deve aparecer. Puro.
 */
export const acompanharFechado = (fechadoEm: number | null, total: number): number | null =>
  fechadoEm === null || total > fechadoEm ? null : total;

const chaveFechado = (id: string | number) => `workspace:massivos:fechado:${id}`;
export const lerFechado = (id: string | number): number | null => {
  try { const v = localStorage.getItem(chaveFechado(id)); return v !== null && Number.isFinite(Number(v)) ? Number(v) : null; } catch { return null; }
};
/** null = aparecendo. Religar em Configurações também passa por aqui. */
export const guardarFechado = (id: string | number, v: number | null) => {
  try { if (v === null) localStorage.removeItem(chaveFechado(id)); else localStorage.setItem(chaveFechado(id), String(v)); } catch { /* vale só nesta sessão */ }
};
