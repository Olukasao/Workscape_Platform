import { describe, expect, it, vi } from "vitest";

vi.mock("../src/services/api", () => ({ api: {} }));
vi.mock("../src/stores/workspace", () => ({ usePreferences: {} }));
const { contratoDaDiscada, dataDoChamado, duracao, lembrarDiscada, montarHistorico, numeroParaDiscar, quandoFoi } = await import("../src/services/fichaExtras");
const { PADRAO_FICHA, contraste, validarAparencia, variaveisFicha } = await import("../src/services/fichaAparencia");

const agora = new Date(2026, 11, 30, 10, 0).getTime();
describe("histórico do contato", () => {
  it("fala hoje, ontem e a data", () => {
    expect(quandoFoi(new Date(2026, 11, 30, 9, 5).getTime(), agora)).toBe("Hoje às 09:05");
    expect(quandoFoi(new Date(2026, 11, 29, 23, 50).getTime(), agora)).toBe("Ontem às 23:50");
    expect(quandoFoi(new Date(2025, 7, 2).getTime(), agora, false)).toBe("02/08/2025");
    expect([duracao(45), duracao(60), duracao(95)]).toEqual(["45 s", "1 min", "1 min 35 s"]);
  });
  it("junta ligações, recados, Wi-Fi e chamados na ordem certa", () => {
    const em = (h: number) => new Date(2026, 11, 29, h).toISOString();
    const r = montarHistorico([
      { id: "a", tipo: "ligacao", em: em(15), quem: "Ana", direcao: "in", resultado: "atendida", duracaoSeg: 95 },
      { id: "b", tipo: "ligacao", em: em(14), quem: "", direcao: "in", resultado: "nao_atendida", duracaoSeg: 0 },
      { id: "c", tipo: "wifi", em: em(16), quem: "Ana", texto: "pediu a troca da senha do Wi-Fi" },
    ], [{ protocolo: "77", tipo: "Lentidão", metodo: "", status: "Aberto", abertoEm: "29/12/2026 15:30:00", encerradoEm: "", assunto: "" } as never, { abertoEm: "" } as never]);
    expect(r.map((i) => i.titulo)).toEqual(["Ana pediu a troca da senha do Wi-Fi", "Chamado: Lentidão", "Ana atendeu o cliente", "O cliente ligou e ninguém atendeu"]);
    expect(r[2].detalhe).toBe("Conversa de 1 min 35 s");
    expect(dataDoChamado("2026-08-25")?.comHora).toBe(false);
  });
});
describe("ligar pela ficha", () => {
  it("só disca número completo", () => {
    expect(["+55 (24) 99999-1234", "024 3333-1234", "99999-1234", "1003", ""].map(numeroParaDiscar)).toEqual(["24999991234", "2433331234", "", "", ""]);
  });
  it("a ficha continua no contrato de onde a pessoa ligou", () => {
    lembrarDiscada("24999991234", "3005");
    expect([contratoDaDiscada("24999991234", "out"), contratoDaDiscada("24999991234", "in"), contratoDaDiscada("24988880000", "out")]).toEqual(["3005", "", ""]);
  });
});
describe("personalização da ficha", () => {
  it("o padrão não muda nada e valor estranho volta ao padrão", () => {
    expect(variaveisFicha(PADRAO_FICHA)).toEqual({});
    expect(validarAparencia({ cor: "red;", fundo: "x", vidro: 5, letra: 3, ocultos: ["roteador", "zzz"] })).toEqual({ ...PADRAO_FICHA, vidro: 60, ocultos: ["roteador"] });
    expect(validarAparencia(null)).toEqual(PADRAO_FICHA);
  });
  it("qualquer cor continua legível em qualquer fundo", () => {
    for (const cor of ["#ffffff", "#000000", "#ffff00", "#e8801a", "#0000ff"]) for (const fundo of ["marinho", "grafite", "preto"] as const) {
      const v = variaveisFicha({ ...PADRAO_FICHA, cor, fundo });
      expect(contraste(v["--fc-forte"], "#ffffff")).toBeGreaterThanOrEqual(4.5);
      expect(contraste(v["--fc-azul"], v["--fc-fundo"] ?? "#0c1534")).toBeGreaterThanOrEqual(4.5);
    }
  });
});
