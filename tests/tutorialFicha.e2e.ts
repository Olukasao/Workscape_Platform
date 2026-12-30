import { test, expect, type Page } from "@playwright/test";
import { passosTourFicha } from "../src/tour/passosFicha";

async function abrir(page: Page, parametros: string) {
  await page.addInitScript(() => {
    const w = window as any;
    w.pedidos = []; w.evento = null;
    w.desktop = {
      getConfig: async () => ({ chat: "http://127.0.0.1:14179", agenda: "http://127.0.0.1:14180", dashboard: "http://127.0.0.1:14182" }),
      getSession: async () => ({ token: "t" }), onFichaEvento: (f: unknown) => { w.evento = f; return () => {}; }, setZoom: async () => {}, onZoomStep: () => () => {},
      fichaManter: async () => ({ ok: true }), copyText: async () => true,
      request: async (r: any) => {
        w.pedidos.push(r.path);
        if (r.path.endsWith("/contrato/3005") && r.path.includes("ligacao/contrato")) return { status: 200, data: { valido: true, encontrado: true, cliente: { contrato: "3005", nome: "JOAO REAL", plano: "", cidade: "", situacao: "Ativo", chamados: [], totalChamados: 0 } } };
        return { status: 404, data: { error: "não simulado" } };
      },
    };
  });
  await page.setViewportSize({ width: 468, height: 760 });
  await page.goto(`/#/ficha?janela=1&modo=consulta${parametros}`);
}
const balao = (page: Page) => page.getByRole("dialog");

test("tutorial percorre todos os passos com cliente de exemplo, sem consultar o servidor", async ({ page }) => {
  test.setTimeout(60_000);
  await abrir(page, "&tutorial=1");
  const passos = passosTourFicha(true);
  for (const [i, p] of passos.entries()) {
    await expect(balao(page).getByRole("heading", { name: p.titulo })).toBeVisible();
    if (p.alvo) {
      const alvo = page.locator(`[data-tour="${p.alvo}"]`).first();
      await expect(page.locator(".tour-destaque")).toBeVisible();
      await page.waitForTimeout(500); // o balão desliza até o lugar
      const a = (await alvo.boundingBox())!, b = (await balao(page).boundingBox())!;
      expect(b.x, p.id).toBeGreaterThanOrEqual(10); expect(b.x + b.width, p.id).toBeLessThanOrEqual(458);
      expect(b.y, p.id).toBeGreaterThanOrEqual(10); expect(b.y + b.height, p.id).toBeLessThanOrEqual(750);
      // O balão não pode tampar a parte que ele explica.
      expect(Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y), `${p.id} tampado`).toBeLessThanOrEqual(0);
    }
    // Rolar até um bloco não pode empurrar a janela inteira para cima.
    expect((await page.locator(".fc-janela").boundingBox())!.y, p.id).toBe(10);
    if (p.id === "contatos") await expect(page.getByLabel("Ligar para (11) 90000-0000")).toBeVisible();
    await page.screenshot({ path: test.info().outputPath(`${String(i + 1).padStart(2, "0")}-${p.id}.png`) });
    await balao(page).getByRole("button", { name: i === passos.length - 1 ? "Concluir" : "Próximo" }).click();
  }
  await expect(balao(page)).toHaveCount(0);
  await expect(page.getByText("Maria Exemplo")).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).pedidos)).toEqual([]);
});

test("abre pelo botão, pode pular e devolve a ficha que estava aberta", async ({ page }) => {
  await abrir(page, "&contrato=3005");
  await expect(page.getByRole("heading", { name: "Joao Real" })).toBeVisible();
  await page.getByRole("button", { name: "Tutorial da ficha" }).click();
  await expect(page.getByRole("heading", { name: "Maria Exemplo" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Joao Real" })).toBeHidden();
  await balao(page).getByRole("button", { name: "Fechar o tour" }).click();
  await expect(page.getByRole("heading", { name: "Joao Real" })).toBeVisible();
});

test("ligação que chega encerra o tutorial na hora", async ({ page }) => {
  await abrir(page, "&tutorial=1");
  await expect(balao(page)).toBeVisible();
  await page.evaluate(() => (window as any).evento({ tipo: "nova", numero: "24999991234", nome: "", direcao: "in", estado: "tocando", atendidaMs: null }));
  await expect(balao(page)).toHaveCount(0);
  await expect(page.getByText("Chamada recebida")).toBeVisible();
});
