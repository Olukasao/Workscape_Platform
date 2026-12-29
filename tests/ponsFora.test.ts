import { describe, expect, it } from "vitest";
import { cartaoDaOlt, compararPons, primeiroAviso, type PonFora } from "../src/services/ponsFora";

const p = (pon: string, clientes: number | null, desde = "2026-12-29T11:59:00.000Z"): PonFora => ({ pop: "FMO", olt: "GPON-OLT-MRT-001", slot: "3", pon, desde, clientes });

describe("PONs fora do ar", () => {
  it("só o que mudou é novidade; cair de novo conta", () => {
    expect(compararPons([], [p("14", 20)]).novas).toHaveLength(1);
    expect(compararPons([p("14", 20)], [p("14", 20)])).toEqual({ novas: [], voltaram: [] });
    expect(compararPons([p("14", 20, "2026-12-28T20:10:00.000Z")], [p("14", 20)])).toMatchObject({ novas: [{ pon: "14" }], voltaram: [] });
    expect(compararPons([p("14", 20), p("13", 2)], [p("13", 2)]).voltaram.map((x) => x.pon)).toEqual(["14"]);
  });
  it("junta as PONs da OLT num cartão com o total de clientes", () => {
    const c = cartaoDaOlt([p("14", 20), p("13", 2)], Date.parse("2026-12-29T13:00:00Z"));
    expect(c.titulo).toBe("2 PONs fora do ar no FMO (22 clientes)");
    expect(c.texto).toMatch(/^GPON-OLT-MRT-001 · 3\/14: 20 clientes, caiu .*3\/13: 2 clientes/);
    expect(cartaoDaOlt([p("5", null)]).titulo).toBe("PON fora do ar no FMO");
  });
  it("a mesma queda avisa uma vez, venha de onde vier; depois de voltar, avisa de novo", () => {
    expect([primeiroAviso("fora", "a|3/14", 0), primeiroAviso("fora", "a|3/14", 1000), primeiroAviso("voltou", "a|3/14", 2000), primeiroAviso("fora", "a|3/14", 3000)]).toEqual([true, false, true, true]);
    expect(primeiroAviso("fora", "a|3/14", 3000 + 16 * 60_000)).toBe(true);
  });
});
