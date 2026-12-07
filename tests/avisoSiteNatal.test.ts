// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
const memoria = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => memoria.get(k) ?? null,
  setItem: (k: string, v: string) => void memoria.set(k, v),
  removeItem: (k: string) => void memoria.delete(k),
});
import { chaveAvisoSiteNatal, jaViuAvisoSiteNatal, marcarAvisoSiteNatal } from "../src/services/avisoSiteNatal";

describe("aviso do site de Natal: uma vez para cada pessoa", () => {
  beforeEach(() => memoria.clear());
  it("só some depois de marcado, e só para quem viu", () => {
    expect(jaViuAvisoSiteNatal(10)).toBe(false);
    marcarAvisoSiteNatal(10);
    expect(jaViuAvisoSiteNatal(10)).toBe(true);
    expect(jaViuAvisoSiteNatal(11)).toBe(false);
  });
  it("a chave é separada por usuário", () => {
    expect(chaveAvisoSiteNatal(1)).not.toBe(chaveAvisoSiteNatal(2));
  });
});
