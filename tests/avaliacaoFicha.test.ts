import { describe, expect, it, vi } from "vitest";

vi.mock("../src/services/api", () => ({ api: {} }));
vi.mock("../src/services/socket", () => ({ socket: {} }));
vi.mock("../src/stores/workspace", () => ({ useNotices: {}, useSession: {} }));
const { alvoDaAvaliacao } = await import("../src/services/avaliacoes");
const { fichaDaRota } = await import("../src/services/clienteLigacao");
const { conversationTarget } = await import("../electron/policy");

describe("aviso de avaliação com a ficha do cliente", () => {
  it("leva o contrato até a tela, e o Windows aceita o destino", () => {
    for (const chamados of [true, false]) {
      const alvo = alvoDaAvaliacao("3005", chamados, true);
      expect(conversationTarget(alvo)).toBe(true);
      expect(fichaDaRota(alvo.slice(alvo.indexOf("?")))).toBe("3005");
    }
  });
  it("sem contrato válido ou sem acesso à ficha, abre só a tela", () => {
    expect(alvoDaAvaliacao(undefined, true, true)).toBe("/chamados?aba=avaliacoes");
    expect(alvoDaAvaliacao("abc", false, true)).toBe("/");
    expect(alvoDaAvaliacao("3005", true, false)).toBe("/chamados?aba=avaliacoes");
    expect(fichaDaRota("?ficha=30x5")).toBe("");
  });
});
