// Escalas: montagem 5x2, conferência das regras e sugestões. Tudo puro (sem tela, sem rede), para poder testar.
//
// A "inteligência" é uma busca explicada: cada escala recebe uma nota de problemas (dia sem gente, NOC descoberto em
// algum horário, semana com dias demais, dias seguidos demais, fim de semana mal repartido). Para gerar ou sugerir,
// o motor simula trocas de folga e de horário e só fica com as que baixam a nota.

export type Grupo = "noc" | "rua";
export type Tipo = "trabalho" | "folga" | "ferias" | "atestado" | "banco";
export type TipoDiaSemana = "util" | "sab" | "dom";

/** Modelo semanal: dias de folga (0=domingo ... 6=sábado) de cada semana do rodízio; `inicio` é a segunda-feira da semana 1. */
export interface Padrao { inicio: string; semanas: number[][] }
export interface Pessoa { id: number; nome: string; grupo: Grupo; entrada: string; saida: string; padrao?: Padrao | null; equipe?: "manutencao" | "instalacao" | null }
export interface DiaEscala { pessoaId: number; data: string; tipo: Tipo; entrada?: string | null; saida?: string | null; nota?: string | null }
export interface Minimo { util: number; sab: number; dom: number }
export interface Regras {
  /** Duração de um dia de trabalho (para abater uma folga de banco de horas). */
  jornadaMin: number;
  diasTrabalhoSemana: number;
  maxDiasSeguidos: number;
  /** `porDia`: mínimo de cada dia da semana (0=domingo ... 6=sábado); onde for nulo vale o `minimo` do tipo de dia. */
  noc: { inicio: string; fim: string; minimo: Minimo; porDia?: Array<number | null> };
  rua: { minimo: Minimo; porDia?: Array<number | null> };
  /** Conferir se o NOC cobre a janela de horas. O foco da escala é o dia da semana, então começa desligado. */
  conferirHorarios?: boolean;
}
export const REGRAS_PADRAO: Regras = {
  jornadaMin: 480,
  diasTrabalhoSemana: 5,
  maxDiasSeguidos: 6,
  noc: { inicio: "08:00", fim: "22:00", minimo: { util: 1, sab: 1, dom: 1 } },
  rua: { minimo: { util: 3, sab: 1, dom: 0 } },
  conferirHorarios: false,
};

export type Grade = Map<number, Map<string, DiaEscala>>;

