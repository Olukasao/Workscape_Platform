import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { passosTourMapa, TOUR_MAPA } from "../src/tour/passosMapa";
import { TOURS_PULAVEIS } from "../src/tour/tour";

const fonte = (arquivo: string) => readFileSync(new URL(`../src/${arquivo}`, import.meta.url), "utf8");

describe("apresentação do Mapa da Rede", () => {
  it("passos com ids únicos, texto, na rota /rede e com alvos que existem na aba", () => {
    const codigo = fonte("modules/rede/MapaRede.tsx");
    const ids = passosTourMapa.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of passosTourMapa) {
      expect(p.titulo.length).toBeGreaterThan(5);
      expect(p.texto.length).toBeGreaterThan(30);
      expect(p.rota).toBe("/rede");
      if (p.alvo) expect(codigo, `${p.id}: data-tour="${p.alvo}" não existe`).toContain(`data-tour="${p.alvo}"`);
    }
  });
  it("abre e fecha no meio da tela, pode ser pulada e é chamada pelo App", () => {
    expect(passosTourMapa[0].alvo).toBeUndefined();
    expect(passosTourMapa.at(-1)?.alvo).toBeUndefined();
    expect(TOURS_PULAVEIS.has(TOUR_MAPA)).toBe(true);
    expect(fonte("app/App.tsx")).toContain("<BoasVindasMapa");
  });
});
