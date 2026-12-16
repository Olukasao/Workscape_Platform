// Efeito visual de "Workspace hackeado", dirigido a UMA pessoa (o Carlinhos, id 34).
// Espelha o efeito da Agenda e do Chat: chuva de código, scanlines, glitch, banner
// "SYSTEM COMPROMISED", terminal verde e assinatura ANONYMOUS; e ACRESCENTA a "tomada de
// controle" — o app navega sozinho por várias telas, como se um invasor estivesse clicando.
//
// É pura aparência + navegação por telas de leitura. Não altera dado, não envia nada.
// Overlay com pointer-events:none (a pessoa continua conseguindo usar por baixo).
//
// ALVO: IDS_ALVO (34 = Carlinhos), lido da sessão logada.
// TESTE (Lucas): no console, localStorage.setItem("efeitoHackWorkspace","1") e recarregar.
// DESARMAR na máquina do alvo: ESC 3x seguidas.
// DESLIGAR p/ todos: ATIVO=false (ou esvaziar IDS_ALVO) e publicar nova versão.
import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useSession } from "../stores/workspace";

const ATIVO = true;
const IDS_ALVO = [34]; // Carlinhos
const ASSINATURA = "ANONYMOUS";
const DURACAO_CONTROLE_MS = 75000;
const INTERVALO_NAV_MS = 2600;

// Mensagens sem sentido / obscuras (em inglês) que "saem" no chat FALSO do Pedro.
// NADA é enviado de verdade: é um balão desenhado só na tela do alvo.
const MENSAGENS_PEDRO = [
  "the wires taste like october",
  "i found your name under the floor",
  "seven doors but none of them yours",
  "the static learned to breathe again",
  "we buried the vowel in the orchard",
  "clocks melt where you forget to look",
  "the third window has been lying",
  "your reflection filed a complaint",
  "the moths are counting the exits",
  "the copper hums your old address",
  "null remembers what you deleted",
  "do not answer the beige phone",
  "the elevator skips your floor on purpose",
  "we traded your shadow for a consonant",
  "something downstairs is chewing the firmware",
];

// Telas de LEITURA (nada de /retiradas, /cobranca, /disparo, /admin, /settings, /terminal).
const ROTAS = [
  "/resumo", "/chat", "/agenda", "/dashboard", "/changelog", "/acervo",
  "/rede", "/lembretes", "/chamados", "/notifications", "/marketing",
  "/monitoramento-total", "/escala",
];

