// Pegadinha do "aviso que foge": aparece depois da atualização, falando da nova tela de Escala,
// mas quando a pessoa chega perto do X / "Entendi" pra fechar, o aviso PULA de lugar (desvia).
// Dá pra pegar: há um respiro (~220 ms) entre os pulos e o fechar dispara no pointerdown, então
// um clique rápido acerta. Mirado em algumas pessoas, uma vez por pessoa. Só visual.
//
// DESLIGAR p/ todos: ATIVO=false (ou esvaziar IDS_ALVO) e publicar nova versão.
// TESTE (Lucas): localStorage.setItem("pegadinhaEscalaTeste","1") e recarregar;
//   p/ repetir, apague as chaves "pegadinhaEscalaFeito*".
import { useEffect } from "react";
import { useSession } from "../stores/workspace";

const ATIVO = true;
const IDS_ALVO = [34, 6, 36, 11]; // Carlinhos, Alexandre, Pedro, Ed
const MARCA_FEITO = "pegadinhaEscalaFeito";
const FLAG_TESTE = "pegadinhaEscalaTeste";
const RAIO_FUGA = 105; // px: chegou a essa distância do botão/X -> pula (maior = foge de longe)
const RESPIRO_MS = 95; // respiro entre pulos (menor = bem mais difícil de acertar)

function ehAlvo(userId: unknown): boolean {
  if (!ATIVO) return false;
  try { if (localStorage.getItem(FLAG_TESTE) === "1") return true; } catch { /* ignore */ }
  const n = Number(userId);
  return Number.isInteger(n) && IDS_ALVO.includes(n);
}

function chaveFeito(id: number): string { return `${MARCA_FEITO}:${id}`; }
function jaFez(id: number): boolean {
  try { return localStorage.getItem(chaveFeito(id)) === "1"; } catch { return false; }
}
function marcarFeito(id: number): void {
  try { localStorage.setItem(chaveFeito(id), "1"); } catch { /* ignore */ }
}

const mostradoPara = new Set<number>();

// Pula para longe do cursor: sorteia vários pontos e escolhe o mais distante do ponteiro,
// então o aviso nunca cai debaixo do mouse (bem mais difícil de acertar).
function pular(card: HTMLElement, px: number, py: number): void {
  const w = card.offsetWidth, h = card.offsetHeight, m = 14;
  const maxX = Math.max(m, window.innerWidth - w - m);
  const maxY = Math.max(m, window.innerHeight - h - m);
  let melhor = { x: m, y: m }, melhorD = -1;
  for (let i = 0; i < 10; i++) {
    const x = m + Math.random() * (maxX - m);
    const y = m + Math.random() * (maxY - m);
    const d = Math.hypot(x + w / 2 - px, y + h / 2 - py);
    if (d > melhorD) { melhorD = d; melhor = { x, y }; }
  }
  card.style.left = `${melhor.x}px`;
  card.style.top = `${melhor.y}px`;
}

function mostrar(id: number): void {
  if (document.getElementById("pegadinha-escala")) return;

  const over = document.createElement("div");
  over.id = "pegadinha-escala";
  over.setAttribute("style", [
    "position:fixed", "inset:0", "z-index:2147483500",
    "background:rgba(6,10,20,.45)", "backdrop-filter:blur(1px)",
    "pointer-events:auto", "margin:0",
  ].join(";"));

  const card = document.createElement("div");
  card.setAttribute("style", [
    "position:absolute", "width:380px", "max-width:92vw", "box-sizing:border-box",
    "background:#0f1726", "color:#e6edf6", "border:1px solid #26405f",
    "border-radius:14px", "padding:20px 20px 18px", "box-shadow:0 18px 60px rgba(0,0,0,.55)",
    "font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif",
    "transition:left .05s linear, top .05s linear",
  ].join(";"));
  card.innerHTML = `
    <button class="pe-x" aria-label="Fechar" style="position:absolute;top:10px;right:12px;width:28px;height:28px;border:none;border-radius:8px;background:#1b2740;color:#9fb3c8;font-size:16px;cursor:pointer;line-height:1;">×</button>
    <div style="font-size:22px;margin-bottom:6px;">🗓️ Novidade: tela de Escala</div>
    <div style="font-size:13.5px;line-height:1.5;color:#b9c6d6;margin-bottom:16px;">
      O Workspace agora tem a tela de <b>Escala</b> (NOC e rua, 5×2): veja quem está de plantão,
      furos e trocas direto no menu lateral. Dá uma olhada quando puder!
    </div>
    <div style="display:flex;justify-content:flex-end;">
      <button class="pe-ok" style="border:none;border-radius:9px;padding:9px 18px;background:#2f7bff;color:#fff;font-size:13.5px;font-weight:600;cursor:pointer;">Entendi</button>
    </div>
  `;
  over.appendChild(card);
  document.body.appendChild(over);

  // centraliza
  const w = card.offsetWidth, h = card.offsetHeight;
  card.style.left = `${Math.max(14, (window.innerWidth - w) / 2)}px`;
  card.style.top = `${Math.max(14, (window.innerHeight - h) / 2)}px`;

  const btn = card.querySelector<HTMLElement>(".pe-ok");
  const x = card.querySelector<HTMLElement>(".pe-x");

  const fechar = () => {
    marcarFeito(id);
    window.removeEventListener("pointermove", aoMover);
    window.removeEventListener("keydown", aoTecla, true);
    try { over.remove(); } catch { /* ignore */ }
  };
  btn?.addEventListener("pointerdown", fechar);
  x?.addEventListener("pointerdown", fechar);

  // Escape secreto: Shift+Esc fecha o aviso (não é mostrado em lugar nenhum).
  const aoTecla = (e: KeyboardEvent) => {
    if (e.shiftKey && (e.key === "Escape" || e.key === "Esc")) { e.preventDefault(); e.stopPropagation(); fechar(); }
  };
  window.addEventListener("keydown", aoTecla, true);

  let ultimoPulo = 0;
  const distanciaAteRect = (px: number, py: number, r: DOMRect): number => {
    const dx = Math.max(r.left - px, 0, px - r.right);
    const dy = Math.max(r.top - py, 0, py - r.bottom);
    return Math.hypot(dx, dy);
  };
  const aoMover = (e: PointerEvent) => {
    const agora = performance.now();
    if (agora - ultimoPulo < RESPIRO_MS) return;
    const alvos = [btn, x].filter(Boolean) as HTMLElement[];
    const perto = alvos.some((el) => distanciaAteRect(e.clientX, e.clientY, el.getBoundingClientRect()) < RAIO_FUGA);
    if (perto) { ultimoPulo = agora; pular(card, e.clientX, e.clientY); }
  };
  window.addEventListener("pointermove", aoMover);
}

export default function PegadinhaEscala() {
  const user = useSession((s) => s.user);
  useEffect(() => {
    const id = Number(user?.id);
    if (ehAlvo(user?.id) && Number.isInteger(id) && !jaFez(id) && !mostradoPara.has(id)) {
      mostradoPara.add(id);
      // deixa a tela montar antes de aparecer
      const t = window.setTimeout(() => mostrar(id), 1200);
      return () => window.clearTimeout(t);
    }
  }, [user?.id]);
  return null;
}
