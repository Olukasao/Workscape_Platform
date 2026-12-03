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

export interface Refino {
  formato: string; // "" = todos; senão a extensão (mp4, mov, png…)
  periodo: "" | "hoje" | "7d" | "30d";
  autor: number | 0;
  fixadas: boolean;
  curtidas: boolean;
  ordem: "recentes" | "antigas" | "curtidas";
}
export const REFINO_PADRAO: Refino = { formato: "", periodo: "", autor: 0, fixadas: false, curtidas: false, ordem: "recentes" };
export const refinoAtivo = (r: Refino) => r.formato !== "" || r.periodo !== "" || r.autor !== 0 || r.fixadas || r.curtidas || r.ordem !== "recentes";
export const extensaoDe = (nome: string) => (nome.split(".").pop() ?? "").toLowerCase();

/** Aplica formato, período, autor, fixadas, "que curtí" e a ordem escolhida. */
export function aplicarRefino<T extends { id: number; nomeOriginal: string; criadoEm: string; autor: { id: number }; fixado: boolean; curtiu: boolean; curtidas: number }>(itens: T[], r: Refino, agora = Date.now()): T[] {
  const dias = r.periodo === "hoje" ? 1 : r.periodo === "7d" ? 7 : r.periodo === "30d" ? 30 : 0;
  const corte = dias ? agora - dias * 86_400_000 : 0;
  const lista = itens.filter((p) =>
    (!r.formato || extensaoDe(p.nomeOriginal) === r.formato) &&
    (!corte || new Date(p.criadoEm).getTime() >= corte) &&
    (!r.autor || p.autor.id === r.autor) &&
    (!r.fixadas || p.fixado) &&
    (!r.curtidas || p.curtiu));
  if (r.ordem === "antigas") return lista.sort((a, b) => a.id - b.id);
  if (r.ordem === "curtidas") return lista.sort((a, b) => b.curtidas - a.curtidas || b.id - a.id);
  return lista.sort((a, b) => Number(b.fixado) - Number(a.fixado) || b.id - a.id);
}

/** Empresas do grupo que podem marcar uma publicação (mesmas chaves do servidor). */
export type Marca = "acessanet" | "projecta";
export const MARCAS: Array<{ id: Marca; nome: string }> = [
  { id: "acessanet", nome: "AcessaNet" },
  { id: "projecta", nome: "Projecta Empreendimentos" },
];
export const nomeDaMarca = (id: string | null | undefined) => MARCAS.find((m) => m.id === id)?.nome ?? "";
