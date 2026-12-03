// Funções puras de exibição do Acervo (sem rede), para testar à parte.

export function tempoRelativo(iso: string) {
  const seg = (new Date(iso).getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });
  const abs = Math.abs(seg);
  if (abs < 60) return "agora há pouco";
  if (abs < 3600) return rtf.format(Math.round(seg / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(seg / 3600), "hour");
  if (abs < 86400 * 7) return rtf.format(Math.round(seg / 86400), "day");
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}
export const dataCompleta = (iso: string) => new Date(iso).toLocaleString("pt-BR", { dateStyle: "long", timeStyle: "short" });
export function tamanhoLegivel(bytes: number) {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
export const iniciais = (nome: string) => nome.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("") || "?";
/** Cada pessoa ganha sempre o mesmo tom, dentro da paleta do espaço. */
export function matizDe(nome: string) {
  let h = 0;
  for (const c of nome) h = (h * 31 + c.charCodeAt(0)) % 360;
  return 200 + (h % 120); // do azul ao magenta
}
/** Separa a legenda em texto e #hashtags clicáveis. */
export function partesDaLegenda(texto: string): Array<{ t: string; tag?: string }> {
  return texto.split(/(#[\p{L}\p{N}_]+)/u).filter(Boolean).map((t) => (t.startsWith("#") ? { t, tag: t.toLowerCase() } : { t }));
}
