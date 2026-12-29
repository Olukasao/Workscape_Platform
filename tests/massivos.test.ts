import { describe, expect, it } from "vitest";
import { acompanharFechado, massivosAbertos } from "../src/services/massivos";
import { normalizeGroups } from "../src/services/dashboardModel";

describe("massivos abertos", () => {
  it("soma só as filas de backbone, por região, inclusive região nova", () => {
    const g = normalizeGroups({ "BACKBONE GPON ACESSANET | SRP": 1, "Backbone GPON AcessaNet | DAS": 2, "BACKBONE GPON ACESSANET | CAI": 1, "BACKBONE GPON ACESSANET | PV": 0, OFFLINE: 23 });
    expect(massivosAbertos(g)).toEqual({ total: 4, regioes: [{ nome: "DAS", total: 2 }, { nome: "CAI", total: 1 }, { nome: "SRP", total: 1 }] });
    expect(massivosAbertos({ OFFLINE: 3 })).toEqual({ total: 0, regioes: [] });
    expect(massivosAbertos(null)).toBeNull();
  });
  it("fechado só volta quando abre massivo novo, mesmo depois de cair", () => {
    expect(acompanharFechado(null, 2)).toBeNull();
    expect(acompanharFechado(2, 2)).toBe(2);
    expect(acompanharFechado(2, 1)).toBe(1);
    expect(acompanharFechado(1, 2)).toBeNull();
    expect(acompanharFechado(0, 0)).toBe(0);
  });
});
