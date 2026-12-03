import { useEffect, useRef } from "react";

interface Estrela { x: number; y: number; r: number; fase: number; vel: number; prof: number; matiz: number }
interface Cadente { x: number; y: number; vx: number; vy: number; vida: number }

/**
 * Céu do Acervo: estrelas em três profundidades que seguem o mouse e a rolagem da página, brilho que pulsa e,
 * de vez em quando, uma estrela cadente. Para quando a aba fica escondida e vira imagem parada se o sistema
 * pede menos movimento. Fica atrás do conteúdo e nunca recebe cliques.
 */
export default function Galaxia({ rolador }: { rolador: HTMLElement | null }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, dpr = 1, quadro = 0, parado = false, ultimo = 0;
    let estrelas: Estrela[] = [];
    let cadente: Cadente | null = null;
    let proxima = performance.now() + 4000 + Math.random() * 6000;
    const alvo = { x: 0, y: 0 }; // -1..1, vem do mouse
    const atual = { x: 0, y: 0 };
    let rol = 0;

    const criar = () => {
      const n = Math.min(320, Math.round((w * h) / 5200));
      estrelas = Array.from({ length: n }, () => {
        const prof = Math.random() < 0.6 ? 0 : Math.random() < 0.7 ? 1 : 2; // 0 = longe, 2 = perto
        return {
          x: Math.random() * w, y: Math.random() * h,
          r: [0.5, 0.9, 1.5][prof]! * (0.7 + Math.random() * 0.6),
          fase: Math.random() * Math.PI * 2, vel: 0.4 + Math.random() * 1.4, prof,
          // maioria branca azulada; algumas quentes e violetas
          matiz: Math.random() < 0.12 ? 38 : Math.random() < 0.2 ? 270 : 210,
        };
      });
    };
    const medir = () => {
      const pai = canvas.parentElement;
      w = pai?.clientWidth || window.innerWidth;
      h = pai?.clientHeight || window.innerHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      criar();
      if (reduzido) desenhar(performance.now(), 0);
    };

    const desenhar = (agora: number, dt: number) => {
      ctx.clearRect(0, 0, w, h);
      atual.x += (alvo.x - atual.x) * Math.min(1, dt * 3);
      atual.y += (alvo.y - atual.y) * Math.min(1, dt * 3);
      const t = agora / 1000;
      for (const s of estrelas) {
        const k = [6, 16, 34][s.prof]!;
        // deriva lenta + paralaxe do mouse + da rolagem (as de perto se mexem mais)
        let x = s.x + atual.x * k - t * [1.2, 2.8, 5][s.prof]!;
        let y = s.y + atual.y * k - rol * [0.04, 0.1, 0.22][s.prof]!;
        x = ((x % w) + w) % w;
        y = ((y % h) + h) % h;
        const brilho = reduzido ? 0.8 : 0.55 + 0.45 * Math.sin(t * s.vel + s.fase);
        ctx.globalAlpha = Math.max(0.08, brilho);
        ctx.fillStyle = `hsl(${s.matiz} ${s.matiz === 210 ? 60 : 90}% ${s.matiz === 210 ? 92 : 80}%)`;
        ctx.beginPath();
        ctx.arc(x, y, s.r, 0, Math.PI * 2);
        ctx.fill();
        if (s.prof === 2 && brilho > 0.9) { // as próximas faíscam
          ctx.globalAlpha = (brilho - 0.9) * 3;
          ctx.fillRect(x - s.r * 4, y - 0.4, s.r * 8, 0.8);
          ctx.fillRect(x - 0.4, y - s.r * 4, 0.8, s.r * 8);
        }
      }
      if (cadente) {
        const c = cadente;
        c.x += c.vx * dt; c.y += c.vy * dt; c.vida -= dt;
        const g = ctx.createLinearGradient(c.x, c.y, c.x - c.vx * 0.18, c.y - c.vy * 0.18);
        g.addColorStop(0, "rgba(255,244,214,0.95)");
        g.addColorStop(1, "rgba(120,170,255,0)");
        ctx.globalAlpha = Math.min(1, c.vida * 2);
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(c.x - c.vx * 0.18, c.y - c.vy * 0.18);
        ctx.stroke();
        if (c.vida <= 0 || c.x > w + 80 || c.y > h + 80) cadente = null;
      } else if (!reduzido && agora > proxima) {
        const ang = Math.PI * (0.12 + Math.random() * 0.12);
        const vel = 700 + Math.random() * 400;
        cadente = { x: Math.random() * w * 0.7, y: -20 + Math.random() * h * 0.25, vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel, vida: 1.2 };
        proxima = agora + 9000 + Math.random() * 11000;
      }
      ctx.globalAlpha = 1;
    };

    const laco = (agora: number) => {
      if (parado) return;
      const dt = Math.min(0.05, (agora - (ultimo || agora)) / 1000);
      ultimo = agora;
      desenhar(agora, dt);
      quadro = requestAnimationFrame(laco);
    };
    const iniciar = () => { if (reduzido || parado) return; ultimo = 0; cancelAnimationFrame(quadro); quadro = requestAnimationFrame(laco); };

    const mouse = (e: PointerEvent) => {
      alvo.x = (e.clientX / window.innerWidth - 0.5) * 2;
      alvo.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const rolou = () => { rol = rolador?.scrollTop ?? 0; if (reduzido) desenhar(performance.now(), 0); };
    const visivel = () => { parado = document.hidden; if (!parado) iniciar(); else cancelAnimationFrame(quadro); };

    medir();
    const ro = new ResizeObserver(medir);
    if (canvas.parentElement) ro.observe(canvas.parentElement);
    rolador?.addEventListener("scroll", rolou, { passive: true });
    window.addEventListener("pointermove", mouse, { passive: true });
    document.addEventListener("visibilitychange", visivel);
    iniciar();
    return () => {
      parado = true;
      cancelAnimationFrame(quadro);
      ro.disconnect();
      rolador?.removeEventListener("scroll", rolou);
      window.removeEventListener("pointermove", mouse);
      document.removeEventListener("visibilitychange", visivel);
    };
  }, [rolador]);

  return <canvas ref={ref} className="ac-estrelas" aria-hidden="true" />;
}