// ---------- datas (só texto AAAA-MM-DD, sem fuso) ----------
const paraData = (s: string) => new Date(`${s}T12:00:00Z`);
export const somarDias = (s: string, n: number) => { const d = paraData(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/** 0 = domingo … 6 = sábado */
export const diaDaSemana = (s: string) => paraData(s).getUTCDay();
export const tipoDoDia = (s: string): TipoDiaSemana => { const d = diaDaSemana(s); return d === 0 ? "dom" : d === 6 ? "sab" : "util"; };
export const diasDoMes = (mes: string): string[] => {
  const out: string[] = [];
  for (let d = `${mes}-01`; d.startsWith(mes); d = somarDias(d, 1)) out.push(d);
  return out;
};
/** Segunda-feira da semana de uma data. */
export const inicioDaSemana = (s: string) => somarDias(s, -((diaDaSemana(s) + 6) % 7));
export const NOMES_DIA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
export const nomeDoDia = (s: string) => `${NOMES_DIA[diaDaSemana(s)]} ${s.slice(8)}/${s.slice(5, 7)}`;

const minutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const FOLGA = new Set<Tipo>(["folga", "ferias", "atestado", "banco"]);
export const ehFolga = (t?: Tipo) => !!t && FOLGA.has(t);

export function montarGrade(dias: DiaEscala[]): Grade {
  const g: Grade = new Map();
  for (const d of dias) (g.get(d.pessoaId) ?? g.set(d.pessoaId, new Map()).get(d.pessoaId)!).set(d.data, d);
  return g;
}
const clonar = (g: Grade): Grade => new Map([...g].map(([id, m]) => [id, new Map(m)]));
const ler = (g: Grade, id: number, data: string) => g.get(id)?.get(data);
const gravar = (g: Grade, d: DiaEscala) => { (g.get(d.pessoaId) ?? g.set(d.pessoaId, new Map()).get(d.pessoaId)!).set(d.data, d); };
export const gradeParaLista = (g: Grade): DiaEscala[] => [...g.values()].flatMap((m) => [...m.values()]);

/** Faixa de trabalho do dia em minutos (a saída que vira a noite continua no mesmo dia, até 24h). */
export function faixaDe(p: Pessoa, d?: DiaEscala): [number, number] {
  const ini = minutos(d?.entrada ?? p.entrada);
  let fim = minutos(d?.saida ?? p.saida);
  if (fim <= ini) fim = 24 * 60;
  return [ini, fim];
}

// ---------- cobertura ----------
/** Mínimo de gente de um grupo num dia da semana (0=domingo ... 6=sábado): o específico do dia, se houver, ou o do tipo de dia. */
export function minimoNoDiaSemana(regras: Regras, grupo: Grupo, dow: number): number {
  const esp = regras[grupo].porDia?.[dow];
  if (typeof esp === "number") return esp;
  return regras[grupo].minimo[dow === 0 ? "dom" : dow === 6 ? "sab" : "util"];
}
function minimoDoDia(regras: Regras, grupo: Grupo, data: string) { return minimoNoDiaSemana(regras, grupo, diaDaSemana(data)); }

/** Quem está trabalhando no dia, num grupo. */
export function escalados(pessoas: Pessoa[], g: Grade, grupo: Grupo, data: string) {
  return pessoas.filter((p) => p.grupo === grupo && ler(g, p.id, data)?.tipo === "trabalho");
}

/** Trechos da janela do NOC em que ninguém está. */
export function buracosDoNoc(pessoas: Pessoa[], g: Grade, regras: Regras, data: string): Array<[number, number]> {
  if (minimoDoDia(regras, "noc", data) <= 0) return [];
  const ini = minutos(regras.noc.inicio), fim = minutos(regras.noc.fim);
  const faixas = escalados(pessoas, g, "noc", data).map((p) => faixaDe(p, ler(g, p.id, data))).sort((a, b) => a[0] - b[0]);
  const buracos: Array<[number, number]> = [];
  let cursor = ini;
  for (const [a, b] of faixas) {
    if (b <= cursor) continue;
    if (a > cursor) buracos.push([cursor, Math.min(a, fim)]);
    cursor = Math.max(cursor, b);
    if (cursor >= fim) break;
  }
  if (cursor < fim) buracos.push([cursor, fim]);
  return buracos.filter(([a, b]) => b > a);
}

/** O dia já foi montado para alguém? (mês em branco não gera alerta.) */
const diaPlanejado = (pessoas: Pessoa[], g: Grade, data: string) => pessoas.some((p) => ler(g, p.id, data));

// ---------- contexto do mês (calculado uma vez) ----------
interface ContextoMes { dias: string[]; todas: string[]; tipos: TipoDiaSemana[]; semanas: string[][] }
const memo = new Map<string, ContextoMes>();
function contexto(mes: string): ContextoMes {
  let c = memo.get(mes);
  if (!c) {
    const dias = diasDoMes(mes);
    const todas = [...Array.from({ length: 8 }, (_, i) => somarDias(dias[0], i - 8)), ...dias, ...Array.from({ length: 8 }, (_, i) => somarDias(dias.at(-1)!, i + 1))];
    const segs = [...new Set(dias.map(inicioDaSemana))];
    c = { dias, todas, tipos: dias.map(tipoDoDia), semanas: segs.map((seg) => Array.from({ length: 7 }, (_, i) => somarDias(seg, i))) };
    memo.set(mes, c);
  }
  return c;
}

// ---------- problemas ----------
export type TipoProblema = "cobertura" | "janela" | "semana" | "seguidos";
export interface Problema { chave: string; tipo: TipoProblema; data: string; pessoaId?: number; grupo?: Grupo; peso: number; texto: string }

const rotuloGrupo = (g: Grupo, n = 2) => (g === "noc" ? "no NOC" : n === 1 ? "técnico de rua" : "técnicos de rua");

export function problemas(pessoas: Pessoa[], g: Grade, regras: Regras, mes: string): Problema[] {
  const out: Problema[] = [];
  const { dias } = contexto(mes);
  for (const data of dias) {
    if (!diaPlanejado(pessoas, g, data)) continue;
    for (const grupo of ["noc", "rua"] as const) {
      if (!pessoas.some((p) => p.grupo === grupo)) continue;
      const min = minimoDoDia(regras, grupo, data);
      const n = escalados(pessoas, g, grupo, data).length;
      if (n < min) {
        out.push({ chave: `cob|${grupo}|${data}`, tipo: "cobertura", data, grupo, peso: (min - n) * 100, texto: `${nomeDoDia(data)}: ${n} ${rotuloGrupo(grupo, n)} escalado${n === 1 ? "" : "s"}, o mínimo é ${min}.` });
      }
    }
    if (regras.conferirHorarios) for (const [a, b] of buracosDoNoc(pessoas, g, regras, data)) {
      out.push({ chave: `jan|${data}|${a}`, tipo: "janela", data, grupo: "noc", peso: Math.ceil((b - a) / 10), texto: `${nomeDoDia(data)}: ninguém no NOC das ${hhmm(a)} às ${hhmm(b)}.` });
    }
  }
  for (const p of pessoas) {
    // semana inteira marcada (segunda a domingo) com dias de trabalho demais
    const vistas = new Set<string>();
    for (const data of dias) {
      const seg = inicioDaSemana(data);
      if (vistas.has(seg)) continue;
      vistas.add(seg);
      const sem = Array.from({ length: 7 }, (_, i) => ler(g, p.id, somarDias(seg, i)));
      if (sem.some((d) => !d)) continue;
      const trab = sem.filter((d) => d!.tipo === "trabalho").length;
      if (trab > regras.diasTrabalhoSemana) out.push({ chave: `sem|${p.id}|${seg}`, tipo: "semana", data: seg, pessoaId: p.id, peso: (trab - regras.diasTrabalhoSemana) * 80, texto: `${p.nome} trabalha ${trab} dias na semana de ${seg.slice(8)}/${seg.slice(5, 7)} (o limite é ${regras.diasTrabalhoSemana}).` });
    }
    // dias seguidos de trabalho (um dia sem marcação quebra a sequência)
    let seq = 0, ini = "";
    for (const data of contexto(mes).todas) {
      if (ler(g, p.id, data)?.tipo === "trabalho") {
        seq = seq === 0 ? 1 : seq + 1;
        if (seq === 1) ini = data;
        if (seq > regras.maxDiasSeguidos && data.startsWith(mes)) {
          const chave = `seg|${p.id}|${ini}`;
          const q = out.find((x) => x.chave === chave);
          if (q) q.peso += 60;
          else out.push({ chave, tipo: "seguidos", data, pessoaId: p.id, peso: 60, texto: `${p.nome} trabalha mais de ${regras.maxDiasSeguidos} dias seguidos a partir de ${nomeDoDia(ini)}.` });
        }
      } else seq = 0;
    }
  }
  return out;
}

/** Fim de semana trabalhado por pessoa (sábados e domingos), para repartir de forma justa dentro do grupo. */
export function fimDeSemanaTrabalhado(pessoas: Pessoa[], g: Grade, mes: string) {
  const r = new Map<number, { sab: number; dom: number }>();
  for (const p of pessoas) {
    let sab = 0, dom = 0;
    for (const data of diasDoMes(mes)) {
      if (ler(g, p.id, data)?.tipo !== "trabalho") continue;
      const t = tipoDoDia(data);
      if (t === "sab") sab += 1; else if (t === "dom") dom += 1;
    }
    r.set(p.id, { sab, dom });
  }
  return r;
}

/**
 * Nota numérica (menor é melhor). Dá o mesmo número que somar os pesos de `problemas()` mais a injustiça, mas sem montar
 * textos, para poder simular centenas de trocas.
 */
export function nota(pessoas: Pessoa[], g: Grade, regras: Regras, mes: string) {
  const { dias, todas, tipos, semanas } = contexto(mes);
  const temGrupo = { noc: pessoas.some((p) => p.grupo === "noc"), rua: pessoas.some((p) => p.grupo === "rua") };
  let total = 0;
  const fds = new Map<number, [number, number]>();
  for (const p of pessoas) fds.set(p.id, [0, 0]);
  for (let i = 0; i < dias.length; i++) {
    const data = dias[i], tipo = tipos[i];
    const dow = diaDaSemana(data), minNoc = minimoNoDiaSemana(regras, "noc", dow), minRua = minimoNoDiaSemana(regras, "rua", dow);
    let planejado = false, nNoc = 0, nRua = 0;
    const faixas: Array<[number, number]> = [];
    for (const p of pessoas) {
      const d = g.get(p.id)?.get(data);
      if (!d) continue;
      planejado = true;
      if (d.tipo !== "trabalho") continue;
      if (p.grupo === "noc") { nNoc += 1; faixas.push(faixaDe(p, d)); } else nRua += 1;
      if (tipo !== "util") fds.get(p.id)![tipo === "sab" ? 0 : 1] += 1;
    }
    if (!planejado) continue;
    if (temGrupo.noc && nNoc < minNoc) total += (minNoc - nNoc) * 100;
    if (temGrupo.rua && nRua < minRua) total += (minRua - nRua) * 100;
    if (regras.conferirHorarios && minNoc > 0) {
      const ini = minutos(regras.noc.inicio), fim = minutos(regras.noc.fim);
      faixas.sort((a, b) => a[0] - b[0]);
      let cursor = ini;
      for (const [a, b] of faixas) {
        if (b <= cursor) continue;
        if (a > cursor) { const f = Math.min(a, fim); if (f > cursor) total += Math.ceil((f - cursor) / 10); }
        cursor = Math.max(cursor, b);
        if (cursor >= fim) break;
      }
      if (cursor < fim) total += Math.ceil((fim - cursor) / 10);
    }
  }
  for (const p of pessoas) {
    const linha = g.get(p.id);
    if (!linha) continue;
    for (const sem of semanas) {
      let trab = 0, completa = true;
      for (const data of sem) { const d = linha.get(data); if (!d) { completa = false; break; } if (d.tipo === "trabalho") trab += 1; }
      if (completa && trab > regras.diasTrabalhoSemana) total += (trab - regras.diasTrabalhoSemana) * 80;
    }
    let seq = 0;
    for (const data of todas) {
      if (linha.get(data)?.tipo === "trabalho") { seq += 1; if (seq > regras.maxDiasSeguidos && data.startsWith(mes)) total += 60; } else seq = 0;
    }
  }
  for (const grupo of ["noc", "rua"] as const) {
    const ps = pessoas.filter((p) => p.grupo === grupo);
    if (ps.length < 2) continue;
    for (const k of [0, 1]) {
      const v = ps.map((p) => fds.get(p.id)![k]);
      const media = v.reduce((a, b) => a + b, 0) / v.length;
      total += 4 * v.reduce((acc, x) => acc + (x - media) ** 2, 0);
    }
  }
  return total;
}

// ---------- modelo semanal ----------
const diasEntre = (a: string, b: string) => Math.round((paraData(b).getTime() - paraData(a).getTime()) / 86_400_000);
const modulo = (n: number, m: number) => ((n % m) + m) % m;

/** A pessoa folga nesta data pelo modelo dela? (undefined = não tem modelo.) */
export function folgaPeloModelo(p: Pessoa, data: string): boolean | undefined {
  const pd = p.padrao;
  if (!pd || !pd.semanas.length) return undefined;
  const sem = modulo(Math.floor(diasEntre(inicioDaSemana(pd.inicio), inicioDaSemana(data)) / 7), pd.semanas.length);
  return pd.semanas[sem].includes(diaDaSemana(data));
}

/** Gira as semanas do rodízio para que a posição 0 seja a semana que começa em `segunda` (para mostrar e salvar todos alinhados). */
export function alinharPadrao(pd: Padrao, segunda: string): number[][] {
  const n = pd.semanas.length;
  if (!n) return [];
  const desloc = modulo(Math.floor(diasEntre(inicioDaSemana(pd.inicio), inicioDaSemana(segunda)) / 7), n);
  return pd.semanas.map((_, i) => [...pd.semanas[(i + desloc) % n]]);
}

export const DIAS_SEMANA_CURTO = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"]; // ordem segunda a domingo
export const DIA_DA_SEMANA_SEG_DOM = [1, 2, 3, 4, 5, 6, 0]; // converte posição (segunda..domingo) para getUTCDay

/**
 * Sugere o modelo semanal de um grupo: escolhe, pessoa a pessoa, os dias de folga que mantêm o mínimo de cada dia da
 * semana, espalham as folgas e repartem os fins de semana. Com rodízio de mais de uma semana, quem folgou no fim de
 * semana trabalha no seguinte. Devolve o modelo de cada pessoa do grupo.
 */
export function sugerirModelo(pessoas: Pessoa[], grupo: Grupo, regras: Regras, inicio: string, semanasRodizio = 1): Map<number, Padrao> {
  const ps = pessoas.filter((p) => p.grupo === grupo);
  const out = new Map<number, number[][]>(ps.map((p) => [p.id, []]));
  const folgasPorSemana = Math.max(0, Math.min(6, 7 - regras.diasTrabalhoSemana));
  const fdsFolga = new Map(ps.map((p) => [p.id, 0]));
  const seg = inicioDaSemana(inicio);
  for (let w = 0; w < semanasRodizio; w++) {
    const folgaNoDia = new Array(7).fill(0);
    const ordem = [...ps].sort((a, b) => (fdsFolga.get(a.id)! - fdsFolga.get(b.id)!) || a.id - b.id); // quem folgou menos fins de semana escolhe primeiro
    for (const p of ordem) {
      let melhor: number[] = [], custoMelhor = Infinity;
      for (const c of combinacoes(DIA_DA_SEMANA_SEG_DOM, folgasPorSemana)) {
        let custo = 0;
        for (const d of c) {
          const min = minimoNoDiaSemana(regras, grupo, d);
          if (ps.length - folgaNoDia[d] - 1 < min) custo += 1000;
          custo += folgaNoDia[d] * 10;
          if (d === 0 || d === 6) custo += (fdsFolga.get(p.id) ?? 0) * 6;
        }
        const pos = c.map((d) => modulo(d - 1, 7)).sort((a, b) => a - b);
        if (pos.length === 2 && (pos[1] - pos[0] === 1)) custo -= 15; // folgas coladas descansam mais
        if (custo < custoMelhor) { custoMelhor = custo; melhor = c; }
      }
      for (const d of melhor) { folgaNoDia[d] += 1; if (d === 0 || d === 6) fdsFolga.set(p.id, fdsFolga.get(p.id)! + 1); }
      out.get(p.id)!.push([...melhor].sort((a, b) => a - b));
    }
  }
  return new Map([...out].map(([id, semanas]) => [id, { inicio: seg, semanas }]));
}

export interface CoberturaDia { dia: number; min: number; max: number; exigido: number }
/** Quantos trabalham em cada dia da semana (segunda a domingo), do menor ao maior número que aparece no período dado. */
export function coberturaPorDiaDaSemana(pessoas: Pessoa[], grupo: Grupo, regras: Regras, datas: string[], trabalha: (p: Pessoa, data: string) => boolean | undefined): CoberturaDia[] {
  const ps = pessoas.filter((p) => p.grupo === grupo);
  return DIA_DA_SEMANA_SEG_DOM.map((dia) => {
    const contagens: number[] = [];
    for (const data of datas) {
      if (diaDaSemana(data) !== dia) continue;
      let n = 0, conhecido = false;
      for (const p of ps) { const t = trabalha(p, data); if (t !== undefined) conhecido = true; if (t) n += 1; }
      if (conhecido) contagens.push(n);
    }
    return { dia, min: contagens.length ? Math.min(...contagens) : 0, max: contagens.length ? Math.max(...contagens) : 0, exigido: minimoNoDiaSemana(regras, grupo, dia) };
  });
}
/** Cobertura pelo modelo semanal (as próximas 12 semanas cobrem qualquer rodízio de 1 a 4). */
export const coberturaDoModelo = (pessoas: Pessoa[], grupo: Grupo, regras: Regras, inicio: string) =>
  coberturaPorDiaDaSemana(pessoas, grupo, regras, Array.from({ length: 84 }, (_, i) => somarDias(inicioDaSemana(inicio), i)), (p, d) => { const f = folgaPeloModelo(p, d); return f === undefined ? undefined : !f; });
/** Cobertura do que está marcado na escala do mês. */
export const coberturaDaGrade = (pessoas: Pessoa[], g: Grade, grupo: Grupo, regras: Regras, mes: string) =>
  coberturaPorDiaDaSemana(pessoas, grupo, regras, diasDoMes(mes), (p, d) => { const t = ler(g, p.id, d)?.tipo; return t === undefined ? undefined : t === "trabalho"; });

// ---------- gerar ----------
function combinacoes<T>(lista: T[], k: number): T[][] {
  if (k === 0) return [[]];
  if (lista.length < k) return [];
  const [a, ...resto] = lista;
  return [...combinacoes(resto, k - 1).map((c) => [a, ...c]), ...combinacoes(resto, k)];
}

/** Trocas de folga possíveis de uma pessoa dentro da mesma semana: [dia da folga, dia que passa a ser folga]. */
function trocasDaPessoa(g: Grade, p: Pessoa, mes: string, so?: Set<string>): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  const linha = g.get(p.id);
  if (!linha) return out;
  for (const [data, d] of linha) {
    if (d.tipo !== "folga" || !data.startsWith(mes) || (so && !so.has(`${p.id}|${data}`))) continue;
    const seg = inicioDaSemana(data);
    for (let i = 0; i < 7; i++) {
      const alvo = somarDias(seg, i);
      if (alvo === data || !alvo.startsWith(mes)) continue;
      if (linha.get(alvo)?.tipo === "trabalho" && (!so || so.has(`${p.id}|${alvo}`))) out.push([data, alvo]);
    }
  }
  return out;
}

const aplicarTroca = (g: Grade, p: Pessoa, de: string, para: string) => {
  const folga = ler(g, p.id, de)!, trab = ler(g, p.id, para)!;
  gravar(g, { ...folga, data: para, tipo: "folga", entrada: null, saida: null });
  gravar(g, { ...trab, data: de, tipo: "trabalho" });
  return [folga, trab] as const;
};
/** Simula uma troca, mede a nota e desfaz (sem copiar a grade inteira). */
const notaComTroca = (pessoas: Pessoa[], g: Grade, regras: Regras, mes: string, p: Pessoa, de: string, para: string) => {
  const [folga, trab] = aplicarTroca(g, p, de, para);
  const n = nota(pessoas, g, regras, mes);
  gravar(g, folga);
  gravar(g, trab);
  return n;
};

/**
 * Preenche os dias em branco do mês com 5x2 (ou o que as regras pedirem). Não mexe no que já está marcado
 * (folgas, férias, atestados e horários especiais ficam como estão). Devolve só os dias novos.
 */
export function gerarEscala(pessoas: Pessoa[], existentes: DiaEscala[], regras: Regras, mes: string): DiaEscala[] {
  const g = montarGrade(existentes);
  const novos = new Set<string>();
  const dias = diasDoMes(mes);
  const folgasPorSemana = 7 - regras.diasTrabalhoSemana;
  const fds = new Map(pessoas.map((p) => [p.id, 0]));
  // cobertura prevista por grupo e dia, para escolher folgas onde sobra gente
  const cob = new Map<string, number>();
  const chaveCob = (grupo: Grupo, data: string) => `${grupo}|${data}`;
  for (const grupo of ["noc", "rua"] as const) {
    for (const data of dias) {
      const total = pessoas.filter((p) => p.grupo === grupo && (!ler(g, p.id, data) || ler(g, p.id, data)!.tipo === "trabalho")).length;
      cob.set(chaveCob(grupo, data), total);
    }
  }
  // Quem tem modelo semanal segue o modelo (e não entra nas trocas de folga do final).
  const comModelo = new Set<number>();
  for (const p of pessoas) {
    if (!p.padrao) continue;
    comModelo.add(p.id);
    for (const d of dias) {
      if (ler(g, p.id, d)) continue;
      const folga = !!folgaPeloModelo(p, d);
      gravar(g, { pessoaId: p.id, data: d, tipo: folga ? "folga" : "trabalho" });
      novos.add(`${p.id}|${d}`);
      if (folga) { cob.set(chaveCob(p.grupo, d), (cob.get(chaveCob(p.grupo, d)) ?? 0) - 1); if (tipoDoDia(d) !== "util") fds.set(p.id, (fds.get(p.id) ?? 0) + 1); }
    }
  }
  const semanas = [...new Set(dias.map(inicioDaSemana))];
  for (const seg of semanas) {
    const diasSemana = Array.from({ length: 7 }, (_, i) => somarDias(seg, i)).filter((d) => d.startsWith(mes));
    // quem tem menos fins de semana de folga escolhe primeiro
    const ordem = [...pessoas].sort((a, b) => (fds.get(a.id)! - fds.get(b.id)!) || a.id - b.id);
    for (const p of ordem) {
      if (comModelo.has(p.id)) continue;
      const livres = diasSemana.filter((d) => !ler(g, p.id, d));
      if (!livres.length) continue;
      const jaFolga = diasSemana.filter((d) => ehFolga(ler(g, p.id, d)?.tipo)).length;
      const alvo = Math.round((diasSemana.length * folgasPorSemana) / 7);
      const precisa = Math.max(0, Math.min(livres.length, alvo - jaFolga));
      let melhor: string[] = [];
      let custoMelhor = Infinity;
      for (const c of combinacoes(livres, precisa)) {
        let custo = 0;
        for (const d of c) {
          const min = minimoDoDia(regras, p.grupo, d);
          const sobra = (cob.get(chaveCob(p.grupo, d)) ?? 0) - min;
          custo += sobra <= 0 ? 1000 : -sobra * 10;
          if (tipoDoDia(d) !== "util") custo += (fds.get(p.id) ?? 0) * 3;
        }
        // folgas coladas descansam mais
        if (c.length === 2 && Math.abs(Date.parse(c[0]) - Date.parse(c[1])) === 86_400_000) custo -= 15;
        if (custo < custoMelhor) { custoMelhor = custo; melhor = c; }
      }
      for (const d of livres) {
        const folga = melhor.includes(d);
        gravar(g, { pessoaId: p.id, data: d, tipo: folga ? "folga" : "trabalho" });
        novos.add(`${p.id}|${d}`);
        if (folga) {
          cob.set(chaveCob(p.grupo, d), (cob.get(chaveCob(p.grupo, d)) ?? 0) - 1);
          if (tipoDoDia(d) !== "util") fds.set(p.id, (fds.get(p.id) ?? 0) + 1);
        }
      }
    }
  }
  // Melhora: troca folgas de lugar enquanto a nota cair (só nos dias que acabaram de ser gerados).
  for (let volta = 0; volta < 80; volta++) {
    let melhorGanho = 0;
    let escolha: { p: Pessoa; de: string; para: string } | null = null;
    const base = nota(pessoas, g, regras, mes);
    for (const p of pessoas) {
      if (comModelo.has(p.id)) continue;
      for (const [de, para] of trocasDaPessoa(g, p, mes, novos)) {
        const ganho = base - notaComTroca(pessoas, g, regras, mes, p, de, para);
        if (ganho > melhorGanho + 1e-9) { melhorGanho = ganho; escolha = { p, de, para }; }
      }
    }
    if (!escolha) break;
    aplicarTroca(g, escolha.p, escolha.de, escolha.para);
  }
  return [...novos].map((k) => { const [id, data] = k.split("|"); return ler(g, Number(id), data)!; });
}

// ---------- sugestões ----------
export interface Sugestao {
  id: string;
  titulo: string;
  porque: string[];
  /** Alterações a salvar se a pessoa aceitar. */
  mudancas: DiaEscala[];
}

const nomeCurto = (p: Pessoa) => p.nome.split(" ")[0];

/** Até `max` sugestões, cada uma já simulada sobre as anteriores: aceitar uma muda as seguintes, então a lista é refeita depois. */
export function sugerir(pessoas: Pessoa[], dias: DiaEscala[], regras: Regras, mes: string, max = 6): Sugestao[] {
  let g = montarGrade(dias);
  const out: Sugestao[] = [];
  for (let i = 0; i < max; i++) {
    const base = nota(pessoas, g, regras, mes);
    if (base <= 0) break;
    const antes = problemas(pessoas, g, regras, mes);
    type Cand = { ganho: number; refazer: () => Grade; titulo: string; mudancas: DiaEscala[] };
    let melhor: Cand | null = null;
    const considerar = (n: number, c: Omit<Cand, "ganho">) => {
      const ganho = base - n;
      if (ganho > ((melhor as Cand | null)?.ganho ?? 0) + 1e-9) melhor = { ganho, ...c };
    };
    for (const p of pessoas) {
      for (const [de, para] of trocasDaPessoa(g, p, mes)) {
        const n = notaComTroca(pessoas, g, regras, mes, p, de, para);
        if (base - n <= ((melhor as Cand | null)?.ganho ?? 0) + 1e-9) continue;
        const folga = ler(g, p.id, de)!, trab = ler(g, p.id, para)!;
        considerar(n, {
          titulo: `Passar a folga de ${nomeCurto(p)} de ${nomeDoDia(de)} para ${nomeDoDia(para)}`,
          mudancas: [{ ...folga, data: para, tipo: "folga", entrada: null, saida: null }, { ...trab, data: de, tipo: "trabalho" }],
          refazer: () => { const t = clonar(g); aplicarTroca(t, p, de, para); return t; },
        });
      }
    }
    // horário do NOC: quem trabalha no dia com buraco pode entrar mais cedo ou sair mais tarde
    for (const data of regras.conferirHorarios ? diasDoMes(mes) : []) {
      const buracos = buracosDoNoc(pessoas, g, regras, data);
      if (!buracos.length) continue;
      for (const p of escalados(pessoas, g, "noc", data)) {
        const d = ler(g, p.id, data)!;
        const [ini, fim] = faixaDe(p, d);
        for (const [a2, b2] of buracos) {
          for (const deslocamento of [b2 - fim, a2 - ini].filter((x) => x !== 0 && Math.abs(x) <= 6 * 60)) {
            const novo = { ...d, entrada: hhmm(ini + deslocamento), saida: hhmm(Math.min(fim + deslocamento, 24 * 60 - 1)) };
            gravar(g, novo);
            const n = nota(pessoas, g, regras, mes);
            gravar(g, d);
            considerar(n, {
              titulo: `Mudar o horário de ${nomeCurto(p)} em ${nomeDoDia(data)} para ${novo.entrada} às ${novo.saida}`,
              mudancas: [novo],
              refazer: () => { const t = clonar(g); gravar(t, novo); return t; },
            });
          }
        }
      }
    }
    if (!melhor) break;
    const escolhido = melhor as Cand;
    const proximo = escolhido.refazer();
    const depois = new Set(problemas(pessoas, proximo, regras, mes).map((x) => x.chave));
    const resolve = antes.filter((x) => !depois.has(x.chave)).map((x) => x.texto).slice(0, 3);
    out.push({
      id: `${i}|${escolhido.mudancas.map((m) => `${m.pessoaId}${m.data}${m.tipo}${m.entrada ?? ""}`).join(",")}`,
      titulo: escolhido.titulo,
      porque: resolve.length ? resolve : ["Reparte melhor os fins de semana entre o grupo."],
      mudancas: escolhido.mudancas,
    });
    g = proximo;
  }
  return out;
}

// ---------- comentários e resumo ----------
export interface Comentario { tom: "ok" | "info" | "alerta"; texto: string }

export interface ResumoPessoa { pessoa: Pessoa; trabalho: number; folgas: number; ferias: number; atestados: number; sabados: number; domingos: number; semFimDeSemanaLivre: boolean }

export function resumoDasPessoas(pessoas: Pessoa[], g: Grade, mes: string): ResumoPessoa[] {
  const fds = fimDeSemanaTrabalhado(pessoas, g, mes);
  const dias = diasDoMes(mes);
  return pessoas.map((p) => {
    const c = { trabalho: 0, folgas: 0, ferias: 0, atestados: 0 };
    for (const data of dias) {
      const t = ler(g, p.id, data)?.tipo;
      if (t === "trabalho") c.trabalho += 1; else if (t === "folga" || t === "banco") c.folgas += 1; else if (t === "ferias") c.ferias += 1; else if (t === "atestado") c.atestados += 1;
    }
    // algum sábado+domingo seguidos sem trabalhar?
    let completo = false;
    for (const data of dias) if (diaDaSemana(data) === 6 && dias.includes(somarDias(data, 1)) && ehFolga(ler(g, p.id, data)?.tipo) && ehFolga(ler(g, p.id, somarDias(data, 1))?.tipo)) completo = true;
    return { pessoa: p, ...c, sabados: fds.get(p.id)!.sab, domingos: fds.get(p.id)!.dom, semFimDeSemanaLivre: !completo };
  });
}

export function comentarios(pessoas: Pessoa[], g: Grade, regras: Regras, mes: string): Comentario[] {
  const out: Comentario[] = [];
  const planejados = diasDoMes(mes).filter((d) => diaPlanejado(pessoas, g, d));
  if (!planejados.length) return [{ tom: "info", texto: "Mês em branco. Use “Montar o mês” para gerar uma proposta 5x2 e depois ajuste do seu jeito." }];
  const prob = problemas(pessoas, g, regras, mes);
  if (!prob.length) out.push({ tom: "ok", texto: "A escala fecha: todos os dias têm a cobertura mínima e ninguém passa do limite de dias de trabalho." });
  const resumo = resumoDasPessoas(pessoas, g, mes);
  for (const grupo of ["noc", "rua"] as const) {
    const ps = resumo.filter((r) => r.pessoa.grupo === grupo);
    if (ps.length < 2) continue;
    const mais = [...ps].sort((a, b) => (b.domingos + b.sabados) - (a.domingos + a.sabados))[0];
    const menos = [...ps].sort((a, b) => (a.domingos + a.sabados) - (b.domingos + b.sabados))[0];
    const dif = (mais.domingos + mais.sabados) - (menos.domingos + menos.sabados);
    if (dif >= 3) out.push({ tom: "alerta", texto: `${grupo === "noc" ? "NOC" : "Rua"}: ${mais.pessoa.nome} trabalha ${mais.sabados} sábado(s) e ${mais.domingos} domingo(s); ${menos.pessoa.nome} só ${menos.sabados} e ${menos.domingos}. Vale equilibrar.` });
  }
  const semFds = resumo.filter((r) => r.semFimDeSemanaLivre && r.pessoa.grupo === "rua" && r.trabalho > 0);
  if (semFds.length) out.push({ tom: "info", texto: `Sem fim de semana inteiro de folga no mês: ${semFds.map((r) => r.pessoa.nome.split(" ")[0]).join(", ")}.` });
  // dias mais apertados
  for (const grupo of ["noc", "rua"] as const) {
    if (!pessoas.some((p) => p.grupo === grupo)) continue;
    const apertados = planejados.filter((d) => {
      const min = minimoDoDia(regras, grupo, d);
      return min > 0 && escalados(pessoas, g, grupo, d).length === min;
    });
    if (apertados.length && !prob.some((x) => x.grupo === grupo && x.tipo === "cobertura")) {
      out.push({ tom: "info", texto: `${grupo === "noc" ? "NOC" : "Rua"}: ${apertados.length} dia(s) no limite do mínimo. Uma falta nesses dias deixa o time descoberto.` });
    }
  }
  // equilíbrio entre os dias da semana
  for (const grupo of ["noc", "rua"] as const) {
    if (pessoas.filter((p) => p.grupo === grupo).length < 3) continue;
    const cob = coberturaDaGrade(pessoas, g, grupo, regras, mes).filter((c) => c.max > 0);
    if (cob.length < 7) continue;
    const baixo = [...cob].sort((a, b) => a.min - b.min)[0], alto = [...cob].sort((a, b) => b.max - a.max)[0];
    if (alto.max - baixo.min >= 2) out.push({ tom: "info", texto: `${grupo === "noc" ? "NOC" : "Rua"}: ${NOMES_DIA[baixo.dia]} chega a ter só ${baixo.min} trabalhando e ${NOMES_DIA[alto.dia]} até ${alto.max}. Dá para espalhar melhor as folgas pela semana.` });
  }
  return out;
}

/** Quem folga (ou está de férias/atestado) numa data. */
export function quemFolga(pessoas: Pessoa[], g: Grade, data: string) {
  return pessoas.filter((p) => ehFolga(ler(g, p.id, data)?.tipo)).map((p) => ({ pessoa: p, tipo: ler(g, p.id, data)!.tipo }));
}

// ---------- horas extras ----------
export interface Extra { id: number; pessoaId: number; data: string; minutos: number; destino: "pagar" | "banco"; motivo: string | null; lancadoPor?: string | null }
export interface SaldoBanco { pessoaId: number; creditoMin: number; diasUsados: number }

export const formatarMin = (min: number) => {
  const sinal = min < 0 ? "-" : "";
  const m = Math.abs(Math.round(min));
  return `${sinal}${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, "0") : ""}`;
};

export interface ResumoExtras { pessoaId: number; totalMin: number; pagarMin: number; bancoMin: number; saldoBancoMin: number }
/** Extras do mês por pessoa e saldo do banco de horas (créditos de sempre menos as folgas de banco já tiradas). */
export function resumoDasExtras(pessoas: Pessoa[], extras: Extra[], banco: SaldoBanco[], regras: Regras, mes: string): ResumoExtras[] {
  return pessoas.map((p) => {
    const doMes = extras.filter((e) => e.pessoaId === p.id && e.data.startsWith(mes));
    const pagarMin = doMes.filter((e) => e.destino === "pagar").reduce((s, e) => s + e.minutos, 0);
    const bancoMin = doMes.filter((e) => e.destino === "banco").reduce((s, e) => s + e.minutos, 0);
    const b = banco.find((x) => x.pessoaId === p.id);
    return { pessoaId: p.id, totalMin: pagarMin + bancoMin, pagarMin, bancoMin, saldoBancoMin: (b?.creditoMin ?? 0) - (b?.diasUsados ?? 0) * regras.jornadaMin };
  });
}

/** Observações sobre as horas extras do mês. */
export function comentariosDeExtras(pessoas: Pessoa[], extras: Extra[], banco: SaldoBanco[], regras: Regras, mes: string): Comentario[] {
  const out: Comentario[] = [];
  const nome = (id: number) => pessoas.find((p) => p.id === id)?.nome ?? "Alguém";
  const porDia = new Map<string, number>();
  for (const e of extras.filter((x) => x.data.startsWith(mes))) porDia.set(`${e.pessoaId}|${e.data}`, (porDia.get(`${e.pessoaId}|${e.data}`) ?? 0) + e.minutos);
  for (const [k, min] of porDia) {
    if (min > 120) { const [id, data] = k.split("|"); out.push({ tom: "alerta", texto: `${nome(Number(id))} tem ${formatarMin(min)} de extra em ${nomeDoDia(data)}. O limite costuma ser 2 horas por dia; confirme com a contabilidade.` }); }
  }
  for (const r of resumoDasExtras(pessoas, extras, banco, regras, mes)) {
    if (r.saldoBancoMin < 0) out.push({ tom: "alerta", texto: `${nome(r.pessoaId)} está com o banco de horas negativo (${formatarMin(r.saldoBancoMin)}): tirou mais folgas de banco do que horas lançadas.` });
    else if (r.saldoBancoMin >= regras.jornadaMin * 2) out.push({ tom: "info", texto: `${nome(r.pessoaId)} acumula ${formatarMin(r.saldoBancoMin)} no banco de horas. Dá para planejar uma folga de banco.` });
  }
  const mais = [...resumoDasExtras(pessoas, extras, banco, regras, mes)].sort((a, b) => b.totalMin - a.totalMin)[0];
  if (mais && mais.totalMin >= 600) out.push({ tom: "info", texto: `${nome(mais.pessoaId)} é quem mais fez extra no mês: ${formatarMin(mais.totalMin)}.` });
  return out;
}

// ---------- demanda (histórico da Agenda) ----------
export interface OsDia { data: string; total: number }
export interface DemandaDia { dia: number; dias: number; media: number; max: number; necessarios: number }

const mediana = (v: number[]) => { const o = [...v].sort((a, b) => a - b); const m = Math.floor(o.length / 2); return o.length ? (o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2) : 0; };

/**
 * Quantas ordens de serviço um técnico costuma atender por dia de trabalho: pega o total de cada técnico no período
 * (ignorando quem apareceu pouco, como cobertura de férias) e divide pelos dias de trabalho de uma escala 5x2.
 */
export function capacidadePorTecnico(totaisPorTecnico: number[], semanas: number, diasPorSemana = 5): number {
  const maior = Math.max(0, ...totaisPorTecnico);
  const ativos = totaisPorTecnico.filter((t) => t >= maior * 0.4 && t > 0);
  if (!ativos.length || semanas <= 0) return 0;
  return Math.round((mediana(ativos) / (semanas * diasPorSemana)) * 10) / 10;
}

/** Demanda por dia da semana (segunda a domingo): média e pico de OS e quantos técnicos isso pede, dada a capacidade de cada um. */
export function demandaPorDiaDaSemana(osPorDia: OsDia[], datas: string[], capacidade: number): DemandaDia[] {
  const total = new Map(osPorDia.map((o) => [o.data, o.total]));
  return DIA_DA_SEMANA_SEG_DOM.map((dia) => {
    const dias = datas.filter((d) => diaDaSemana(d) === dia).map((d) => total.get(d) ?? 0);
    const media = dias.length ? dias.reduce((a, b) => a + b, 0) / dias.length : 0;
    return { dia, dias: dias.length, media: Math.round(media * 10) / 10, max: Math.max(0, ...dias), necessarios: media > 0 && capacidade > 0 ? Math.ceil(media / capacidade - 1e-9) : 0 };
  });
}

export interface FuroDia { dia: number; necessarios: number; escalados: number; furo: number }
/** Compara quantos técnicos o dia da semana pede com o menor número escalado nele (furo = o que falta). */
export function furosPorDiaDaSemana(demanda: DemandaDia[], cobertura: CoberturaDia[]): FuroDia[] {
  return demanda.map((d) => {
    const c = cobertura.find((x) => x.dia === d.dia);
    const escalados = c && c.max > 0 ? c.min : 0;
    return { dia: d.dia, necessarios: d.necessarios, escalados, furo: Math.max(0, d.necessarios - escalados) };
  });
}
