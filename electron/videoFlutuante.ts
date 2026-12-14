// Player flutuante do YouTube: ao clicar num link de vídeo, abre uma caixinha por cima de tudo
// para assistir sem sair do Workspace. Um botão leva o mesmo vídeo (no mesmo ponto) para o navegador.
import { BrowserWindow, WebContentsView, screen, session, shell } from "electron";
import { resolveExternalUrl } from "./moduleNavigation";

export type VideoYoutube = { id: string; inicio: number };

const BARRA = 34;
const LARGURA = 480;
const ORIGEM_EMBED = "https://www.youtube-nocookie.com/embed/";
// Sem Referer o YouTube recusa tocar o vídeo incorporado ("Erro 153").
const REFERER = "https://workspace.acessanet.local/";
const ACAO = "https://acao.invalid/";

let janela: BrowserWindow | null = null;
let view: WebContentsView | null = null;
let atual: VideoYoutube | null = null;
let ultimaPosicao: Electron.Rectangle | null = null;
let telaCheia = false;

function segundos(valor: string | null): number {
  if (!valor) return 0;
  if (/^\d+$/.test(valor)) return Number(valor);
  const m = valor.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/i);
  if (!m || !m[0]) return 0;
  return Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
}

/** Reconhece links de vídeo do YouTube (watch, youtu.be, shorts, live, embed). Playlists e canais ficam de fora. */
export function extrairVideoYoutube(valor: string): VideoYoutube | null {
  if (!valor || valor.length > 2048) return null;
  let u: URL;
  try { u = new URL(valor); } catch { return null; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  if (u.username || u.password) return null;
  const host = u.hostname.toLowerCase().replace(/^(www|m)\./, "");
  let id: string | null = null;
  if (host === "youtu.be") {
    id = u.pathname.split("/")[1] ?? null;
  } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (u.pathname === "/watch") id = u.searchParams.get("v");
    else id = u.pathname.match(/^\/(?:shorts|live|embed|v)\/([^/]+)/)?.[1] ?? null;
  }
  if (!id || !/^[A-Za-z0-9_-]{11}$/.test(id)) return null;
  return { id, inicio: segundos(u.searchParams.get("t") ?? u.searchParams.get("start")) };
}

function urlDoEmbed(v: VideoYoutube) {
  const q = new URLSearchParams({ autoplay: "1", rel: "0", modestbranding: "1", playsinline: "1" });
  if (v.inicio > 0) q.set("start", String(Math.floor(v.inicio)));
  return `${ORIGEM_EMBED}${v.id}?${q}`;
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
svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
</style></head><body>
<div class="barra">
<span class="logo"></span><span id="titulo">YouTube</span>
<a href="${ACAO}navegador" title="Abrir este vídeo no navegador"><svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>Abrir no navegador</a>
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
  if (!atual) return;
  const t = await tempoAtual();
  const url = `https://www.youtube.com/watch?v=${atual.id}${t > 0 ? `&t=${t}s` : ""}`;
  void shell.openExternal(url);
  fecharVideoFlutuante();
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
    title: "Vídeo",
    backgroundColor: "#000000",
    show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  w.setAlwaysOnTop(true, "floating");
  w.setMenu(null);
  w.on("page-title-updated", (e) => e.preventDefault());

  const ses = session.fromPartition("video-flutuante");
  ses.setPermissionRequestHandler((_wc, permissao, cb) => cb(permissao === "fullscreen"));
  const v = new WebContentsView({
    webPreferences: { session: ses, contextIsolation: true, nodeIntegration: false, sandbox: true, autoplayPolicy: "no-user-gesture-required" },
  });
  v.setBackgroundColor("#000000");
  w.contentView.addChildView(v);

  // A barra de cima: os botões são links para um endereço fictício que a gente intercepta aqui.
  w.webContents.on("will-navigate", (e, url) => {
    e.preventDefault();
    if (url === `${ACAO}navegador`) void abrirNoNavegador();
    else if (url === `${ACAO}fechar`) fecharVideoFlutuante();
  });
  w.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  w.webContents.on("will-attach-webview", (e) => e.preventDefault());

  // Dentro do player: qualquer saída do embed (logo, título, "assistir no YouTube") vai para o navegador.
  const sair = (url: string) => {
    const externo = resolveExternalUrl(url);
    if (externo) void shell.openExternal(externo);
  };
  v.webContents.on("will-navigate", (e, url) => {
    if (url.startsWith(ORIGEM_EMBED)) return;
    e.preventDefault();
    sair(url);
  });
  v.webContents.setWindowOpenHandler(({ url }) => { sair(url); return { action: "deny" }; });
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
    if (janela === w) { janela = null; view = null; atual = null; telaCheia = false; }
  });
  w.once("ready-to-show", () => { if (!w.isDestroyed()) w.show(); });
  void w.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);

  janela = w;
  view = v;
  ajustar();
}

/** Abre (ou troca) o vídeo na caixinha flutuante. Só um vídeo por vez. */
export function abrirVideoFlutuante(video: VideoYoutube, perto?: BrowserWindow | null) {
  if (!janela || janela.isDestroyed()) criar(perto);
  atual = video;
  void view!.webContents.loadURL(urlDoEmbed(video), { httpReferrer: REFERER });
  if (janela!.isMinimized()) janela!.restore();
  if (janela!.isVisible()) janela!.focus();
}

export function fecharVideoFlutuante() {
  if (janela && !janela.isDestroyed()) janela.close();
}
