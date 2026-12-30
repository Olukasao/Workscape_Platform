import { test, expect } from "@playwright/test";

// Avaliações: botão "Ficha do cliente" e clique no aviso da equipe (?ficha=contrato) abrindo a janela da ficha.
const servers = { chat: "http://127.0.0.1:14179", agenda: "http://127.0.0.1:14180", dashboard: "http://127.0.0.1:14182", allowInsecureLan: false, launchAtLogin: false, closeToTray: true, authorizedAgendaGateway: false };

test("Avaliações abrem a ficha do cliente pelo botão e pelo aviso", async ({ page }) => {
  test.setTimeout(45_000);
  await page.addInitScript((cfg) => {
    localStorage.setItem("workspace-servers-v1", JSON.stringify(cfg));
    // Janelas de primeiro acesso (tours e lançamentos) contam como já vistas: não cobrem a tela no teste.
    const ler = Storage.prototype.getItem;
    Storage.prototype.getItem = function (k: string) { return ler.call(this, k) ?? (/tour|workspace:aviso:/i.test(k) ? "1" : null); };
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
  const pedido = { modo: "consulta", contrato: "3005" };

  await page.evaluate(() => (window as any).irPara("/chamados?aba=avaliacoes&ficha=3005"));
  await expect.poll(() => page.evaluate(() => (window as any).fichas)).toEqual([pedido]);
  await expect(page).toHaveURL(/chamados\?aba=avaliacoes$/);

  const botao = page.locator(".aval-item").getByRole("button", { name: "Ficha do cliente" });
  await expect(botao).toHaveCount(1); // a avaliação sem contrato não mostra o botão
  await page.addStyleTag({ content: ".atualizacao-camada, .novidade-fundo, .lanc-app { display: none !important; }" }); // avisos de versão nova
  await botao.hover();
  await page.screenshot({ path: test.info().outputPath("avaliacoes.png") });
  await botao.click();
  await expect.poll(() => page.evaluate(() => (window as any).fichas.length)).toBe(2);
});
