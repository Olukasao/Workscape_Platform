// Saúde do sistema (Admin > Saúde): formatos e textos. Os dados vêm de GET /admin/saude/sistema.
export type Estado = "ok" | "lento" | "falha";
export interface Copia { id: string; nome: string; estado: Estado; em: string | null; bytes: number; guardadas: number }
export interface Servico { nome: string; teste: boolean; estado: "ok" | "parado" | "falha"; desde: string | null; noArMs: number | null; memoria: number }
export interface Parada { caiuEm: string; voltouEm: string; duracaoMs: number; planejada: boolean }
export interface Celular { estado: "ligado" | "sem-telegram" | "sem-sinal" | "teste"; ultimoSinal: string | null }
export interface Sistema {
  verificadoEm: string;
  geral: Estado;
  servidor: { nome: string; ligadoDesde: string; processador: { uso: number; nucleos: number; estado: Estado }; memoria: { uso: number; usada: number; total: number; estado: Estado }; disco: { uso: number; usado: number; livre: number; estado: Estado } } | null;
  paradas: Parada[] | null;
  copias: Copia[];
  servicos: Servico[];
  temperatura: { configurado: boolean; atualizadoEm: string | null; pops: { pop: string; temperatura: number; normal: number; nivel: "alerta" | "critico" | null }[] };
  semLeitura: string[];
  celular: Celular;
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export function duracao(ms: number) {
  const min = Math.max(1, Math.round(ms / 60_000));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 48) return min % 60 ? `${h} h ${min % 60} min` : `${h} h`;
  return plural(Math.floor(h / 24), "dia", "dias");
}

export const atras = (iso: string, agora = Date.now()) => {
  const ms = agora - Date.parse(iso);
  return ms < 60_000 ? "agora" : `há ${duracao(ms).replace(/ h \d+ min$/, " h")}`;
};

export function tamanho(bytes: number) {
  const gb = bytes / 1024 ** 3;
  if (gb >= 1) return `${gb.toLocaleString("pt-BR", { maximumFractionDigits: gb >= 10 ? 0 : 1 })} GB`;
  return `${Math.max(1, Math.round(bytes / 1024 ** 2)).toLocaleString("pt-BR")} MB`;
}

export function resumoParadas(paradas: Parada[]) {
  const quedas = paradas.filter((p) => !p.planejada);
  if (!quedas.length) return "Nenhuma queda.";
  return `${plural(quedas.length, "queda", "quedas")}, ${duracao(quedas.reduce((s, p) => s + p.duracaoMs, 0))} fora do ar no total.`;
}

/** Frase do topo da tela, juntando o servidor com as conexões testadas. */
export function resumoSistema(d: Sistema | undefined) {
  if (!d) return [];
  const s = d.servidor;
  const medidas = s ? ([["disco", s.disco], ["memória", s.memoria], ["processador", s.processador]] as const) : [];
  return [
    ...medidas.filter(([, m]) => m.estado !== "ok").map(([nome, m]) => `${nome} em ${m.uso}%`),
    ...d.servicos.filter((x) => x.estado === "falha" && !x.teste).map((x) => `${x.nome} fora do ar`),
    ...(d.copias.some((c) => c.estado !== "ok") ? ["cópia de segurança atrasada"] : []),
    ...d.temperatura.pops.filter((p) => p.nivel).map((p) => `${p.pop} quente`),
  ];
}
