import { describe, expect, it } from "vitest";
import { clientesPerto, coresDosTecnicos, ctoMaisProxima, ctosMaisProximas, distanciaM, montarGrade, partesPon, passaNoFiltro, SEM_FILTRO, visitasDoDia } from "../src/modules/rede/mapaLogica";
import type { CtoTupla, PontoMapa } from "../src/services/redeOlt";

const ctos: CtoTupla[] = [
  [-23.3600, -46.7400, 8, 0, "A", 0],
  [-23.3610, -46.7400, 16, 2, "B", 0],
  [-23.3601, -46.7401, 8, 0, "projetada", 1],
  [-23.5000, -46.9000, 8, 0, "longe", 0],
];

describe("mapa: distância e CTO mais próxima", () => {
  it("calcula metros", () => {
    expect(Math.round(distanciaM([-23.36, -46.74], [-23.361, -46.74]))).toBe(111);
  });
  it("ordena por distância e ignora projetadas", () => {
    const r = ctosMaisProximas(ctos, [-23.3602, -46.7400], 3);
    expect(r.map((x) => x.cto[4])).toEqual(["A", "B"]);
    expect(ctosMaisProximas(ctos, [-23.3602, -46.74], 3, true).map((x) => x.cto[4])).toContain("projetada");
  });
  it("grade acha a mais próxima e respeita o limite", () => {
    const g = montarGrade(ctos);
    expect(ctoMaisProxima(ctos, g, [-23.3602, -46.74])?.cto[4]).toBe("A");
    expect(ctoMaisProxima(ctos, g, [-23.4, -46.8])).toBeNull();
  });
  it("conta clientes ao redor", () => {
    const p: PontoMapa[] = [[-23.3600, -46.7400, 0, "1", "", null], [-23.3601, -46.7400, 0, "2", "", null], [-23.37, -46.74, 0, "3", "", null]];
    expect(clientesPerto(p, [-23.36, -46.74], 120)).toBe(2);
  });
});

describe("mapa: filtros", () => {
  const pons = ["GPON-1|1/15", "GPON-1|1/16", "GPON-2|1/15"], bairros = ["Centro", "Laranjeiras"];
  const p = (pon: number, b: number): PontoMapa => [0, 0, 0, "1", "", null, pon, b];
  it("separa OLT e PON", () => {
    expect(partesPon("GPON-1|1/15")).toEqual({ olt: "GPON-1", pon: "1/15" });
    expect(passaNoFiltro(p(0, 0), { ...SEM_FILTRO, olt: "GPON-1" }, pons, bairros)).toBe(true);
    expect(passaNoFiltro(p(2, 0), { ...SEM_FILTRO, olt: "GPON-1" }, pons, bairros)).toBe(false);
    expect(passaNoFiltro(p(1, 0), { ...SEM_FILTRO, olt: "GPON-1", pon: "1/15" }, pons, bairros)).toBe(false);
  });
  it("filtra por bairro e sem filtro passa tudo", () => {
    expect(passaNoFiltro(p(0, 1), { ...SEM_FILTRO, bairro: "Laranjeiras" }, pons, bairros)).toBe(true);
    expect(passaNoFiltro(p(0, -1), { ...SEM_FILTRO, bairro: "Laranjeiras" }, pons, bairros)).toBe(false);
    expect(passaNoFiltro([0, 0, 0, "1", "", null], SEM_FILTRO, pons, bairros)).toBe(true);
  });
});

describe("mapa: visitas do dia", () => {
  it("usa só OS com coordenada válida e conta o resto", () => {
    const r = visitasDoDia([
      { id: 1, tecnico: "Diego", cliente: "A", latitude: -23.36, longitude: -46.74, turnoHorario: "Manhã" },
      { id: 2, tecnico: "Diego", latitude: 0, longitude: 0 },
      { id: 3, tecnico: "Ana" },
      { id: 4, tecnico: "Ana", latitude: 40, longitude: 10 },
    ]);
    expect(r.visitas).toHaveLength(1);
    expect(r.visitas[0]).toMatchObject({ tecnico: "Diego", turno: "Manhã" });
    expect(r.semLocal).toBe(3);
  });
  it("cor por técnico não muda com o filtro", () => {
    const v = visitasDoDia([{ id: 1, tecnico: "Zé", latitude: -23.3, longitude: -46.7 }, { id: 2, tecnico: "Ana", latitude: -23.3, longitude: -46.7 }]).visitas;
    const c = coresDosTecnicos(v);
    expect(c.get("Ana")).not.toBe(c.get("Zé"));
    expect(coresDosTecnicos(v.slice(0, 1)).get("Zé")).toBeDefined();
  });
});