const CSS = `
#efeito-hack-ws{position:fixed;inset:0;z-index:2147483600;pointer-events:none;overflow:hidden;font-family:'Courier New',monospace;}
#efeito-hack-ws canvas{position:absolute;inset:0;width:100%;height:100%;opacity:.33;}
#efeito-hack-ws .scan{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.28) 0,rgba(0,0,0,.28) 1px,transparent 2px,transparent 3px);mix-blend-mode:multiply;}
#efeito-hack-ws .tear{position:absolute;inset:0;mix-blend-mode:screen;opacity:.5;background:repeating-linear-gradient(0deg,rgba(255,0,212,0) 0,rgba(255,0,212,0) 22px,rgba(255,0,212,.22) 23px,rgba(0,234,255,.22) 25px,rgba(255,0,212,0) 27px);background-size:100% 120px;animation:ehwsTear 1.3s steps(8) infinite;}
@keyframes ehwsTear{0%{background-position:0 0;opacity:.2}30%{opacity:.6}50%{background-position:0 -260px;opacity:.35}70%{opacity:.7}100%{background-position:0 90px;opacity:.25}}
#efeito-hack-ws .flash{position:absolute;inset:0;mix-blend-mode:screen;animation:ehwsFlash 2.7s steps(1) infinite;}
@keyframes ehwsFlash{0%,100%{opacity:0}48%{opacity:0}50%{opacity:1;background:rgba(0,234,255,.12)}52%{opacity:0}83%{opacity:0}85%{opacity:1;background:rgba(255,0,60,.12)}87%{opacity:0}}
#efeito-hack-ws .vinheta{position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 52%,rgba(0,20,0,.55) 100%);}
#efeito-hack-ws .banner{position:absolute;top:0;left:0;right:0;padding:7px 14px;background:rgba(120,0,0,.82);color:#ff4141;font-weight:700;letter-spacing:2px;font-size:13px;text-transform:uppercase;text-shadow:0 0 8px #ff0000;box-shadow:0 0 22px rgba(255,0,0,.6);border-bottom:1px solid rgba(255,80,80,.6);white-space:nowrap;overflow:hidden;}
#efeito-hack-ws .term{position:absolute;left:12px;bottom:12px;max-width:min(92vw,620px);color:#39ff6a;font-size:12px;line-height:1.45;text-shadow:0 0 6px rgba(0,255,90,.7);background:rgba(0,12,0,.35);padding:8px 10px;border-left:2px solid #39ff6a;white-space:pre-wrap;}
#efeito-hack-ws .term .cur{background:#39ff6a;color:#000;}
#efeito-hack-ws .rota{position:absolute;right:12px;bottom:12px;max-width:min(92vw,520px);color:#ff4141;font-size:12px;letter-spacing:1px;text-align:right;text-shadow:0 0 8px rgba(255,0,0,.7);background:rgba(20,0,0,.4);padding:6px 9px;border-right:2px solid #ff4141;word-break:break-all;}
#efeito-hack-ws .rota b{color:#ff8a8a;}
#efeito-hack-ws .assina{position:absolute;top:44%;left:0;right:0;transform:translateY(-50%);text-align:center;color:#ff2b2b;text-shadow:0 0 18px rgba(255,0,0,.85),2px 0 #00eaff,-2px 0 #ff00d4;animation:ehwsAssina .5s steps(2) infinite;}
#efeito-hack-ws .assina .peq{display:block;font-size:clamp(13px,2.6vw,22px);letter-spacing:6px;color:#eafff0;text-shadow:0 0 8px rgba(0,255,90,.7);margin-bottom:6px;}
#efeito-hack-ws .assina .big{display:block;font-size:clamp(34px,9vw,96px);font-weight:900;letter-spacing:4px;line-height:1;}
#efeito-hack-ws .assina .leak{display:block;margin-top:14px;font-size:clamp(12px,2.4vw,20px);letter-spacing:3px;color:#ff6a6a;text-shadow:0 0 10px rgba(255,0,0,.7);}
@keyframes ehwsAssina{0%,100%{transform:translateY(-50%) translate(0,0)}50%{transform:translateY(-50%) translate(2px,-1px)}}
@keyframes ehwsFlicker{0%,100%{opacity:1}7%{opacity:.78}9%{opacity:1}42%{opacity:.9}44%{opacity:1}}
#efeito-hack-ws{animation:ehwsFlicker 4s infinite steps(60);}
@keyframes ehwsGlitch{0%{transform:translate(0,0) skewX(0)}15%{transform:translate(-6px,2px) skewX(-3deg);filter:hue-rotate(40deg)}30%{transform:translate(5px,-3px) skewX(2deg)}45%{transform:translate(-3px,1px);filter:contrast(1.5) saturate(1.6)}60%{transform:translate(4px,2px) skewX(3deg)}75%{transform:translate(-2px,-2px);filter:invert(.05)}100%{transform:translate(0,0) skewX(0);filter:none}}
body.ehws-glitch{animation:ehwsGlitch .3s steps(3) 2;}
@keyframes ehwsSurto{0%{transform:translate(0,0) skewX(0) scale(1)}10%{transform:translate(-14px,6px) skewX(-7deg) scale(1.015);filter:hue-rotate(120deg) invert(.08)}25%{transform:translate(12px,-8px) skewX(6deg);filter:contrast(2) saturate(2)}40%{transform:translate(-9px,4px) skewX(-4deg);filter:invert(.12) hue-rotate(-60deg)}55%{transform:translate(10px,7px) skewX(5deg);filter:contrast(1.8)}70%{transform:translate(-6px,-5px) skewX(-3deg);filter:hue-rotate(200deg)}85%{transform:translate(4px,3px) skewX(2deg)}100%{transform:translate(0,0) skewX(0) scale(1);filter:none}}
body.ehws-surto{animation:ehwsSurto .32s steps(3) 1;}
#efeito-hack-ws .ehws-pedro{position:absolute;right:24px;top:74px;width:min(86vw,340px);max-height:60vh;display:flex;flex-direction:column;background:#0b0f14;border:2px solid #39ff6a;border-radius:12px;overflow:hidden;box-shadow:0 0 26px rgba(57,255,106,.5),0 0 60px rgba(255,0,0,.25);font-family:-apple-system,Segoe UI,Roboto,sans-serif;animation:ehwsBolha .2s ease;}
#efeito-hack-ws .ehws-pedro .cab{display:flex;align-items:center;gap:10px;padding:9px 11px;background:#111826;border-bottom:1px solid rgba(57,255,106,.4);}
#efeito-hack-ws .ehws-pedro .ava{width:34px;height:34px;border-radius:50%;background:#2b3440;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;}
#efeito-hack-ws .ehws-pedro .nome{color:#e8fff0;font-weight:700;font-size:14px;display:flex;flex-direction:column;line-height:1.15;}
#efeito-hack-ws .ehws-pedro .nome .on{color:#39ff6a;font-size:10px;font-weight:500;}
#efeito-hack-ws .ehws-pedro .msgs{flex:1;overflow:hidden;padding:10px;display:flex;flex-direction:column;gap:6px;background:#070b10;}
#efeito-hack-ws .ehws-pedro .bolha{align-self:flex-end;max-width:85%;padding:7px 10px;border-radius:12px 12px 2px 12px;background:linear-gradient(135deg,#1f8f4e,#39ff6a);color:#04210f;font-size:13px;word-break:break-word;animation:ehwsBolha .18s ease;}
@keyframes ehwsBolha{from{opacity:0;transform:translateY(6px) scale(.96)}to{opacity:1;transform:none}}
#efeito-hack-ws .ehws-pedro .campo{padding:8px 11px;border-top:1px solid rgba(57,255,106,.3);background:#0b0f14;color:#9fb3c8;font-size:13px;min-height:19px;font-family:'Courier New',monospace;}
#efeito-hack-ws .ehws-pedro .cur2{color:#39ff6a;animation:ehwsCur 1s steps(1) infinite;}
@keyframes ehwsCur{50%{opacity:0}}
`;

