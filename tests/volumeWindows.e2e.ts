import { test, expect } from "@playwright/test";

// Admin > Usando agora: volume geral do Windows de uma pessoa, com teto de 60%.
const servers = { chat: "http://127.0.0.1:14179", agenda: "http://127.0.0.1:14180", dashboard: "http://127.0.0.1:14182", allowInsecureLan: false, launchAtLogin: false, closeToTray: true, authorizedAgendaGateway: false };

test("Volume do Windows por pessoa respeita o teto e o nível escolhido", async ({ page }) => {
  test.setTimeout(45_000);
  await page.addInitScript(({ cfg }) => {
    localStorage.setItem("workspace-servers-v1", JSON.stringify(cfg));
    const ler = Storage.prototype.getItem;
    Storage.prototype.getItem = function (k: string) { return ler.call(this, k) ?? (/tour|workspace:aviso:/i.test(k) ? "1" : null); };
    const w = window as any;
    w.pedidos = [];
    w.desktop = {
      getConfig: async () => cfg, getSession: async () => null, saveSession: async () => {}, clearSession: async () => {},
      notify: async () => {}, unread: async () => {}, setZoom: async () => {}, onZoomStep: () => () => {},
      onNavigate: (cb: (p: string) => void) => { w.irPara = cb; return () => {}; },
      updateStatus: async () => ({ phase: "idle", currentVersion: "0.7.115", message: "ok" }), onUpdateStatus: () => () => {},
      request: async (r: any) => {
        if (r.path.endsWith("/admin/workspace/desmutar")) { w.pedidos.push(typeof r.body === "string" ? JSON.parse(r.body) : r.body); return { status: 200, data: { ok: true } }; }
        if (r.path.endsWith("/admin/workspace/online")) return { status: 200, data: [{ id: 6, nome: "Pessoa Exemplo", email: "p@example.test", versao: "0.7.114", desde: new Date().toISOString(), janelas: 1, som: "ok", volume: 100 }] };
        if (r.service !== "chat") return { status: 200, data: { totais: { naoAtendidos: 0 }, items: [] } };
        const response = await fetch((cfg as any)[r.service] + r.path, { method: r.method, headers: { "Content-Type": "application/json", Authorization: "Bearer " + r.token }, body: r.body ? JSON.stringify(r.body) : undefined });
        return { status: response.status, data: await response.json() };
      },
      onAtendimento: () => () => {}, atendimentoEstado: async () => ({ agente: null, conectado: true }),
      onPhoneEvent: () => () => {}, phoneState: async () => ({ motor: "indisponivel", registro: "desconectado", mensagem: "", ramal: "", chamadas: [], naoPerturbe: false, dispositivos: { capture: [], playback: [] } }),
    };
  }, { cfg: servers });
  await page.goto("/");
  await page.getByLabel("E-mail corporativo").fill("teste@example.test");
  await page.getByLabel("Senha", { exact: true }).fill("teste-local");
  await page.getByRole("button", { name: "Entrar no Workspace" }).click();
  await page.waitForFunction(() => !!(window as any).irPara);
  await page.addStyleTag({ content: ".atualizacao-camada, .novidade-fundo, .lanc-app { display: none !important; }" });
  await page.evaluate(() => (window as any).irPara("/admin"));

  const botao = page.getByRole("button", { name: /^Volume do Windows/ });
  await expect(botao).toHaveText("Volume do Windows (60%)");
  await botao.click();
  await expect(page.getByText("O Windows da pessoa sobe até 60% se estiver mais baixo.", { exact: false })).toBeVisible();
  await page.getByLabel("Volume até, para Pessoa Exemplo").selectOption("30");
  await botao.click();
  await page.getByRole("button", { name: "Aumentar volume", exact: true }).click();
  await expect.poll(() => page.evaluate(() => (window as any).pedidos)).toEqual([
    { usuario_id: 6, nivel: 60, exato: false, windows: true }, { usuario_id: 6, nivel: 30, exato: false, windows: true }, { usuario_id: 6, nivel: 30, exato: false },
  ]);
  await botao.scrollIntoViewIfNeeded();
  await page.screenshot({ path: test.info().outputPath("volume.png") });
});
