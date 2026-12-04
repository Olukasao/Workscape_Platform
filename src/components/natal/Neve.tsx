import { useEffect, useRef } from "react";
import { usePreferences } from "../../stores/workspace";
import { epocaDeNatal } from "./periodo";
import "./natal.css";

interface Floco { x: number; y: number; r: number; vy: number; fase: number; amp: number; a: number }

/**
 * Neve caindo por cima de todo o Workspace. Não pega cliques (pointer-events: none), para
 * quando a janela fica escondida e não aparece para quem pediu menos movimento no Windows.
 */
export default function Neve() {
  const ligado = usePreferences((s) => s.natal) && epocaDeNatal();
  const escuro = usePreferences((s) => s.theme) === "dark";
  const tela = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = tela.current;
    if (!ligado || !c || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    let w = 0, h = 0, raf = 0, antes = performance.now();
    let flocos: Floco[] = [];
    const novo = (topo: boolean): Floco => {
      const r = Math.random() < 0.15 ? 2.4 + Math.random() * 1.6 : 0.8 + Math.random() * 1.6;
      return { x: Math.random() * w, y: topo ? -10 : Math.random() * h, r, vy: 18 + r * 14 + Math.random() * 10, fase: Math.random() * Math.PI * 2, amp: 10 + Math.random() * 22, a: 0.45 + Math.random() * 0.5 };
    };
    const medir = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      c.width = w * dpr; c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const total = Math.round(Math.min(140, (w * h) / 14000)); // mais tela, mais neve (com teto)
      flocos = Array.from({ length: total }, (_, i) => flocos[i] ?? novo(false));
    };
    const cor = escuro ? "255,255,255" : "150,178,222";
    const quadro = (agora: number) => {
      const dt = Math.min(0.05, (agora - antes) / 1000);
      antes = agora;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < flocos.length; i++) {
        const f = flocos[i]!;
        f.y += f.vy * dt;
        f.fase += dt * 0.9;
        if (f.y > h + 10) flocos[i] = novo(true);
        const x = f.x + Math.sin(f.fase) * f.amp;
        ctx.beginPath();
        ctx.fillStyle = `rgba(${cor},${f.a})`;
        ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(quadro);
    };
    const visivel = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) { antes = performance.now(); raf = requestAnimationFrame(quadro); }
    };
    medir();
    visivel();
    window.addEventListener("resize", medir);
    document.addEventListener("visibilitychange", visivel);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", medir);
      document.removeEventListener("visibilitychange", visivel);
    };
  }, [ligado, escuro]);

  if (!ligado) return null;
  return <canvas ref={tela} className="natal-neve" aria-hidden="true" />;
}
