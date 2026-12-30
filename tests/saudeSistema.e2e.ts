import { test, expect } from "@playwright/test";

// Admin > Saúde: servidor, cópias, temperatura, serviços e aviso no celular numa tela só.
const servers = { chat: "http://127.0.0.1:14179", agenda: "http://127.0.0.1:14180", dashboard: "http://127.0.0.1:14182", allowInsecureLan: false, launchAtLogin: false, closeToTray: true, authorizedAgendaGateway: false };
const G = 1024 ** 3, H = 3600_000, atras = (h: number) => new Date(Date.now() - h * H).toISOString();
const servico = (nome: string, estado = "ok", teste = false) => ({ nome, estado, teste, desde: null, noArMs: estado === "ok" ? 45 * H : null, memoria: 0 });
const sistema = {
  verificadoEm: atras(0), geral: "falha",
  servidor: { nome: "IntranetAcessa", ligadoDesde: atras(45), processador: { uso: 17, nucleos: 6, estado: "ok" }, memoria: { uso: 58, usada: 6.8 * G, total: 11.7 * G, estado: "ok" }, disco: { uso: 83, usado: 120 * G, livre: 25 * G, estado: "lento" } },
  paradas: [{ caiuEm: atras(46), voltouEm: atras(45), duracaoMs: H, planejada: false }, { caiuEm: atras(300), voltouEm: atras(299.9), duracaoMs: H / 10, planejada: true }],
  copias: [{ id: "chat", nome: "Banco do chat e do Workspace", estado: "falha", em: atras(15 * 24), bytes: 267_550_888, guardadas: 3 }, { id: "agenda", nome: "Agenda de técnicos", estado: "falha", em: null, bytes: 0, guardadas: 0 }, { id: "site", nome: "Banco do site", estado: "ok", em: atras(20), bytes: 9_690_252, guardadas: 9 }],
  servicos: [servico("dashboard", "falha"), servico("Banco de dados (MariaDB)"), servico("chat-interno"), servico("acessanet-router-agent"), servico("agenda-tecnicos-instalacao", "parado"), servico("db-teste", "ok", true)],
  temperatura: { configurado: true, atualizadoEm: atras(0), pops: [{ pop: "POP Centro", temperatura: 41, normal: 29, nivel: "alerta" }, { pop: "POP Norte", temperatura: 27, normal: 27, nivel: null }] },
  semLeitura: [], celular: { estado: "ligado", ultimoSinal: atras(0) },
};
const saude = { verificadoEm: atras(0), geral: "ok", falhas: 0, lentos: 0, ambienteTeste: false, itens: [{ id: "banco", nome: "Banco de dados", estado: "ok", ms: 12, detalhe: "53 usuários" }, { id: "sgp", nome: "SGP", estado: "ok", ms: 800, detalhe: "" }] };

test("painel de saúde mostra tudo e envia o teste do celular", async ({ page }) => {
  test.setTimeout(45_000);
  await page.addInitScript(({ cfg, sistema, saude }) => {
    localStorage.setItem("workspace-servers-v1", JSON.stringify(cfg));
    const ler = Storage.prototype.getItem;
    Storage.prototype.getItem = function (k: string) { return ler.call(this, k) ?? (/tour|workspace:aviso:/i.test(k) ? "1" : null); };
    const w = window as any;
    w.testes = 0;
    w.desktop = {
      getConfig: async () => cfg, getSession: async () => null, saveSession: async () => {}, clearSession: async () => {},
      notify: async () => {}, unread: async () => {}, setZoom: async () => {}, onZoomStep: () => () => {},
      onNavigate: (cb: (p: string) => void) => { w.irPara = cb; return () => {}; },
      updateStatus: async () => ({ phase: "idle", currentVersion: "0.7.115", message: "ok" }), onUpdateStatus: () => () => {},
      request: async (r: any) => {
        if (r.path.endsWith("/admin/saude/sistema")) return { status: 200, data: sistema };
        if (r.path.endsWith("/admin/saude/testar-celular")) { w.testes++; return { status: 200, data: { ok: true } }; }
        if (r.path.endsWith("/admin/saude")) return { status: 200, data: saude };
        if (r.path.endsWith("/admin/telefones/indice")) return { status: 200, data: { total: 10, atualizadoEm: null, atualizando: false, erro: null } };
        if (r.service !== "chat") return { status: 200, data: { totais: { naoAtendidos: 0 }, items: [] } };
        const response = await fetch((cfg as any)[r.service] + r.path, { method: r.method, headers: { "Content-Type": "application/json", Authorization: "Bearer " + r.token }, body: r.body ? JSON.stringify(r.body) : undefined });
        return { status: response.status, data: await response.json() };
      },
      onAtendimento: () => () => {}, atendimentoEstado: async () => ({ agente: null, conectado: true }),
      onPhoneEvent: () => () => {}, phoneState: async () => ({ motor: "indisponivel", registro: "desconectado", mensagem: "", ramal: "", chamadas: [], naoPerturbe: false, dispositivos: { capture: [], playback: [] } }),
    };
  }, { cfg: servers, sistema, saude });
  await page.goto("/");
  await page.getByLabel("E-mail corporativo").fill("teste@example.test");
  await page.getByLabel("Senha", { exact: true }).fill("teste-local");
  await page.getByRole("button", { name: "Entrar no Workspace" }).click();
  await page.waitForFunction(() => !!(window as any).irPara);
  await page.addStyleTag({ content: ".atualizacao-camada, .novidade-fundo, .lanc-app { display: none !important; }" });
  await page.evaluate(() => (window as any).irPara("/admin"));
  await page.locator("button, a").filter({ hasText: /^Saúde$/ }).first().click();

  const tela = page.locator("section.saude");
  await expect(tela.locator(".saude-resumo")).toHaveText("Precisa de atenção: disco em 83%, dashboard fora do ar, cópia de segurança atrasada, POP Centro quente.");
  await expect(tela.getByRole("meter", { name: "Disco" })).toHaveAttribute("aria-valuenow", "83");
  await expect(tela.getByText("1 queda, 1 h fora do ar no total.")).toBeVisible();
  await expect(tela.getByText("Nenhuma cópia encontrada")).toBeVisible();
  await expect(tela.getByText("Desligado de propósito")).toBeVisible();
  await expect(tela.getByText("db-teste")).toBeHidden();
  await tela.getByRole("button", { name: "Enviar teste" }).click();
  await expect(tela.getByText("Teste enviado. Confira o celular.")).toBeVisible();
  expect(await page.evaluate(() => (window as any).testes)).toBe(1);

  await page.setViewportSize({ width: 1440, height: 1900 });
  await page.screenshot({ path: test.info().outputPath("saude.png") });
  await page.evaluate(() => { document.documentElement.dataset.theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark"; });
  await page.screenshot({ path: test.info().outputPath("saude-outro-tema.png") });
  await page.setViewportSize({ width: 760, height: 1900 });
  expect(await tela.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  await page.screenshot({ path: test.info().outputPath("saude-estreita.png") });
});
