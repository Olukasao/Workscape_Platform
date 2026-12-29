import { describe, expect, it } from "vitest";
import { decidirAtendimento, resumirOnu, textosOnu, type Onu } from "../src/modules/visitas/atendimento";
import type { EstabilidadeEquipamento } from "../src/services/redeOlt";

const onu = (x: Partial<Onu> = {}): Onu => ({ estado: "online", sinal: "ok", rxOnu: -21, rxOlt: -22, quedas24h: 0, quedas7d: 0, ...x });
const eq = (x: Partial<EstabilidadeEquipamento>): EstabilidadeEquipamento => ({ serie: "S", status: "Online", olt: "", slot: "", pon: "", rxOnu: -21, rxOlt: -22, sinal: "ok", quedas24h: 0, quedas7d: 0, ultimas: [], ...x });
const tipo = (m: string | undefined, o: Onu | null = onu()) => decidirAtendimento(m, o).tipo;

describe("visita ou telefone", () => {
  it("configuração de Wi-Fi e motivo Online vão por telefone", () => {
    for (const m of ["Troca de senha", "Online", "ONLINE", "Cliente informa que o 5G não conecta em seu aparelho. E está tendo dificuldade para trocar a senha e o wi fi."]) expect(tipo(m)).toBe("telefone");
    expect(tipo("Online", null)).toBe("telefone");
    expect(tipo("Troca de senha", onu({ sinal: "critico" }))).toBe("telefone");
  });
  it("problema de conexão, obra ou motivo vago continuam como visita", () => {
    for (const m of ["Sem conexão.", "Troca de ponto", "Cliente com lentidão, informa que rede 5g não aparece.", "Pediu troca de senha e está sem internet", "Mudança do equipamento de um quarto para outro", "Chamado via URA", "CPF: 000.000.000-00", "DIAGNOSTICO APP ACESSANET", "Cliente online mas lento", "", undefined]) expect(tipo(m)).toBe("visita");
  });
  it("a ONU desmente o motivo Online", () => {
    expect(tipo("Online", onu({ estado: "sem_sinal" }))).toBe("visita");
    expect(tipo("Troca de senha", onu({ estado: "sem_energia" }))).toBe("visita");
    expect(tipo("Online", onu({ sinal: "critico" }))).toBe("visita");
    expect(decidirAtendimento("Online", onu({ quedas7d: 15 }))).toMatchObject({ tipo: "visita", motivo: expect.stringContaining("15 quedas") });
  });
  it("a escolha da pessoa vence", () => {
    expect(decidirAtendimento("Online", onu(), "visita")).toMatchObject({ tipo: "visita", manual: true });
    expect(decidirAtendimento("Sem conexão", onu({ estado: "sem_sinal" }), "telefone").tipo).toBe("telefone");
  });
  it("junta os equipamentos do contrato", () => {
    expect(resumirOnu(undefined)).toBeNull();
    expect(resumirOnu({ configurada: true, encontrado: false })).toBeNull();
    expect(resumirOnu({ configurada: true, encontrado: true, equipamentos: [eq({ status: "LOSS", sinal: "critico" }), eq({ quedas7d: 2 })] })).toMatchObject({ estado: "online", sinal: "ok", quedas7d: 2 });
    expect(resumirOnu({ configurada: true, encontrado: true, equipamentos: [eq({ status: "LOSS" })] })?.estado).toBe("sem_sinal");
    expect(resumirOnu({ configurada: true, encontrado: true, equipamentos: [eq({ status: "No Power" })] })?.estado).toBe("sem_energia");
  });
  it("textos do cartão; offline não mostra sinal antigo", () => {
    expect(textosOnu(onu({ sinal: "critico", rxOnu: -30, rxOlt: null, quedas24h: 1, quedas7d: 3 }))).toEqual({ estado: "Online", sinal: "Sinal crítico (−30,0 dBm)", quedas: "1 queda em 24 h, 3 em 7 dias" });
    expect(textosOnu(onu({ estado: "sem_sinal" })).sinal).toBe("");
  });
});
