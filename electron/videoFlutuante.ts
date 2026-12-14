// YouTube flutuante: ao clicar num link do YouTube, abre uma janelinha por cima de tudo com o YouTube
// completo (dá para buscar e navegar). Links que saem do YouTube vão para o navegador do sistema,
// e um botão leva a página atual (no mesmo ponto do vídeo) para o navegador.
import { BrowserWindow, WebContentsView, screen, session, shell } from "electron";
import { resolveExternalUrl } from "./moduleNavigation";

const BARRA = 34;
const LARGURA = 640;
const INICIO = "https://www.youtube.com/";
const ACAO = "https://acao.invalid/";

let janela: BrowserWindow | null = null;
let view: WebContentsView | null = null;
let ultimaPosicao: Electron.Rectangle | null = null;
let telaCheia = false;

function segundos(valor: string | null): number {
  if (!valor) return 0;
  if (/^\d+$/.test(valor)) return Number(valor);
  const m = valor.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/i);
  if (!m || !m[0]) return 0;
  return Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
}

function hostDoYoutube(host: string) {
  const h = host.toLowerCase();
  return h === "youtube.com" || h.endsWith(".youtube.com") || h === "youtu.be" || h === "youtube-nocookie.com" || h.endsWith(".youtube-nocookie.com");
}

// Login e aviso de cookies do Google também ficam dentro da janelinha.
function podeNavegarDentro(valor: string) {
  try {
    const u = new URL(valor);
    if (u.protocol !== "https:") return false;
    const h = u.hostname.toLowerCase();
    return hostDoYoutube(h) || h === "accounts.google.com" || h === "consent.google.com" || /^accounts\.google\.com\.[a-z]{2}$/.test(h);
  } catch {
    return false;
  }
}

