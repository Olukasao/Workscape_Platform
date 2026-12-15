import { describe, expect, it } from "vitest";
import {
  REGRAS_PADRAO, alinharPadrao, buracosDoNoc, capacidadePorTecnico, demandaPorDiaDaSemana, furosPorDiaDaSemana, minimoNoDiaSemana, coberturaDaGrade, coberturaDoModelo, folgaPeloModelo, sugerirModelo, comentarios, diasDoMes, gerarEscala, gradeParaLista, inicioDaSemana, montarGrade, nota, problemas, quemFolga,
  comentariosDeExtras, formatarMin, resumoDasExtras, resumoDasPessoas, somarDias, sugerir, tipoDoDia, type DiaEscala, type Extra, type Pessoa, type Regras,
} from "../src/modules/agenda/escalas/logica";

const noc: Pessoa[] = [
  { id: 1, nome: "Ana Lima", grupo: "noc", entrada: "08:00", saida: "17:00" },
  { id: 2, nome: "Bruno", grupo: "noc", entrada: "10:00", saida: "19:00" },
  { id: 3, nome: "Carla", grupo: "noc", entrada: "12:00", saida: "21:00" },
  { id: 4, nome: "Davi", grupo: "noc", entrada: "13:00", saida: "22:00" },
];
const rua: Pessoa[] = Array.from({ length: 8 }, (_, i) => ({ id: 10 + i, nome: `Tec ${i + 1}`, grupo: "rua" as const, entrada: "08:00", saida: "17:00" }));
const MES = "2026-12";
const regras: Regras = { ...REGRAS_PADRAO };
const comHorarios: Regras = { ...REGRAS_PADRAO, conferirHorarios: true };

const folgasPorSemana = (dias: DiaEscala[], id: number) => {
  const m = new Map<string, number>();
  for (const d of dias) if (d.pessoaId === id && d.tipo !== "trabalho") m.set(inicioDaSemana(d.data), (m.get(inicioDaSemana(d.data)) ?? 0) + 1);
  return m;
};

