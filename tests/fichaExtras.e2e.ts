import { test, expect, type Page } from "@playwright/test";

// Segunda via, histórico, anotação, ligar e personalizar, com servidor e telefone simulados (não fala com o SGP nem disca de verdade).
async function abrirFicha(page: Page, opcoes: { acesso?: boolean; registro?: string } = {}) {
  await page.addInitScript(({ acesso = true, registro = "registrado" }) => {
    const w = window as any;
    w.pedidos = []; w.discados = []; w.copiado = ""; w.evento = null;
    let nota = { texto: "", versao: 0, autor: "", em: null as string | null };
    const dia = (dias: number, h: number) => { const d = new Date(); d.setDate(d.getDate() - dias); d.setHours(h, 0, 0, 0); return d.toISOString(); };
    w.desktop = {
      getConfig: async () => ({ chat: "http://127.0.0.1:14179", agenda: "http://127.0.0.1:14180", dashboard: "http://127.0.0.1:14182" }),
      getSession: async () => ({ token: "t" }), onFichaEvento: (f: unknown) => { w.evento = f; return () => {}; }, setZoom: async () => {}, onZoomStep: () => () => {},
      fichaManter: async () => ({ ok: true }), copyText: async (t: string) => { w.copiado = t; return true; },
      phoneState: async () => ({ motor: "pronto", registro, chamadas: [] }), phoneCall: async (n: string) => { w.discados.push(n); return { ok: true }; },
      request: async (r: any) => {
        w.pedidos.push([r.method, r.path, r.body]);
        const ok = (data: unknown) => ({ status: 200, data });
        const base = "/api/clientes/ligacao";
        if (r.path === "/api/me/funcoes") return ok({ modulos: ["chamados"] });
        if (r.path === `${base}/contrato/3005`) return ok({ valido: true, encontrado: true, cliente: {
          contrato: "3005", nome: "MARIA SOUZA", plano: "700 Mega", cidade: "Franco", situacao: "Ativo", totalChamados: 1,
          chamados: [{ protocolo: "77", tipo: "Lentidão", metodo: "", status: "Encerrado", abertoEm: "10/12/2026 15:30:00", encerradoEm: "", assunto: "" }],
          contatos: [{ tipo: "telefone", valor: "(24) 99999-1234" }, { tipo: "email", valor: "maria@exemplo.com" }],
          financeiro: { emAberto: 104.5, titulosAReceber: 3, vencimentoDia: 10, promessasMes: 0, isento: false } } });
        if (!acesso && /faturas|linha-do-tempo|anotacao/.test(r.path)) return { status: 403, data: { error: "Sua função não tem acesso à ficha do cliente." } };
        if (r.path === `${base}/faturas/contrato/3005`) return ok({ total: 3, itens: [
          { id: "1", vencimento: "2026-12-10", valor: 104.5, vencida: true, pix: "000201PIX", linhaDigitavel: "36490", link: "https://exemplo.com/boleto/1" },
          { id: "2", vencimento: "2027-01-10", valor: 99.9, vencida: false, pix: "000201B", linhaDigitavel: null, link: null },
          { id: "3", vencimento: "2027-02-10", valor: 99.9, vencida: false, pix: null, linhaDigitavel: null, link: null }] });
        if (r.path === `${base}/linha-do-tempo/contrato/3005`) return ok({ dias: 180, faltou: [], itens: [
          { id: "c", tipo: "wifi", em: dia(1, 16), quem: "Ana", texto: "pediu a troca da senha do Wi-Fi" },
          { id: "a", tipo: "ligacao", em: dia(1, 15), quem: "Ana", direcao: "in", resultado: "atendida", duracaoSeg: 95 },
          { id: "b", tipo: "ligacao", em: dia(2, 11), quem: "", direcao: "in", resultado: "nao_atendida", duracaoSeg: 0 },
          { id: "d", tipo: "recado", em: dia(2, 10), quem: "Ed", para: "Rafa", texto: "cliente ligou 3 vezes, vê o sinal" }] });
        if (r.path === `${base}/anotacao/contrato/3005`) {
          if (r.method.toUpperCase() !== "PUT") return ok(nota);
          const b = typeof r.body === "string" ? JSON.parse(r.body) : r.body;
          if (w.conflito) { w.conflito = false; nota = { texto: "só atende depois das 18h", versao: nota.versao + 1, autor: "Ed", em: new Date().toISOString() }; return { status: 409, data: { error: "Outra pessoa mudou esta anotação agora há pouco." } }; }
          nota = { texto: b.texto, versao: nota.versao + 1, autor: "Ana", em: new Date().toISOString() };
          return ok(nota);
        }
        return { status: 404, data: { error: "não simulado" } };
      },
    };
  }, opcoes);
  await page.setViewportSize({ width: 468, height: 760 });
  await page.goto("/#/ficha?janela=1&modo=consulta&contrato=3005");
  await expect(page.getByRole("heading", { name: "Maria Souza" })).toBeVisible();
}
const w = <T>(page: Page, campo: string) => page.evaluate((c) => (window as any)[c], campo) as Promise<T>;

