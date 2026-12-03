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
