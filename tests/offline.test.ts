import { AxiosError } from "axios";
import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
vi.hoisted(() => { const m = new Map<string, string>(); const s = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; Object.assign(globalThis, { sessionStorage: globalThis.sessionStorage ?? s, localStorage: globalThis.localStorage ?? s, window: globalThis.window ?? globalThis }); });
import { consultasParaGuardar, perfilSalvo, restaurarConsultas, servidorFora } from "../src/services/offline";

const erro = (status?: number) => new AxiosError("x", undefined, undefined, undefined, status ? ({ status } as never) : undefined);
const token = `x.${btoa(JSON.stringify({ id: 7 }))}.y`;
describe("modo sem servidor", () => {
  it("só trata como queda quando o servidor não respondeu", () => {
    expect([new Error("fetch failed"), erro(), erro(502)].map(servidorFora)).toEqual([true, true, true]);
    expect([erro(401), erro(403), erro(404)].map(servidorFora)).toEqual([false, false, false]);
  });
  it("perfil guardado vale só para a mesma pessoa e por 7 dias", async () => {
    let v: unknown;
    (window as any).desktop = { offlineLer: async () => v };
    v = { usuario: { id: 7 }, em: Date.now() - 6 * 86_400_000 };
    expect(await perfilSalvo(token)).toEqual({ id: 7 });
    v = { usuario: { id: 8 }, em: Date.now() };
    expect(await perfilSalvo(token)).toBeNull();
    v = { usuario: { id: 7 }, em: Date.now() - 8 * 86_400_000 };
    expect(await perfilSalvo(token)).toBeNull();
    delete (window as any).desktop;
  });
  it("guarda só o necessário e uma atualização que falhou não apaga os dados", async () => {
    const a = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const chave = ["agenda", "manutencao", "meta", "2026-12-29"];
    a.setQueryData(["funcoes", 7], ["agenda"]);
    a.setQueryData(["conversas"], ["segredo"]);
    a.setQueryData(chave, { absences: [1] });
    await a.fetchQuery({ queryKey: chave, queryFn: () => Promise.reject(new Error("fora")) }).catch(() => undefined);
    const estado = JSON.parse(JSON.stringify(consultasParaGuardar(a)));
    expect(JSON.stringify(estado)).not.toContain("segredo");
    const b = new QueryClient();
    restaurarConsultas(b, estado);
    expect(b.getQueryData(["funcoes", 7])).toEqual(["agenda"]);
    expect(b.getQueryState(chave)).toMatchObject({ status: "success", data: { absences: [1] } });
    a.clear(); b.clear();
  });
});
