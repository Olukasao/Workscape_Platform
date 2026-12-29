import { describe, expect, it } from "vitest";
import { alternarFixada, separarFixadas } from "../src/app/shell/fixadas";

const grupos = [{ label: "A", entries: [{ path: "/" }, { path: "/chat" }] }, { label: "B", entries: [{ path: "/agenda" }] }];
describe("abas fixadas", () => {
  it("vão para o topo na ordem em que foram fixadas e saem do grupo", () => {
    const r = separarFixadas(grupos, ["/agenda", "/chat"]);
    expect(r.fixas.map((e) => e.path)).toEqual(["/agenda", "/chat"]);
    expect(r.grupos.map((g) => g.entries.map((e) => e.path))).toEqual([["/"], []]);
  });
  it("aba sem permissão não aparece", () => expect(separarFixadas(grupos, ["/admin"]).fixas).toEqual([]));
  it("fixa e desafixa", () => {
    expect(alternarFixada(["/chat"], "/agenda")).toEqual(["/chat", "/agenda"]);
    expect(alternarFixada(["/chat", "/agenda"], "/chat")).toEqual(["/agenda"]);
  });
});
