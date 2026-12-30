import { describe, expect, it, vi } from "vitest";

const abrir = vi.fn((_c: string) => true), post = vi.fn(async (_u: string) => ({}));
vi.mock("../src/services/api", () => ({ api: { post } }));
vi.mock("../src/services/socket", () => ({ socket: {} }));
vi.mock("../src/stores/workspace", () => ({ useNotices: {}, useSession: {} }));
vi.mock("../src/services/clienteLigacao", () => ({ abrirFichaCliente: abrir }));
const { abrirAviso, alvoDoRecado, textoDoRecado } = await import("../src/services/fichaRecados");
const { conversationTarget } = await import("../electron/policy");

describe("recado com a ficha do cliente", () => {
  const recado = { id: 12, contrato: "3005", cliente: "Maria", texto: "vê o sinal", de: "Lucas", criadoEm: "" };
  it("abre a ficha sem trocar de tela, marca como visto e o Windows aceita o destino", () => {
    const navigate = vi.fn();
    expect(conversationTarget(alvoDoRecado(recado))).toBe(true);
    abrirAviso(navigate, alvoDoRecado(recado));
    expect(abrir).toHaveBeenCalledWith("3005");
    expect(post).toHaveBeenCalledWith("/clientes/ligacao/recados/12/visto");
    expect(navigate).not.toHaveBeenCalled();
  });
  it("outros avisos seguem navegando", () => {
    const navigate = vi.fn();
    abrirAviso(navigate, "/chamados?aba=avaliacoes&ficha=3005");
    expect(navigate).toHaveBeenCalledWith("/chamados?aba=avaliacoes&ficha=3005");
  });
  it("texto do aviso cabe no limite do Windows", () => {
    const t = textoDoRecado({ ...recado, texto: "x".repeat(900), de: "y".repeat(200) });
    expect(t.title.length).toBeLessThanOrEqual(120);
    expect(t.body.length).toBeLessThanOrEqual(500);
  });
});
