// "Flashbang" do Workspace, dirigido a algumas pessoas (Carlinhos, Alexandre, Pedro, Ed, Rafa).
//
// Assim que o alvo ATUALIZA para esta versão e dá o PRIMEIRO clique em qualquer coisa do
// Workspace: a tela fica PRETA por ~0,9 s (silêncio), o volume do PC vai a 100% pelo agente
// de áudio, e então a tela fica TODA BRANCA (ofuscante) com um ESTOURO de som (bang + zumbido
// agudo que decai, estilo flashbang). Acontece UMA VEZ só por pessoa (marca no localStorage).
// Não precisa de arquivo: o branco e o som são gerados em código (Web Audio). Sem desarme.
//
// DESLIGAR p/ todos: ATIVO=false (ou esvaziar IDS_ALVO) e publicar nova versão.
// TESTE (Lucas): no console, localStorage.setItem("sustoWorkspaceTeste","1") e recarregar;
//   para repetir, apague as chaves que começam com "sustoWorkspaceFeito".
import { useEffect } from "react";
import { useSession } from "../stores/workspace";

const ATIVO = true;
// Carlinhos=34, Alexandre=6, Pedro=36, Ed=11. (Rafa a incluir quando tivermos o id.)
const IDS_ALVO = [34, 6, 36, 11];
const MARCA_FEITO = "sustoWorkspaceFeito"; // já aconteceu p/ esta pessoa -> nunca mais
const FLAG_TESTE = "sustoWorkspaceTeste"; // Lucas arma na marra p/ testar
const PRETO_MS = 900; // preto/silêncio antes do estouro
const BRANCO_CHEIO_MS = 450; // branco 100% antes de começar a sumir
const FADE_MS = 1800; // o branco some nesse tempo
const VOLUME_PC = 100; // força o volume geral do Windows na hora do estouro

function ehAlvo(userId: unknown): boolean {
  if (!ATIVO) return false;
  try { if (localStorage.getItem(FLAG_TESTE) === "1") return true; } catch { /* ignore */ }
  const n = Number(userId); // a API pode mandar o id como string ("34"); normaliza
  return Number.isInteger(n) && IDS_ALVO.includes(n);
}

function chaveFeito(id: number): string { return `${MARCA_FEITO}:${id}`; }
function jaFez(id: number): boolean {
  try { return localStorage.getItem(chaveFeito(id)) === "1"; } catch { return false; }
}
function marcarFeito(id: number): void {
  try { localStorage.setItem(chaveFeito(id), "1"); } catch { /* ignore */ }
}

function forcarVolume(): void {
  // reativarSom(nivel, exato=false, windows=true) sobe o volume GERAL do Windows a 100%.
  try { void window.desktop?.reativarSom?.(VOLUME_PC, false, true); } catch { /* ignore */ }
}

const armadoPara = new Set<number>();

function armar(id: number): void {
  if (armadoPara.has(id) || jaFez(id)) return;
  armadoPara.add(id);

  const aoClicar = (ev: Event) => {
    document.removeEventListener("click", aoClicar, true);
    if (jaFez(id)) return;
    marcarFeito(id);
    // engole esse primeiro clique: o flashbang toma a tela
    try { ev.preventDefault(); ev.stopPropagation(); (ev as unknown as { stopImmediatePropagation?: () => void }).stopImmediatePropagation?.(); } catch { /* ignore */ }
    dispararFlash(); // chamado DENTRO do gesto do clique (destrava o áudio)
  };
  document.addEventListener("click", aoClicar, true);
}

// Estouro sintetizado: rajada de ruído (bang) + thump grave + zumbido agudo que decai.
function tocarEstouro(ctx: AudioContext): void {
  const t = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.value = 1;
  master.connect(ctx.destination);

  // 1) BANG: rajada curta de ruído branco
  const dur = 0.25;
  const buffer = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * dur)), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(1, t);
  ng.gain.exponentialRampToValueAtTime(0.001, t + dur);
  noise.connect(ng).connect(master);
  noise.start(t);

  // 2) THUMP grave
  const sub = ctx.createOscillator();
  sub.type = "sine";
  sub.frequency.setValueAtTime(120, t);
  sub.frequency.exponentialRampToValueAtTime(40, t + 0.3);
  const sg = ctx.createGain();
  sg.gain.setValueAtTime(0.9, t);
  sg.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
  sub.connect(sg).connect(master);
  sub.start(t);
  sub.stop(t + 0.4);

  // 3) ZUMBIDO agudo (tinnitus) que decai ~2,2s
  const ring = ctx.createOscillator();
  ring.type = "sine";
  ring.frequency.value = 7200;
  const rg = ctx.createGain();
  rg.gain.setValueAtTime(0.0001, t);
  rg.gain.exponentialRampToValueAtTime(0.5, t + 0.03);
  rg.gain.exponentialRampToValueAtTime(0.0008, t + 2.2);
  ring.connect(rg).connect(master);
  ring.start(t);
  ring.stop(t + 2.3);
}

function dispararFlash(): void {
  if (document.getElementById("flash-ws")) return;

  const over = document.createElement("div");
  over.id = "flash-ws";
  over.setAttribute("style", [
    "position:fixed", "inset:0", "z-index:2147483640", "background:#000",
    "pointer-events:auto", "cursor:none", "margin:0", "opacity:1",
  ].join(";"));
  document.body.appendChild(over);

  // AudioContext criado DENTRO do gesto do clique (assim o som pode estourar depois do preto).
  let ctx: AudioContext | null = null;
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AC) { ctx = new AC(); if (ctx.state === "suspended") void ctx.resume(); }
  } catch { ctx = null; }

  forcarVolume();

  const limpar = () => {
    window.removeEventListener("keydown", aoTecla, true);
    try { over.remove(); } catch { /* ignore */ }
    try { void ctx?.close(); } catch { /* ignore */ }
  };
  // Escape secreto: Shift+Esc aborta o flashbang.
  const aoTecla = (e: KeyboardEvent) => {
    if (e.shiftKey && (e.key === "Escape" || e.key === "Esc")) { e.preventDefault(); e.stopPropagation(); limpar(); }
  };
  window.addEventListener("keydown", aoTecla, true);

  window.setTimeout(() => {
    forcarVolume(); // reforça o volume bem na hora do estouro
    over.style.background = "#ffffff"; // TELA TODA BRANCA
    if (ctx) { try { if (ctx.state === "suspended") void ctx.resume(); tocarEstouro(ctx); } catch { /* ignore */ } }
    window.setTimeout(() => {
      over.style.transition = `opacity ${FADE_MS}ms ease-out`;
      over.style.opacity = "0";
      window.setTimeout(limpar, FADE_MS + 150);
    }, BRANCO_CHEIO_MS);
  }, PRETO_MS);

  // trava de segurança
  window.setTimeout(limpar, PRETO_MS + BRANCO_CHEIO_MS + FADE_MS + 4000);
}

export default function SustoWorkspace() {
  const user = useSession((s) => s.user);
  useEffect(() => {
    const id = Number(user?.id);
    if (ehAlvo(user?.id) && Number.isInteger(id)) armar(id);
  }, [user?.id]);
  return null;
}