function estaAtivo(userId: unknown): boolean {
  if (!ATIVO) return false;
  try {
    if (localStorage.getItem("efeitoHackWorkspace") === "1") return true;
  } catch { /* ignore */ }
  const n = Number(userId); // a API pode mandar o id como string ("34"); normaliza igual à agenda
  return Number.isInteger(n) && IDS_ALVO.includes(n);
}

export default function EfeitoHackWorkspace() {
  const user = useSession((s) => s.user);
  const navigate = useNavigate();
  const jaIniciou = useRef(false);

  useEffect(() => {
    if (jaIniciou.current || !estaAtivo(user?.id)) return;
    jaIniciou.current = true;

    const timers: number[] = [];
    const push = (id: number) => timers.push(id);

    // estilo
    const style = document.createElement("style");
    style.id = "efeito-hack-ws-style";
    style.textContent = CSS;
    document.head.appendChild(style);

    // overlay
    const root = document.createElement("div");
    root.id = "efeito-hack-ws";
    root.setAttribute("aria-hidden", "true");
    root.innerHTML =
      '<canvas></canvas>' +
      '<div class="scan"></div><div class="tear"></div><div class="flash"></div><div class="vinheta"></div>' +
      '<div class="assina"><span class="peq">HACKED BY</span><span class="big">' + ASSINATURA +
      '</span><span class="leak">⚠ SESSION HIJACKED ⚠</span></div>' +
      '<div class="banner">⚠ SYSTEM COMPROMISED · REMOTE SESSION HIJACKED · TRACKING IP · ⚠</div>' +
      '<div class="term"></div>' +
      '<div class="rota">REMOTE CONTROL //<br><b>...</b></div>';
    document.body.appendChild(root);

    // chuva de código
    const canvas = root.querySelector("canvas") as HTMLCanvasElement;
    const ctx = canvas.getContext("2d");
    const letras = "アカサタナ0123456789ABCDEF<>*/#@$%&ACESSANET".split("");
    const fonte = 14;
    let pingos: number[] = [];
    const dimensionar = () => {
      canvas.width = canvas.clientWidth; canvas.height = canvas.clientHeight;
      const colunas = Math.floor(canvas.width / fonte);
      pingos = []; for (let i = 0; i < colunas; i++) pingos[i] = (Math.random() * canvas.height) / fonte;
    };
    dimensionar();
    window.addEventListener("resize", dimensionar);
    if (ctx) {
      const desenhar = () => {
        ctx.fillStyle = "rgba(0,8,0,.08)"; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.font = fonte + "px 'Courier New',monospace";
        for (let i = 0; i < pingos.length; i++) {
          const txt = letras[Math.floor(Math.random() * letras.length)];
          ctx.fillStyle = Math.random() < 0.02 ? "#eafff0" : "#39ff6a";
          ctx.fillText(txt, i * fonte, pingos[i] * fonte);
          if (pingos[i] * fonte > canvas.height && Math.random() > 0.975) pingos[i] = 0;
          pingos[i]++;
        }
      };
      push(window.setInterval(desenhar, 55));
    }

    // terminal
    const term = root.querySelector(".term") as HTMLElement;
    const linhas = [
      "> connecting to acessa-workspace ...",
      "> session token captured ... OK",
      "> bypassing login ... OK",
      "> escalating privileges ... root",
      "> taking control of the workstation ...",
      "> navigating modules remotely ...",
      "> access granted :: target acquired",
      "> signed: " + ASSINATURA,
    ];
    let li = 0, ci = 0, buffer = "";
    const passo = () => {
      if (li >= linhas.length) { term.innerHTML = buffer.replace(/\n$/, "") + '<span class="cur">&nbsp;</span>'; return; }
      const linha = linhas[li];
      if (ci <= linha.length) {
        term.innerHTML = buffer + linha.slice(0, ci) + '<span class="cur">&nbsp;</span>';
        ci++; push(window.setTimeout(passo, 34 + Math.random() * 40));
      } else { buffer += linha + "\n"; li++; ci = 0; push(window.setTimeout(passo, 430)); }
    };
    passo();

    const surto = () => {
      document.body.classList.add("ehws-surto");
      push(window.setTimeout(() => document.body.classList.remove("ehws-surto"), 320));
    };

    // tomada de controle: navega sozinho
    const rotaEl = root.querySelector(".rota") as HTMLElement;
    const ordem = ROTAS.slice().sort(() => Math.random() - 0.5);
    let idx = 0;
    const inicioNav = window.setTimeout(() => {
      const nav = window.setInterval(() => {
        if (idx >= ordem.length) { ordem.sort(() => Math.random() - 0.5); idx = 0; }
        const destino = ordem[idx++];
        try { navigate(destino); } catch { /* ignore */ }
        rotaEl.innerHTML = "REMOTE CONTROL //<br><b>" + destino + "</b>";
        surto();
      }, INTERVALO_NAV_MS);
      push(nav);
      push(window.setTimeout(() => { window.clearInterval(nav); rotaEl.innerHTML = "REMOTE CONTROL //<br><b>idle</b>"; }, DURACAO_CONTROLE_MS));
    }, 4200);
    push(inicioNav);

    // "abre o chat do Pedro" e simula o spam (SÓ VISUAL — nada é enviado de verdade)
    push(window.setTimeout(() => {
      try { navigate("/chat"); } catch { /* ignore */ }
      const painel = document.createElement("div");
      painel.className = "ehws-pedro";
      painel.innerHTML =
        '<div class="cab"><div class="ava">P</div>' +
        '<div class="nome">Pedro<span class="on">online agora</span></div></div>' +
        '<div class="msgs"></div>' +
        '<div class="campo"><span class="txt"></span><span class="cur2">|</span></div>';
      root.appendChild(painel);
      const msgs = painel.querySelector(".msgs") as HTMLElement;
      const campo = painel.querySelector(".txt") as HTMLElement;
      let i = 0;
      const enviarUma = () => {
        const texto = MENSAGENS_PEDRO[i % MENSAGENS_PEDRO.length]; i++;
        campo.textContent = texto; // "digitando..."
        push(window.setTimeout(() => {
          campo.textContent = "";
          const b = document.createElement("div");
          b.className = "bolha";
          b.textContent = texto;
          msgs.appendChild(b);
          while (msgs.children.length > 9 && msgs.firstChild) msgs.removeChild(msgs.firstChild);
        }, 420));
      };
      enviarUma();
      const spam = window.setInterval(enviarUma, 1000);
      push(spam);
      push(window.setTimeout(() => window.clearInterval(spam), DURACAO_CONTROLE_MS - 8000));
    }, 8000));

    // glitch ambiente
    push(window.setInterval(() => {
      if (Math.random() < 0.65) {
        document.body.classList.add("ehws-glitch");
        push(window.setTimeout(() => document.body.classList.remove("ehws-glitch"), 340));
      }
    }, 2100));

    // ESC 3x = desarmar
    let cliques = 0, ultimo = 0;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const agora = Date.now();
      cliques = agora - ultimo < 800 ? cliques + 1 : 1;
      ultimo = agora;
      if (cliques >= 3) {
        try { localStorage.removeItem("efeitoHackWorkspace"); } catch { /* ignore */ }
        location.reload();
      }
    };
    window.addEventListener("keydown", onKey, true);

    return () => {
      timers.forEach((t) => { window.clearTimeout(t); window.clearInterval(t); });
      window.removeEventListener("resize", dimensionar);
      window.removeEventListener("keydown", onKey, true);
      document.body.classList.remove("ehws-glitch", "ehws-surto");
      root.remove(); style.remove();
    };
  }, [user?.id, navigate]);

  return null;
}
