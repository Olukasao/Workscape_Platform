import { describe, expect, it } from "vitest";
import { cartoesDosAvisos, type AvisoZabbix } from "../src/services/avisosZabbixCartoes";
import { conversationTarget } from "../electron/policy";

const a = (id: string, extra: Partial<AvisoZabbix> = {}): AvisoZabbix => ({ id, gatilho: `g${id}`, voltou: false, gravidade: 4, equipamento: `SW_${id}`, texto: "Porta desconectada", quando: "2026-12-29T12:00:00Z", ...extra });
describe("avisos do Zabbix", () => {
  it("poucos: um cartão para cada, com urgência pela gravidade", () => {
    expect(cartoesDosAvisos([a("1", { gravidade: 5 }), a("2"), a("3", { voltou: true, gravidade: 5 })]).map((c) => [c.id, c.nivel, c.titulo])).toEqual([["zabbix:g1", "critico", "SW_1"], ["zabbix:g2", "atencao", "SW_2"], ["zabbix:voltou:g3", "info", "Resolvido: SW_3"]]);
  });
  it("rajada: um resumo só", () => {
    const [c, ...resto] = cartoesDosAvisos([a("1"), a("2"), a("3"), a("4"), a("5"), a("6", { voltou: true })]);
    expect(resto).toHaveLength(0);
    expect(c).toMatchObject({ id: "zabbix:lote", titulo: "Rede: 5 problemas e 1 resolvido", texto: "SW_1, SW_2, SW_3, SW_4 e mais 1", nivel: "atencao" });
    expect(cartoesDosAvisos([])).toEqual([]);
  });
  it("o clique no aviso do Windows pode abrir a lista", () => expect(conversationTarget("/monitoramento?ver=avisos")).toBe(true));
});