/** Se for um link do YouTube, devolve o endereço a abrir na janelinha (vídeos curtos/embed viram a página normal). */
export function linkDoYoutube(valor: string): string | null {
  if (!valor || valor.length > 2048) return null;
  let u: URL;
  try { u = new URL(valor); } catch { return null; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  if (u.username || u.password || !hostDoYoutube(u.hostname)) return null;
  const host = u.hostname.toLowerCase();
  if (host === "music.youtube.com" || host === "studio.youtube.com" || host === "tv.youtube.com") return null;
  const t = segundos(u.searchParams.get("t") ?? u.searchParams.get("start"));
  const comTempo = (id: string) => `${INICIO}watch?v=${id}${t > 0 ? `&t=${t}s` : ""}`;
  const valido = (id: string | null | undefined) => !!id && /^[A-Za-z0-9_-]{11}$/.test(id);
  if (host === "youtu.be") {
    const id = u.pathname.split("/")[1];
    return valido(id) ? comTempo(id!) : INICIO;
  }
  const embed = u.pathname.match(/^\/(?:embed|v)\/([^/]+)/)?.[1];
  if (valido(embed)) return comTempo(embed!);
  return `${INICIO}${u.pathname.replace(/^\//, "")}${u.search}${u.hash}`;
}

function userAgentDeNavegador() {
  const versao = (process.versions.chrome ?? "140").split(".")[0];
  const sistema = process.platform === "win32" ? "Windows NT 10.0; Win64; x64" : process.platform === "darwin" ? "Macintosh; Intel Mac OS X 10_15_7" : "X11; Linux x86_64";
  return `Mozilla/5.0 (${sistema}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${versao}.0.0.0 Safari/537.36`;
}

const html = `<!DOCTYPE html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<style>
*{box-sizing:border-box;margin:0}
html,body{height:100%;background:#000;overflow:hidden;font:12.5px/1 "Segoe UI",system-ui,sans-serif;color:#e8ecf6}
.barra{height:${BARRA}px;display:flex;align-items:center;gap:6px;padding:0 4px 0 10px;background:#0b1224;border-bottom:1px solid #1d2742;-webkit-app-region:drag;user-select:none}
.logo{width:18px;height:13px;border-radius:3px;background:#e62117;position:relative;flex:none}
.logo:after{content:"";position:absolute;left:7px;top:3.5px;border-left:5.5px solid #fff;border-top:3px solid transparent;border-bottom:3px solid transparent}
#titulo{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#c5cce0}
a{-webkit-app-region:no-drag;display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 9px;border-radius:6px;color:#e8ecf6;text-decoration:none;cursor:default}
a:hover{background:#1b2440}
a.fechar{width:28px;justify-content:center;padding:0;font-size:17px}
a.fechar:hover{background:#c42b1c}
a.nav{width:28px;padding:0;justify-content:center}
a.off{opacity:.35;pointer-events:none}
.sep{width:1px;height:18px;background:#26304d;margin:0 2px}
svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
</style></head><body>
<div class="barra">
<a class="nav off" id="voltar" href="${ACAO}voltar" title="Voltar"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></a>
<a class="nav off" id="avancar" href="${ACAO}avancar" title="Avançar"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></a>
<a class="nav" href="${ACAO}inicio" title="Início do YouTube"><svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7M6 9.5V20h12V9.5"/></svg></a>
<span class="sep"></span>
<span class="logo"></span><span id="titulo">YouTube</span>
<a href="${ACAO}navegador" title="Abrir esta página no navegador"><svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>Abrir no navegador</a>
<a class="fechar" href="${ACAO}fechar" title="Fechar">&times;</a>
</div></body></html>`;

function ajustar() {
  if (!janela || !view || janela.isDestroyed()) return;
  const { width, height } = janela.getContentBounds();
  const topo = telaCheia ? 0 : BARRA;
  view.setBounds({ x: 0, y: topo, width, height: Math.max(0, height - topo) });
}

function posicaoInicial(perto?: BrowserWindow | null): Electron.Rectangle {
  if (ultimaPosicao) return ultimaPosicao;
  const altura = Math.round((LARGURA * 9) / 16) + BARRA;
  const ref = perto && !perto.isDestroyed() ? perto.getBounds() : null;
  const tela = ref ? screen.getDisplayMatching(ref) : screen.getPrimaryDisplay();
  const area = tela.workArea;
  return { x: area.x + area.width - LARGURA - 20, y: area.y + area.height - altura - 20, width: LARGURA, height: altura };
}

async function tempoAtual(): Promise<number> {
  if (!view) return 0;
  try {
    const t = await view.webContents.executeJavaScript("(document.querySelector('video')||{}).currentTime||0", true);
    return Number.isFinite(t) ? Math.floor(t) : 0;
  } catch {
    return 0;
  }
}

async function abrirNoNavegador() {
  if (!view) return;
  let url: URL;
  try { url = new URL(view.webContents.getURL()); } catch { return; }
  if (url.pathname === "/watch") {
    const t = await tempoAtual();
    if (t > 0) url.searchParams.set("t", `${t}s`);
    else url.searchParams.delete("t");
  }
  const externo = resolveExternalUrl(url.href);
  if (externo) void shell.openExternal(externo);
  fecharVideoFlutuante();
}

function atualizarBotoes() {
  if (!janela || !view || janela.isDestroyed()) return;
  const h = view.webContents.navigationHistory;
  const js = `document.getElementById("voltar").classList.toggle("off",${!h.canGoBack()});document.getElementById("avancar").classList.toggle("off",${!h.canGoForward()})`;
  void janela.webContents.executeJavaScript(js, false).catch(() => undefined);
}

function criar(perto?: BrowserWindow | null) {
  const pos = posicaoInicial(perto);
  const w = new BrowserWindow({
    ...pos,
    minWidth: 300,
    minHeight: 170 + BARRA,
    frame: false,
    alwaysOnTop: true,
    resizable: true,
    maximizable: false,
    fullscreenable: true,
    title: "YouTube",
    backgroundColor: "#000000",
    show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  w.setAlwaysOnTop(true, "floating");
  w.setMenu(null);
  w.on("page-title-updated", (e) => e.preventDefault());

  // Sessão própria e guardada: preferências, aviso de cookies e login do YouTube ficam entre aberturas.
  const ses = session.fromPartition("persist:video-flutuante");
  ses.setUserAgent(userAgentDeNavegador());
  ses.setPermissionRequestHandler((_wc, permissao, cb) => cb(permissao === "fullscreen"));
  ses.setPermissionCheckHandler((_wc, permissao) => permissao === "fullscreen");
  const v = new WebContentsView({
    webPreferences: { session: ses, contextIsolation: true, nodeIntegration: false, sandbox: true, autoplayPolicy: "no-user-gesture-required" },
  });
  v.setBackgroundColor("#000000");
  w.contentView.addChildView(v);

  // A barra de cima: os botões são links para um endereço fictício que a gente intercepta aqui.
  w.webContents.on("will-navigate", (e, url) => {
    e.preventDefault();
    const h = v.webContents.navigationHistory;
    if (url === `${ACAO}navegador`) void abrirNoNavegador();
    else if (url === `${ACAO}fechar`) fecharVideoFlutuante();
    else if (url === `${ACAO}voltar` && h.canGoBack()) h.goBack();
    else if (url === `${ACAO}avancar` && h.canGoForward()) h.goForward();
    else if (url === `${ACAO}inicio`) void v.webContents.loadURL(INICIO);
  });
  w.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  w.webContents.on("will-attach-webview", (e) => e.preventDefault());

  // Dentro da janelinha só se navega pelo YouTube (e login do Google); o resto vai para o navegador.
  const sair = (url: string) => {
    const externo = resolveExternalUrl(url);
    if (externo) void shell.openExternal(externo);
  };
  const guarda = (e: Electron.Event, url: string) => {
    if (podeNavegarDentro(url)) return;
    e.preventDefault();
    sair(url);
  };
  v.webContents.on("will-navigate", guarda);
  v.webContents.on("will-redirect", guarda);
  v.webContents.setWindowOpenHandler(({ url }) => {
    const yt = linkDoYoutube(url);
    if (yt) void v.webContents.loadURL(yt);
    else sair(url);
    return { action: "deny" };
  });
  v.webContents.on("did-navigate", atualizarBotoes);
  v.webContents.on("did-navigate-in-page", atualizarBotoes);
  w.webContents.on("did-finish-load", atualizarBotoes);
  v.webContents.on("will-attach-webview", (e) => e.preventDefault());
  v.webContents.on("page-title-updated", (_e, titulo) => {
    const limpo = titulo.replace(/\s*-\s*YouTube\s*$/i, "").trim() || "YouTube";
    if (!w.isDestroyed()) {
      w.setTitle(limpo);
      void w.webContents.executeJavaScript(`document.getElementById("titulo").textContent=${JSON.stringify(limpo)};document.getElementById("titulo").title=${JSON.stringify(limpo)}`, false).catch(() => undefined);
    }
  });
  v.webContents.on("enter-html-full-screen", () => { telaCheia = true; w.setFullScreen(true); ajustar(); });
  v.webContents.on("leave-html-full-screen", () => { telaCheia = false; w.setFullScreen(false); ajustar(); });

  w.on("resize", ajustar);
  w.on("enter-full-screen", ajustar);
  w.on("leave-full-screen", () => { telaCheia = false; ajustar(); });
  w.on("close", () => { if (!w.isFullScreen()) ultimaPosicao = w.getBounds(); });
  w.on("closed", () => {
    if (!v.webContents.isDestroyed()) v.webContents.close();
    if (janela === w) { janela = null; view = null; telaCheia = false; }
  });
  w.once("ready-to-show", () => { if (!w.isDestroyed()) w.show(); });
  void w.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);

  janela = w;
  view = v;
  ajustar();
}

/** Abre o link do YouTube na janelinha flutuante (se já estiver aberta, navega nela). */
export function abrirVideoFlutuante(url: string, perto?: BrowserWindow | null) {
  if (!janela || janela.isDestroyed()) criar(perto);
  void view!.webContents.loadURL(url);
  if (janela!.isMinimized()) janela!.restore();
  if (janela!.isVisible()) janela!.focus();
}

export function fecharVideoFlutuante() {
  if (janela && !janela.isDestroyed()) janela.close();
}
