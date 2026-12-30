import { test, expect, type Page } from "@playwright/test";

// Ficha do cliente > Trocar senha do Wi-Fi, com servidor simulado (nunca fala com a Central nem com roteador de verdade).
async function abrirFicha(page: Page, modulos: string[]) {
  await page.addInitScript((modulos) => {
    const w = window as any;
    w.pedidos = []; w.manteve = 0; w.copiado = "";
    const ID = "11111111-1111-1111-1111-111111111111";
    const tarefa = (x: object) => ({ id: ID, tipo: "senha", terminou: false, conferido: false, aceito: false, mensagem: "Trocando a senha…", perguntarSeConectou: false, conectou: null, chamado: null, abrindoChamado: false, roteador: "Teste", nomes: null, ...x });
    let leituras = 0;
    w.desktop = {
      getConfig: async () => ({ chat: "http://127.0.0.1:14179", agenda: "http://127.0.0.1:14180", dashboard: "http://127.0.0.1:14182" }),
      getSession: async () => ({ token: "t" }), onFichaEvento: () => () => {}, setZoom: async () => {}, onZoomStep: () => () => {},
      fichaManter: async () => { w.manteve++; return { ok: true }; }, copyText: async (t: string) => { w.copiado = t; return true; },
      request: async (r: any) => {
        w.pedidos.push([r.method, r.path, r.body]);
        const ok = (data: unknown) => ({ status: 200, data });
        if (r.path === "/api/me/funcoes") return ok({ modulos });
        if (r.path === "/api/clientes/ligacao/contrato/3005") return ok({ valido: true, encontrado: true, cliente: { contrato: "3005", nome: "MARIA SOUZA", plano: "700 Mega", cidade: "Franco", situacao: "Ativo", chamados: [], totalChamados: 0 } });
        if (r.path === "/api/roteador/wifi/3005") return ok({ contrato: "3005", ligado: true, estado: "ok", vendor: "Stavix", model: "MP-G421R", podeTrocar: true, nomes: { "2.4": "Casa 2.4", "5": "Casa 5G" } });
        if (r.path === "/api/roteador/wifi/senha") return ok({ tarefa: tarefa({}) });
        if (r.path.startsWith("/api/roteador/wifi/tarefas/")) return ok({ tarefa: ++leituras < 2 ? tarefa({}) : tarefa({ terminou: true, aceito: true, conferido: true, mensagem: "Senha trocada.", perguntarSeConectou: true }) });
        return { status: 404, data: { error: "não simulado" } };
      },
    };
  }, modulos);
  await page.setViewportSize({ width: 468, height: 760 });
  await page.goto("/#/ficha?janela=1&modo=consulta&contrato=3005");
  await expect(page.getByRole("heading", { name: "Maria Souza" })).toBeVisible();
}
const pedidos = (page: Page, trecho: string) => page.evaluate((t) => (window as any).pedidos.filter((p: string[]) => p[1].includes(t)), trecho);

test("troca a senha do Wi-Fi pela ficha, só depois de confirmar", async ({ page }) => {
  await abrirFicha(page, ["chamados", "roteador"]);
  const abrir = page.getByRole("button", { name: "Trocar senha do Wi-Fi" });
  await expect(abrir).toBeVisible();
  expect(await pedidos(page, "/roteador/")).toHaveLength(0); // não lê o roteador só por abrir a ficha
  await abrir.click();
  await expect(page.getByText("Stavix MP-G421R")).toBeVisible();
  expect(await page.evaluate(() => (window as any).manteve)).toBe(1);
  await page.getByLabel(/Senha nova/).fill("Casa2026#");
  await page.getByRole("button", { name: "Trocar senha", exact: true }).click();
  expect(await pedidos(page, "/wifi/senha")).toHaveLength(0);
  await page.screenshot({ path: test.info().outputPath("confirma.png") });
  await page.getByRole("button", { name: "Confirmar troca da senha" }).click();
  await expect(page.getByText("Senha trocada.")).toBeVisible({ timeout: 15_000 });
  expect((await pedidos(page, "/wifi/senha")).map((p: unknown[]) => p[2])).toEqual([{ contrato: "3005", senha: "Casa2026#" }]);
  await page.getByRole("button", { name: "Copiar a senha nova" }).click();
  expect(await page.evaluate(() => (window as any).copiado)).toBe("Casa2026#");
  await page.screenshot({ path: test.info().outputPath("pronto.png") });
});

test("quem não tem a área Roteador do cliente não vê o botão", async ({ page }) => {
  await abrirFicha(page, ["chamados"]);
  await expect.poll(async () => (await pedidos(page, "/me/funcoes")).length).toBeGreaterThan(0);
  await expect(page.getByRole("button", { name: "Enviar para alguém" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Trocar senha do Wi-Fi" })).toHaveCount(0);
});
