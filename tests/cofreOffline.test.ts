import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { criarCofre, usuarioDoToken } from "../electron/cofreOffline";

const token = (corpo: object) => `x.${Buffer.from(JSON.stringify(corpo)).toString("base64url")}.y`;
const novo = (disponivel = true) => {
  const dir = mkdtempSync(path.join(tmpdir(), "cofre-"));
  return { dir, cofre: criarCofre({ dir, disponivel: () => disponivel, cifrar: (t) => Buffer.from(Buffer.from(t).toString("base64")), decifrar: (b) => Buffer.from(b.toString(), "base64").toString() }) };
};
describe("cofre offline", () => {
  it("guarda cifrado e devolve", async () => {
    const { dir, cofre } = novo();
    expect(await cofre.gravar("ramal", { senha: "SEGREDO" })).toBe(true);
    expect(await cofre.ler("ramal")).toEqual({ senha: "SEGREDO" });
    expect(readFileSync(path.join(dir, "offline-ramal.enc"), "utf8")).not.toContain("SEGREDO");
  });
  it("sem armazenamento seguro não grava nada", async () => {
    const { dir, cofre } = novo(false);
    expect(await cofre.gravar("perfil", { a: 1 })).toBe(false);
    expect(readdirSync(dir)).toEqual([]);
  });
  it("sair da conta apaga só o que é do cofre, mesmo com gravação em andamento", async () => {
    const { dir, cofre } = novo();
    writeFileSync(path.join(dir, "config.json"), "{}");
    void cofre.gravar("agenda", { a: 1 });
    await cofre.limpar();
    expect(readdirSync(dir)).toEqual(["config.json"]);
  });
  it("arquivo ausente ou corrompido vira nulo", async () => {
    const { dir, cofre } = novo();
    expect(await cofre.ler("agenda")).toBeNull();
    writeFileSync(path.join(dir, "offline-agenda.enc"), "@@");
    expect(await cofre.ler("agenda")).toBeNull();
  });
  it("lê o usuário do token, inclusive com acento no conteúdo", () => {
    expect(usuarioDoToken(token({ id: 7, nome: "João" }))).toBe(7);
    expect(usuarioDoToken("lixo")).toBeNull();
    expect(usuarioDoToken(null)).toBeNull();
  });
});
