// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_VISIVEIS, duracaoPadrao, mostrarAviso, dispensarAviso, useAvisos } from "../src/stores/avisos";

describe("pilha de avisos", () => {
  beforeEach(() => useAvisos.getState().limpar());
  it("mesmo id atualiza o aviso em vez de duplicar", () => {
    mostrarAviso({ id: "a", titulo: "um" });
    mostrarAviso({ id: "a", titulo: "dois" });
    expect(useAvisos.getState().fila).toHaveLength(1);
    expect(useAvisos.getState().fila[0].titulo).toBe("dois");
  });
  it("dispensar tira da fila e avisa quem pediu", () => {
    const aoSair = vi.fn();
    mostrarAviso({ id: "a", titulo: "x", aoSair });
    dispensarAviso("a");
    expect(useAvisos.getState().fila).toHaveLength(0);
    expect(aoSair).toHaveBeenCalledOnce();
    dispensarAviso("nao-existe");
  });
  it("tempo padrão por nível: crítico fica fixo", () => {
    expect(duracaoPadrao("info")).toBe(7000);
    expect(duracaoPadrao("atencao")).toBe(12000);
    expect(duracaoPadrao("critico")).toBe(0);
    expect(MAX_VISIVEIS).toBe(3);
  });
});
