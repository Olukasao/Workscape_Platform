import { test, expect } from "@playwright/test";

// Convite do tutorial da ficha na tela principal: aparece uma vez e abre a ficha no modo tutorial.
const servers = { chat: "http://127.0.0.1:14179", agenda: "http://127.0.0.1:14180", dashboard: "http://127.0.0.1:14182", allowInsecureLan: false, launchAtLogin: false, closeToTray: true, authorizedAgendaGateway: false };

test("convite do tutorial aparece uma vez e abre a ficha no tutorial", async ({ page }) => {
  test.setTimeout(45_000);
  await page.addInitScript((cfg) => {
    localStorage.setItem("workspace-servers-v1", JSON.stringify(cfg));
    // Janelas de primeiro acesso (tours e lançamentos) contam como já vistas: não cobrem a tela no teste.
    const ler = Storage.prototype.getItem;
    Storage.prototype.getItem = function (k: string) { return ler.call(this, k) ?? (/tour|workspace:aviso:/i.test(k) && !k.includes("ficha-cliente-v1") ? "1" : null); };
    const w = window as any;
    w.fichas = [];
    const item = (protocolo: string, nota: number, contrato: string) => ({ protocolo, nota, contrato, comentario: "Muito bom", respondidoEm: new Date().toISOString(), assunto: "Sem conexão", tecnico: "Ana", cliente: "Maria Souza" });
    w.desktop = {
      getConfig: async () => cfg, getSession: async () => null, saveSession: async () => {}, clearSession: async () => {},
      notify: async () => {}, unread: async () => {}, setZoom: async () => {}, onZoomStep: () => () => {},
      onNavigate: (cb: (p: string) => void) => { w.irPara = cb; return () => {}; },
      updateStatus: async () => ({ phase: "idle", currentVersion: "0.7.110", message: "ok" }), onUpdateStatus: () => () => {},
      fichaAbrir: async (v: unknown) => { w.fichas.push(v); return { ok: true }; },
      request: async (r: any) => {
        if (r.path.startsWith("/api/chamados/avaliacoes?") || r.path === "/api/chamados/avaliacoes") return { status: 200, data: { periodo: "30d", podeDestacar: true, resumo: { total: 2, media: 4.5, comComentario: 2, distribuicao: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 1 } }, tecnicos: [{ tecnico: "Ana", avaliacoes: 2, media: 4.5 }], itens: [item("900001", 5, "3005"), item("900002", 4, "")] } };
        if (r.service !== "chat") return { status: 200, data: { totais: { naoAtendidos: 0 }, items: [] } };
        const response = await fetch((cfg as any)[r.service] + r.path, { method: r.method, headers: { "Content-Type": "application/json", Authorization: "Bearer " + r.token }, body: r.body ? JSON.stringify(r.body) : undefined });
        return { status: response.status, data: await response.json() };
      },
      onAtendimento: () => () => {}, atendimentoEstado: async () => ({ agente: null, conectado: true }),
      onPhoneEvent: () => () => {}, phoneState: async () => ({ motor: "indisponivel", registro: "desconectado", mensagem: "", ramal: "", chamadas: [], naoPerturbe: false, dispositivos: { capture: [], playback: [] } }),
    };
  }, servers);
  await page.goto("/");
  await page.getByLabel("E-mail corporativo").fill("teste@example.test");
  await page.getByLabel("Senha", { exact: true }).fill("teste-local");
  await page.getByRole("button", { name: "Entrar no Workspace" }).click();
  await page.waitForFunction(() => !!(window as any).irPara);
  // Fecha os avisos de versão nova que aparecerem: o convite espera a vez dele.
  const convite = page.getByRole("complementary", { name: "Convite para o tutorial da ficha do cliente" });
  for (let i = 0; i < 25 && !(await convite.isVisible()); i++) {
    const aviso = page.locator("[role='dialog'][aria-modal='true'], .atualizacao-camada, .novidade-fundo").first();
    if (await aviso.isVisible()) { await expect(convite).toHaveCount(0); await aviso.getByRole("button").last().click({ timeout: 2000 }).catch(() => undefined); }
    await page.waitForTimeout(1000);
  }
  await expect(convite).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("convite.png") });
  await convite.getByRole("button", { name: "Ver o tutorial" }).click();
  expect(await page.evaluate(() => (window as any).fichas)).toEqual([{ modo: "consulta", contrato: "", tutorial: true }]);
  await expect(convite).toHaveCount(0);
  expect(await page.evaluate(() => Object.keys(localStorage).some((k) => k.includes("ficha-cliente-v1:convite")))).toBe(true);
});
