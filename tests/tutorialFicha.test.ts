import { describe, expect, it } from "vitest";
import { TOURS_PULAVEIS } from "../src/tour/tour";
import { passosTourFicha, TOUR_FICHA } from "../src/tour/passosFicha";

describe("roteiro do tutorial da ficha", () => {
  it("tem ids únicos, textos curtos e pode ser pulado", () => {
    const passos = passosTourFicha(true);
    expect(new Set(passos.map((p) => p.id)).size).toBe(passos.length);
    for (const p of passos) { expect(p.titulo.length).toBeGreaterThan(3); expect(p.texto.length).toBeLessThan(230); }
    expect(TOURS_PULAVEIS.has(TOUR_FICHA)).toBe(true);
  });
  it("durante uma ligação sai só o passo da busca", () => {
    expect(passosTourFicha(true).length - passosTourFicha(false).length).toBe(1);
    expect(passosTourFicha(false).some((p) => p.alvo === "ficha-busca")).toBe(false);
  });
});