test("segunda via copia o PIX e o link, e o histórico junta tudo", async ({ page }) => {
  await abrirFicha(page);
  await page.getByRole("button", { name: "Copiar o PIX da fatura de 10/12/2026" }).click();
  expect(await w(page, "copiado")).toBe("000201PIX");
  await page.getByRole("button", { name: "Copiar o link do boleto da fatura de 10/12/2026" }).click();
  expect(await w(page, "copiado")).toBe("https://exemplo.com/boleto/1");
  await expect(page.locator(".fc-segunda-via li")).toHaveCount(2);
  await page.getByRole("button", { name: "Mostrar mais 1" }).click();
  await expect(page.locator(".fc-segunda-via li")).toHaveCount(3);
  await expect(page.locator(".fc-historico strong")).toHaveText(["Ana pediu a troca da senha do Wi-Fi", "Ana atendeu o cliente", "O cliente ligou e ninguém atendeu", "Ed enviou um recado para Rafa", "Chamado: Lentidão"]);
  await expect(page.locator(".fc-historico")).toContainText("Ontem às 15:00");
  await page.locator(".fc-segunda-via").scrollIntoViewIfNeeded();
  await page.screenshot({ path: test.info().outputPath("financeiro.png") });
  await page.locator(".fc-historico li").last().scrollIntoViewIfNeeded();
  await page.screenshot({ path: test.info().outputPath("historico.png") });
});

test("anotação da equipe: escreve, respeita a mudança de outra pessoa e tira", async ({ page }) => {
  await abrirFicha(page);
  await page.getByRole("button", { name: "Anotar um lembrete para a equipe" }).click();
  await page.getByLabel("Lembrete para a equipe").fill("tem cachorro bravo");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.locator(".fc-lembrete strong")).toHaveText("tem cachorro bravo");
  await page.screenshot({ path: test.info().outputPath("anotacao.png") });
  await page.evaluate(() => { (window as any).conflito = true; });
  await page.getByRole("button", { name: "Editar a anotação da equipe" }).click();
  await page.getByLabel("Lembrete para a equipe").fill("cachorro bravo no quintal");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText("Outra pessoa mudou esta anotação agora há pouco.")).toBeVisible();
  await expect(page.locator(".fc-lembrete strong")).toHaveText("só atende depois das 18h");
  await expect(page.getByLabel("Lembrete para a equipe")).toHaveValue("cachorro bravo no quintal");
  await page.getByLabel("Lembrete para a equipe").fill("");
  await page.getByRole("button", { name: "Tirar o lembrete" }).click();
  await expect(page.getByRole("button", { name: "Anotar um lembrete para a equipe" })).toBeVisible();
});

test("liga para o cliente e a ficha segue no mesmo contrato", async ({ page }) => {
  await abrirFicha(page);
  await page.getByRole("button", { name: "Ligar para (24) 99999-1234" }).click();
  await expect.poll(() => w(page, "discados")).toEqual(["24999991234"]);
  await page.evaluate(() => (window as any).evento({ tipo: "nova", numero: "24999991234", nome: "", direcao: "out", estado: "chamando", atendidaMs: null }));
  await expect(page.getByText("Ligando")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Maria Souza" })).toBeVisible();
});

test("telefone desconectado não disca e avisa", async ({ page }) => {
  await abrirFicha(page, { registro: "desconectado" });
  await page.getByRole("button", { name: "Ligar para (24) 99999-1234" }).click();
  await expect(page.getByText("O telefone não está conectado. Confira o Workscape Phone.")).toBeVisible();
  expect(await w(page, "discados")).toEqual([]);
});

test("quem não atende cliente não vê os blocos novos", async ({ page }) => {
  await abrirFicha(page, { acesso: false });
  await expect(page.getByRole("heading", { name: "Financeiro" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Histórico do contato" })).toHaveCount(0);
  await expect(page.locator(".fc-segunda-via")).toHaveCount(0);
  await expect(page.getByText("Anotar um lembrete para a equipe")).toHaveCount(0);
});

test("personalizar muda na hora, fica guardado e volta ao padrão", async ({ page }) => {
  await abrirFicha(page);
  await page.screenshot({ path: test.info().outputPath("padrao.png") });
  await page.getByRole("button", { name: "Personalizar a ficha" }).click();
  await page.getByRole("button", { name: "Rosa" }).click();
  await page.getByRole("button", { name: "Preto" }).click();
  await page.getByRole("button", { name: "Grande", exact: true }).click();
  await page.getByLabel("Financeiro").uncheck();
  await expect(page.getByRole("heading", { name: "Financeiro" })).toHaveCount(0);
  await page.screenshot({ path: test.info().outputPath("personalizar.png") });
  await page.reload();
  await expect(page.getByRole("heading", { name: "Maria Souza" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Financeiro" })).toHaveCount(0);
  await expect(page.locator(".fc-janela")).toHaveAttribute("style", /--fc-forte/);
  await page.screenshot({ path: test.info().outputPath("rosa.png") });
  await page.getByRole("button", { name: "Personalizar a ficha" }).click();
  await page.getByRole("button", { name: "Voltar ao padrão" }).click();
  await expect(page.getByRole("heading", { name: "Financeiro" })).toBeVisible();
  await expect(page.locator(".fc-janela")).not.toHaveAttribute("style", /--fc-/);
});
