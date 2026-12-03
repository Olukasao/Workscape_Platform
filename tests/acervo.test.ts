import { describe, expect, it, vi } from "vitest";
import { iniciais, matizDe, partesDaLegenda, tamanhoLegivel, tempoRelativo } from "../src/modules/acervo/formatos";

describe("Acervo: funções de exibição", () => {
  it("separa a legenda em texto e #hashtags (com acento)", () => {
    expect(partesDaLegenda("Arte de #Natal e #promoção_2026!")).toEqual([
      { t: "Arte de " }, { t: "#Natal", tag: "#natal" }, { t: " e " }, { t: "#promoção_2026", tag: "#promoção_2026" }, { t: "!" },
    ]);
    expect(partesDaLegenda("sem tags")).toEqual([{ t: "sem tags" }]);
    expect(partesDaLegenda("")).toEqual([]);
  });

  it("iniciais usa as duas primeiras palavras", () => {
    expect(iniciais("Lucas Silva Santos")).toBe("LS");
    expect(iniciais("maria")).toBe("M");
    expect(iniciais("  ")).toBe("?");
  });

  it("a cor do avatar é sempre a mesma para a mesma pessoa e fica entre azul e magenta", () => {
    expect(matizDe("Lucas Silva")).toBe(matizDe("Lucas Silva"));
    for (const n of ["Ana", "Bruno", "Carlos Lacerda", "Diego"]) {
      const h = matizDe(n);
      expect(h).toBeGreaterThanOrEqual(200);
      expect(h).toBeLessThan(320);
    }
  });

  it("tamanho legível", () => {
    expect(tamanhoLegivel(500)).toBe("1 KB");
    expect(tamanhoLegivel(2.5 * 1024 * 1024)).toBe("2.5 MB");
    expect(tamanhoLegivel(1.5 * 1024 ** 3)).toBe("1.5 GB");
  });

  it("tempo relativo em português", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-03T12:00:00Z"));
    expect(tempoRelativo("2026-12-03T11:59:40Z")).toBe("agora há pouco");
    expect(tempoRelativo("2026-12-03T11:30:00Z")).toBe("há 30 minutos");
    expect(tempoRelativo("2026-12-03T09:00:00Z")).toBe("há 3 horas");
    expect(tempoRelativo("2026-12-02T12:00:00Z")).toBe("ontem");
    vi.useRealTimers();
  });
});

import { aplicarRefino, REFINO_PADRAO, refinoAtivo } from "../src/modules/acervo/formatos";
describe("refino do Acervo", () => {
  const dia = 86_400_000;
  const agora = Date.parse("2026-12-03T12:00:00Z");
  const mk = (id: number, nome: string, idadeDias: number, extra = {}) => ({ id, nomeOriginal: nome, criadoEm: new Date(agora - idadeDias * dia).toISOString(), autor: { id: 1 }, fixado: false, curtiu: false, curtidas: 0, ...extra });
  const base = [mk(1, "a.mp4", 40), mk(2, "b.PNG", 5, { autor: { id: 2 }, curtidas: 3 }), mk(3, "c.mov", 0.2, { fixado: true, curtiu: true, curtidas: 1 })];
  it("sem filtro mantém tudo, fixadas primeiro", () => {
    expect(aplicarRefino(base, REFINO_PADRAO, agora).map((p) => p.id)).toEqual([3, 2, 1]);
    expect(refinoAtivo(REFINO_PADRAO)).toBe(false);
  });
  it("filtra por formato sem diferenciar maiúsculas", () => {
    expect(aplicarRefino(base, { ...REFINO_PADRAO, formato: "png" }, agora).map((p) => p.id)).toEqual([2]);
  });
  it("filtra por período, autor, fixadas e curtidas", () => {
    expect(aplicarRefino(base, { ...REFINO_PADRAO, periodo: "hoje" }, agora).map((p) => p.id)).toEqual([3]);
    expect(aplicarRefino(base, { ...REFINO_PADRAO, periodo: "30d" }, agora).map((p) => p.id)).toEqual([3, 2]);
    expect(aplicarRefino(base, { ...REFINO_PADRAO, autor: 2 }, agora).map((p) => p.id)).toEqual([2]);
    expect(aplicarRefino(base, { ...REFINO_PADRAO, fixadas: true }, agora).map((p) => p.id)).toEqual([3]);
    expect(aplicarRefino(base, { ...REFINO_PADRAO, curtidas: true }, agora).map((p) => p.id)).toEqual([3]);
  });
  it("ordena por mais antigas e mais curtidas", () => {
    expect(aplicarRefino(base, { ...REFINO_PADRAO, ordem: "antigas" }, agora).map((p) => p.id)).toEqual([1, 2, 3]);
    expect(aplicarRefino(base, { ...REFINO_PADRAO, ordem: "curtidas" }, agora).map((p) => p.id)).toEqual([2, 3, 1]);
  });
});
