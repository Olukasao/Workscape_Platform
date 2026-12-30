import { describe, expect, it } from "vitest";
import { atras, duracao, resumoParadas, resumoSistema, tamanho, type Sistema } from "../src/services/saudeSistema";

const H = 3600_000;
const parada = (h: number, planejada = false) => ({ caiuEm: "2026-12-28T17:00:00Z", voltouEm: "2026-12-28T18:00:00Z", duracaoMs: h * H, planejada });

describe("saúde do sistema", () => {
  it("escreve tempos e tamanhos", () => {
    expect([duracao(10_000), duracao(62 * 60_000), duracao(39 * H), duracao(72 * H)]).toEqual(["1 min", "1 h 2 min", "39 h", "3 dias"]);
    const t = Date.parse("2026-12-30T12:00:00Z");
    expect([atras("2026-12-30T11:59:50Z", t), atras("2026-12-30T01:30:00Z", t), atras("2026-12-15T12:00:00Z", t)]).toEqual(["agora", "há 10 h", "há 15 dias"]);
    expect([tamanho(267_550_888), tamanho(42_193_231_872), tamanho(7_305_322_496), tamanho(10)]).toEqual(["255 MB", "39 GB", "6,8 GB", "1 MB"]);
  });

  it("reinício normal não conta como queda", () => {
    expect(resumoParadas([parada(1, true)])).toBe("Nenhuma queda.");
    expect(resumoParadas([parada(1), parada(2), parada(5, true)])).toBe("2 quedas, 3 h fora do ar no total.");
  });

  it("o topo lista só o que está errado e ignora serviço de teste", () => {
    const ok = { uso: 10, estado: "ok" as const };
    const servico = (nome: string, teste: boolean, estado: "ok" | "parado" | "falha") => ({ nome, teste, estado, desde: null, noArMs: null, memoria: 0 });
    const d = {
      servidor: { nome: "x", ligadoDesde: "", processador: { ...ok, nucleos: 6 }, memoria: { ...ok, usada: 1, total: 2 }, disco: { uso: 92, usado: 1, livre: 1, estado: "falha" } },
      servicos: [servico("dashboard", false, "falha"), servico("db-teste", true, "falha"), servico("agenda-x", false, "parado")],
      copias: [{ id: "chat", nome: "Chat", estado: "falha", em: null, bytes: 0, guardadas: 0 }],
      temperatura: { configurado: true, atualizadoEm: null, pops: [{ pop: "POP A", temperatura: 40, normal: 25, nivel: "alerta" }, { pop: "POP B", temperatura: 25, normal: 25, nivel: null }] },
    } as unknown as Sistema;
    expect(resumoSistema(d)).toEqual(["disco em 92%", "dashboard fora do ar", "cópia de segurança atrasada", "POP A quente"]);
    expect(resumoSistema(undefined)).toEqual([]);
  });
});
