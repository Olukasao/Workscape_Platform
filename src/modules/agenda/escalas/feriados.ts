// Feriados nacionais do Brasil (fixos e os que dependem da Páscoa). Municipais e estaduais não entram aqui.

export interface Feriado { data: string; nome: string; facultativo?: boolean }

const iso = (ano: number, mes: number, dia: number) => `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
const somar = (s: string, n: number) => { const d = new Date(`${s}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/** Domingo de Páscoa (algoritmo de Meeus/Jones/Butcher, calendário gregoriano). */
export function pascoa(ano: number): string {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
  return iso(ano, mes, dia);
}

const memo = new Map<number, Map<string, Feriado>>();
export function feriadosDoAno(ano: number): Map<string, Feriado> {
  let m = memo.get(ano);
  if (m) return m;
  const p = pascoa(ano);
  const lista: Feriado[] = [
    { data: iso(ano, 1, 1), nome: "Confraternização Universal" },
    { data: somar(p, -48), nome: "Carnaval", facultativo: true },
    { data: somar(p, -47), nome: "Carnaval", facultativo: true },
    { data: somar(p, -2), nome: "Sexta-feira Santa" },
    { data: iso(ano, 4, 21), nome: "Tiradentes" },
    { data: iso(ano, 5, 1), nome: "Dia do Trabalho" },
    { data: somar(p, 60), nome: "Corpus Christi", facultativo: true },
    { data: iso(ano, 9, 7), nome: "Independência do Brasil" },
    { data: iso(ano, 10, 12), nome: "Nossa Senhora Aparecida" },
    { data: iso(ano, 11, 2), nome: "Finados" },
    { data: iso(ano, 11, 15), nome: "Proclamação da República" },
    { data: iso(ano, 11, 20), nome: "Dia da Consciência Negra" },
    { data: iso(ano, 12, 25), nome: "Natal" },
  ];
  m = new Map(lista.map((f) => [f.data, f]));
  memo.set(ano, m);
  return m;
}

export const feriadoEm = (data: string): Feriado | undefined => feriadosDoAno(Number(data.slice(0, 4))).get(data);