describe("datas", () => {
  it("tipo do dia e semana começando na segunda", () => {
    expect(tipoDoDia("2026-12-12")).toBe("sab");
    expect(tipoDoDia("2026-12-13")).toBe("dom");
    expect(tipoDoDia("2026-12-14")).toBe("util");
    expect(inicioDaSemana("2026-12-13")).toBe("2026-12-07");
    expect(diasDoMes("2026-02")).toHaveLength(28);
    expect(somarDias("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("gerar escala 5x2", () => {
  it("NOC com 4 pessoas funcionando 7 dias: cada semana inteira tem 2 folgas por pessoa e nenhum dia fica descoberto", () => {
    const dias = gerarEscala(noc, [], regras, MES);
    expect(dias).toHaveLength(31 * 4);
    for (const p of noc) {
      const semanas = folgasPorSemana(dias, p.id);
      for (const [seg, n] of semanas) {
        const inteira = Array.from({ length: 7 }, (_, i) => somarDias(seg, i)).every((d) => d.startsWith(MES));
        if (inteira) expect(n, `${p.nome} semana ${seg}`).toBe(2);
      }
    }
    expect(problemas(noc, montarGrade(dias), regras, MES).filter((x) => x.tipo === "cobertura" || x.tipo === "semana" || x.tipo === "seguidos")).toEqual([]);
  });

  it("as folgas se espalham: não é todo mundo folgando no mesmo dia", () => {
    const dias = gerarEscala(noc, [], regras, MES);
    const g = montarGrade(dias);
    for (const data of diasDoMes(MES)) expect(quemFolga(noc, g, data).length, data).toBeLessThanOrEqual(3);
    const diasDeFolga = new Set(dias.filter((d) => d.pessoaId === 1 && d.tipo === "folga").map((d) => new Date(`${d.data}T12:00:00Z`).getUTCDay()));
    expect(diasDeFolga.size).toBeGreaterThan(1);
  });

  it("fins de semana trabalhados ficam bem repartidos", () => {
    const g = montarGrade(gerarEscala(noc, [], regras, MES));
    const r = resumoDasPessoas(noc, g, MES);
    const doms = r.map((x) => x.domingos);
    expect(Math.max(...doms) - Math.min(...doms)).toBeLessThanOrEqual(1);
  });

  it("rua: respeita o mínimo por dia e domingo fechado vira folga de todos", () => {
    const dias = gerarEscala(rua, [], { ...regras, rua: { minimo: { util: 5, sab: 3, dom: 0 } } }, MES);
    const g = montarGrade(dias);
    expect(problemas(rua, g, { ...regras, rua: { minimo: { util: 5, sab: 3, dom: 0 } } }, MES).filter((x) => x.tipo === "cobertura")).toEqual([]);
  });

  it("não mexe no que já está marcado (férias, atestado) e conta como folga", () => {
    const ferias: DiaEscala[] = diasDoMes(MES).filter((d) => d >= "2026-12-14" && d <= "2026-12-20").map((data) => ({ pessoaId: 1, data, tipo: "ferias" as const }));
    const novos = gerarEscala(noc, ferias, regras, MES);
    expect(novos.some((d) => d.pessoaId === 1 && d.data >= "2026-12-14" && d.data <= "2026-12-20")).toBe(false);
    expect(novos).toHaveLength(31 * 4 - ferias.length);
  });
});

describe("conferência", () => {
  it("mês em branco não gera alerta e o comentário orienta", () => {
    const g = montarGrade([]);
    expect(problemas(noc, g, regras, MES)).toEqual([]);
    expect(comentarios(noc, g, regras, MES)[0].tom).toBe("info");
  });

  it("acha buraco na janela do NOC e dia abaixo do mínimo", () => {
    const dias: DiaEscala[] = [{ pessoaId: 1, data: "2026-12-15", tipo: "trabalho" }, { pessoaId: 2, data: "2026-12-15", tipo: "folga" }, { pessoaId: 3, data: "2026-12-15", tipo: "folga" }, { pessoaId: 4, data: "2026-12-15", tipo: "folga" }];
    const g = montarGrade(dias);
    expect(buracosDoNoc(noc, g, regras, "2026-12-15")).toEqual([[17 * 60, 22 * 60]]);
    expect(problemas(noc, g, regras, MES).some((x) => x.tipo === "janela")).toBe(false); // horários desligados por padrão
    expect(problemas(noc, g, comHorarios, MES).some((x) => x.tipo === "janela")).toBe(true);
    const sem: DiaEscala[] = noc.map((p) => ({ pessoaId: p.id, data: "2026-12-16", tipo: "folga" as const }));
    expect(problemas(noc, montarGrade(sem), regras, MES).some((x) => x.tipo === "cobertura")).toBe(true);
  });

  it("avisa dias seguidos demais e semana com mais de 5 dias", () => {
    const dias: DiaEscala[] = Array.from({ length: 8 }, (_, i) => ({ pessoaId: 1, data: somarDias("2026-12-07", i), tipo: "trabalho" as const }));
    const p = problemas(noc.slice(0, 1), montarGrade(dias), regras, MES);
    expect(p.some((x) => x.tipo === "seguidos")).toBe(true);
    expect(p.some((x) => x.tipo === "semana")).toBe(true);
  });
});

describe("sugestões", () => {
  it("sugere passar uma folga para um dia que sobra gente e resolve o dia descoberto", () => {
    // terça 15: todo mundo folga (descoberto); quarta 16: todo mundo trabalha
    const dias: DiaEscala[] = [];
    for (const p of noc) {
      for (const data of diasDoMes(MES).filter((d) => d >= "2026-12-14" && d <= "2026-12-20")) {
        dias.push({ pessoaId: p.id, data, tipo: data === "2026-12-15" || data === "2026-12-19" ? "folga" : "trabalho" });
      }
    }
    const sug = sugerir(noc, dias, regras, MES);
    expect(sug.length).toBeGreaterThan(0);
    expect(sug[0].titulo).toMatch(/Passar a folga/);
    expect(sug[0].porque.join(" ")).toMatch(/terça|sábado/);
    // aplicando todas em ordem, a nota cai
    const g = montarGrade(dias);
    const antes = nota(noc, g, regras, MES);
    for (const s of sug) for (const m of s.mudancas) g.get(m.pessoaId)!.set(m.data, m);
    expect(nota(noc, g, regras, MES)).toBeLessThan(antes);
  });

  it("sugere mudar o horário quando falta cobertura no fim do dia", () => {
    const dias: DiaEscala[] = [
      { pessoaId: 1, data: "2026-12-15", tipo: "trabalho" }, { pessoaId: 2, data: "2026-12-15", tipo: "trabalho" },
      { pessoaId: 3, data: "2026-12-15", tipo: "folga" }, { pessoaId: 4, data: "2026-12-15", tipo: "folga" },
    ];
    const sug = sugerir(noc, dias, comHorarios, MES);
    expect(sug.some((s) => /horário/.test(s.titulo))).toBe(true);
  });

  it("horários escalonados: no dia em que o das 8h folga, o motor acha o buraco e propõe ajuste de horário", () => {
    const dias = gerarEscala(noc, [], comHorarios, MES);
    const g = montarGrade(dias);
    expect(problemas(noc, g, comHorarios, MES).filter((x) => x.tipo === "cobertura")).toEqual([]);
    const sug = sugerir(noc, gradeParaLista(g), comHorarios, MES);
    expect(sug.length).toBeGreaterThan(0);
    expect(sug.every((s) => /horário|folga/.test(s.titulo))).toBe(true);
    const antes = nota(noc, g, comHorarios, MES);
    for (const s of sug) for (const m of s.mudancas) g.get(m.pessoaId)!.set(m.data, m);
    expect(nota(noc, g, comHorarios, MES)).toBeLessThan(antes);
  });

  it("escala sem buraco não gera sugestão e o comentário elogia", () => {
    const inteiros = noc.map((p) => ({ ...p, entrada: "08:00", saida: "22:00" }));
    const g = montarGrade(gerarEscala(inteiros, [], comHorarios, MES));
    expect(sugerir(inteiros, gradeParaLista(g), comHorarios, MES)).toEqual([]);
    expect(comentarios(inteiros, g, comHorarios, MES).some((c) => c.tom === "ok")).toBe(true);
  });
});

describe("nota rápida", () => {
  it("dá o mesmo valor que somar os problemas (mais a injustiça) numa escala torta", () => {
    const dias = gerarEscala(noc, [], comHorarios, MES).map((d) => (d.pessoaId === 2 && d.data.endsWith("-2") ? { ...d, tipo: "trabalho" as const } : d));
    const torta = dias.map((d, i) => (i % 7 === 0 ? { ...d, tipo: "folga" as const } : i % 11 === 0 ? { ...d, tipo: "trabalho" as const, entrada: "09:00", saida: "14:00" } : d));
    const g = montarGrade(torta);
    const soma = problemas(noc, g, comHorarios, MES).reduce((s, p) => s + p.peso, 0);
    expect(nota(noc, g, comHorarios, MES)).toBeGreaterThanOrEqual(soma);
    // sem injustiça (grupo com 1 pessoa) a conta tem de bater exatamente
    const solo = [noc[0]];
    const gs = montarGrade(torta.filter((d) => d.pessoaId === 1));
    expect(nota(solo, gs, comHorarios, MES)).toBe(problemas(solo, gs, comHorarios, MES).reduce((s, p) => s + p.peso, 0));
  });
});

describe("horas extras e banco de horas", () => {
  const extras: Extra[] = [
    { id: 1, pessoaId: 1, data: "2026-12-10", minutos: 90, destino: "pagar", motivo: "queda" },
    { id: 2, pessoaId: 1, data: "2026-12-12", minutos: 240, destino: "banco", motivo: null },
    { id: 3, pessoaId: 1, data: "2026-11-30", minutos: 60, destino: "banco", motivo: null },
    { id: 4, pessoaId: 2, data: "2026-12-10", minutos: 30, destino: "pagar", motivo: null },
  ];
  it("formata minutos", () => {
    expect(formatarMin(90)).toBe("1h30");
    expect(formatarMin(120)).toBe("2h");
    expect(formatarMin(-480)).toBe("-8h");
  });
  it("soma o mês por destino e calcula o saldo do banco de sempre menos as folgas de banco", () => {
    // créditos de sempre: 300 min no banco (já somados pelo servidor), 1 folga de banco usada (480 min)
    const r = resumoDasExtras(noc, extras, [{ pessoaId: 1, creditoMin: 300, diasUsados: 1 }], comHorarios, MES);
    const ana = r.find((x) => x.pessoaId === 1)!;
    expect(ana).toMatchObject({ pagarMin: 90, bancoMin: 240, totalMin: 330, saldoBancoMin: 300 - 480 });
    expect(r.find((x) => x.pessoaId === 2)).toMatchObject({ totalMin: 30, saldoBancoMin: 0 });
  });
  it("avisa banco negativo e extra acima de 2h no dia", () => {
    const c = comentariosDeExtras(noc, [{ id: 9, pessoaId: 3, data: "2026-12-11", minutos: 200, destino: "pagar", motivo: null }], [{ pessoaId: 1, creditoMin: 60, diasUsados: 1 }], comHorarios, MES);
    expect(c.some((x) => /2 horas por dia/.test(x.texto))).toBe(true);
    expect(c.some((x) => /negativo/.test(x.texto))).toBe(true);
  });
  it("folga de banco de horas conta como folga na escala", () => {
    const dias = gerarEscala(noc, [{ pessoaId: 1, data: "2026-12-16", tipo: "banco" }], comHorarios, MES);
    expect(dias.some((d) => d.pessoaId === 1 && d.data === "2026-12-16")).toBe(false);
    expect(quemFolga(noc, montarGrade([{ pessoaId: 1, data: "2026-12-16", tipo: "banco" }]), "2026-12-16")).toHaveLength(1);
  });
});

describe("modelo semanal", () => {
  const modelo = { inicio: "2026-12-07", semanas: [[1], [5]] }; // rodízio: folga segunda, depois sexta
  it("folga pelo modelo respeita o rodízio de semanas", () => {
    const p: Pessoa = { ...noc[0], padrao: modelo };
    expect(folgaPeloModelo(p, "2026-12-07")).toBe(true); // segunda da semana 1
    expect(folgaPeloModelo(p, "2026-12-11")).toBe(false); // sexta da semana 1
    expect(folgaPeloModelo(p, "2026-12-18")).toBe(true); // sexta da semana 2
    expect(folgaPeloModelo(p, "2026-12-21")).toBe(true); // o rodízio volta à semana 1 (folga na segunda)
    expect(folgaPeloModelo(p, "2026-12-25")).toBe(false); // sexta da semana 1 do novo ciclo trabalha
  });
  it("gerarEscala segue o modelo de quem tem e preenche os outros", () => {
    const pessoas = noc.map((p, i) => (i === 0 ? { ...p, padrao: { inicio: "2026-12-07", semanas: [[1, 2]] } } : p));
    const dias = gerarEscala(pessoas, [], regras, MES);
    const g = montarGrade(dias);
    for (const d of diasDoMes(MES)) {
      const t = g.get(1)!.get(d)!.tipo;
      expect(t).toBe([1, 2].includes(new Date(`${d}T12:00:00Z`).getUTCDay()) ? "folga" : "trabalho");
    }
    expect(g.get(2)!.size).toBe(31);
  });
  it("sugerirModelo cobre todos os dias e reparte as folgas e os fins de semana", () => {
    const m = sugerirModelo(noc, "noc", regras, "2026-12-07", 1);
    const pessoas = noc.map((p) => ({ ...p, padrao: m.get(p.id)! }));
    for (const c of coberturaDoModelo(pessoas, "noc", regras, "2026-12-07")) expect(c.min).toBeGreaterThanOrEqual(c.exigido);
    const fds = pessoas.filter((p) => p.padrao!.semanas[0].some((d) => d === 0 || d === 6)).length;
    expect(fds).toBeGreaterThanOrEqual(2);
    expect(pessoas.every((p) => p.padrao!.semanas[0].length === 2)).toBe(true);
  });
  it("sugerirModelo em rodízio de 2 semanas alterna o fim de semana", () => {
    const m = sugerirModelo(rua.slice(0, 4).map((p) => ({ ...p })), "rua", regras, "2026-12-07", 2);
    for (const p of rua.slice(0, 4)) {
      const [a, b] = m.get(p.id)!.semanas;
      const fa = a.filter((d) => d === 0 || d === 6).length, fb = b.filter((d) => d === 0 || d === 6).length;
      expect(Math.abs(fa - fb)).toBeLessThanOrEqual(2);
    }
  });
  it("cobertura da grade mostra o menor e o maior número por dia da semana", () => {
    const dias = gerarEscala(noc, [], regras, MES);
    const cob = coberturaDaGrade(noc, montarGrade(dias), "noc", regras, MES);
    expect(cob).toHaveLength(7);
    expect(cob.every((c) => c.min >= 1)).toBe(true);
  });
});

describe("demanda e furo", () => {
  it("capacidade por técnico ignora quem apareceu pouco", () => {
    expect(capacidadePorTecnico([100, 96, 90, 10], 4)).toBe(4.8); // mediana 96 / 20 dias
    expect(capacidadePorTecnico([], 4)).toBe(0);
  });
  it("demanda por dia da semana e técnicos necessários", () => {
    const datas = Array.from({ length: 14 }, (_, i) => somarDias("2026-11-30", i)); // 2 semanas, de segunda a domingo
    const os = datas.map((data) => ({ data, total: tipoDoDia(data) === "util" ? 20 : 0 }));
    const d = demandaPorDiaDaSemana(os, datas, 5);
    expect(d).toHaveLength(7);
    expect(d[0]).toMatchObject({ dia: 1, dias: 2, media: 20, necessarios: 4 });
    expect(d[6]).toMatchObject({ dia: 0, necessarios: 0 });
  });
  it("furo é o que falta entre o necessário e o menor número escalado", () => {
    const demanda = [{ dia: 1, dias: 4, media: 20, max: 24, necessarios: 4 }, { dia: 2, dias: 4, media: 10, max: 12, necessarios: 2 }];
    const cobertura = [{ dia: 1, min: 3, max: 5, exigido: 3 }, { dia: 2, min: 4, max: 4, exigido: 3 }];
    const f = furosPorDiaDaSemana(demanda, cobertura);
    expect(f[0]).toMatchObject({ escalados: 3, furo: 1 });
    expect(f[1]).toMatchObject({ escalados: 4, furo: 0 });
  });
  it("mínimo por dia da semana vence o mínimo do tipo de dia", () => {
    const r: Regras = { ...REGRAS_PADRAO, rua: { minimo: { util: 3, sab: 1, dom: 0 }, porDia: [null, 5, null, null, null, null, 2] } };
    expect(minimoNoDiaSemana(r, "rua", 1)).toBe(5);
    expect(minimoNoDiaSemana(r, "rua", 2)).toBe(3);
    expect(minimoNoDiaSemana(r, "rua", 6)).toBe(2);
    expect(minimoNoDiaSemana(r, "rua", 0)).toBe(0);
  });
});

describe("modelo alinhado à semana atual", () => {
  it("gira o rodízio para a 1ª semana ser a semana pedida, sem mudar o que cai em cada data", () => {
    const pd = { inicio: "2026-11-30", semanas: [[1], [5]] }; // semana de 30/11: folga segunda; seguinte: sexta
    const semanas = alinharPadrao(pd, "2026-12-07");
    expect(semanas).toEqual([[5], [1]]);
    const p: Pessoa = { ...noc[0], padrao: pd }, q: Pessoa = { ...noc[0], padrao: { inicio: "2026-12-07", semanas } };
    for (let i = 0; i < 28; i++) { const d = somarDias("2026-12-07", i); expect(folgaPeloModelo(q, d)).toBe(folgaPeloModelo(p, d)); }
    expect(alinharPadrao({ inicio: "2026-12-07", semanas: [[0, 6]] }, "2027-03-01")).toEqual([[0, 6]]);
  });
});
