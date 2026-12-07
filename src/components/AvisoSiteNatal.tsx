import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ExternalLink, Sparkles, X } from "lucide-react";
import { useSession } from "../stores/workspace";
import { jaViuAvisoSiteNatal, marcarAvisoSiteNatal } from "../services/avisoSiteNatal";
import { EASE_OUT, MOLA } from "../services/movimento";
import "../styles/aviso-site-natal.css";
import telaInicio from "../assets/natal-site/inicio.jpg";
import telaPlanos from "../assets/natal-site/planos.jpg";
import telaBeneficios from "../assets/natal-site/beneficios.jpg";
import telaCobertura from "../assets/natal-site/cobertura.jpg";
import telaApp from "../assets/natal-site/app.jpg";

const TELAS = [
  { src: telaInicio, rotulo: "Início" },
  { src: telaPlanos, rotulo: "Planos" },
  { src: telaBeneficios, rotulo: "Benefícios" },
  { src: telaCobertura, rotulo: "Cobertura" },
  { src: telaApp, rotulo: "Aplicativo" },
];
const TROCA_MS = 3400;
// Só conta como "visto" quando alguém está de fato na frente do computador (igual à comemoração de atualização).
const EVENTOS_PRESENCA = ["mousemove", "mousedown", "keydown", "wheel", "touchstart"] as const;

// Flocos de neve com tamanho, posição e tempo fixos (gerados uma vez, sem aleatoriedade a cada render).
const FLOCOS = Array.from({ length: 26 }, (_, i) => ({
  esq: (i * 37 + 11) % 100,
  tam: 3 + ((i * 5) % 6),
  dur: 7 + ((i * 3) % 7),
  atraso: -((i * 1.7) % 9),
  desvio: ((i * 13) % 40) - 20,
}));
const LAMPADAS = ["#ff5a5f", "#ffd76a", "#3ad6ff", "#7ee08a"];

const entrada = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE_OUT } } };


/** Papai Noel no trenó puxado por duas renas (a da frente com o nariz vermelho). Desenho simples, voltado para a direita. */
function Treno() {
  const rena = (x: number, y: number, k: number, nariz: boolean) => (
    <g transform={`translate(${x} ${y}) scale(${k})`} className="asn-rena">
      <ellipse cx="0" cy="0" rx="17" ry="8.5" fill="#d9a066" />
      <path d="M11 -3 Q18 -8 22 -18" stroke="#d9a066" strokeWidth="7" strokeLinecap="round" fill="none" />
      <ellipse cx="25" cy="-20" rx="7.5" ry="5" fill="#e6b27a" transform="rotate(-18 25 -20)" />
      <path d="M22 -24 L17 -37 M17 -37 L11 -35 M22 -24 L28 -39 M28 -39 L34 -37" stroke="#c98a4b" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      <path d="M-10 6 L-15 25 M-5 7 L-1 25 M7 7 L3 25 M12 6 L16 24" stroke="#b9824a" strokeWidth="3" strokeLinecap="round" fill="none" />
      <circle cx="-2" cy="-4" r="1.2" fill="#fff" opacity=".6" />
      {nariz ? <circle cx="31" cy="-19" r="2.8" fill="#ff3b3b" className="asn-nariz" /> : null}
    </g>
  );
  return (
    <svg className="asn-treno-svg" viewBox="0 0 250 96" width="250" height="96" aria-hidden="true">
      <path d="M92 38 L128 46 M92 40 L176 48" stroke="#ffd76a" strokeWidth="1.2" opacity=".7" fill="none" />
      {rena(192, 52, 0.95, true)}
      {rena(138, 56, 0.85, false)}
      <ellipse cx="26" cy="46" rx="12" ry="10" fill="#8a5a2e" />
      <path d="M4 40 Q4 64 24 66 L74 66 Q88 64 92 44 L76 46 Q70 54 58 54 L24 54 Q12 54 8 40 Z" fill="#e23b3b" />
      <path d="M0 74 Q46 80 92 72 Q102 70 99 58" stroke="#ffd76a" strokeWidth="3.4" strokeLinecap="round" fill="none" />
      <circle cx="50" cy="44" r="10" fill="#e23b3b" />
      <circle cx="50" cy="33" r="6.5" fill="#ffd9b5" />
      <ellipse cx="50" cy="38" rx="6.5" ry="5.2" fill="#fff" />
      <path d="M43 30 L50 14 L58 30 Z" fill="#e23b3b" />
      <rect x="42.5" y="28.5" width="16" height="3.6" rx="1.8" fill="#fff" />
      <circle cx="51" cy="13" r="3.4" fill="#fff" />
    </svg>
  );
}

function Palco() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % TELAS.length), TROCA_MS);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="asn-navegador" aria-hidden="true">
      <div className="asn-barra">
        <span /><span /><span />
        <b>acessanet.com.br</b>
      </div>
      <div className="asn-tela">
        <AnimatePresence initial={false}>
          <motion.img
            key={i}
            src={TELAS[i].src}
            alt=""
            draggable={false}
            initial={{ opacity: 0, scale: 1.09, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 1.1, ease: EASE_OUT } }}
            exit={{ opacity: 0, transition: { duration: 0.7 } }}
          />
        </AnimatePresence>
        <AnimatePresence mode="wait">
          <motion.span
            key={i}
            className="asn-rotulo"
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: MOLA }}
            exit={{ opacity: 0, y: -6, transition: { duration: 0.15 } }}
          >
            {TELAS[i].rotulo}
          </motion.span>
        </AnimatePresence>
        <span className="asn-progresso" key={`p${i}`} style={{ animationDuration: `${TROCA_MS}ms` }} />
      </div>
    </div>
  );
}

/**
 * Aviso de boas-vindas ao site novo (visual de Natal), mostrado uma única vez para cada pessoa quando abre o Workspace.
 * Fecha no X, no Esc ou clicando fora.
 */
export default function AvisoSiteNatal() {
  const usuario = useSession((s) => s.user);
  const usuarioId = usuario?.id;
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    if (usuarioId == null || jaViuAvisoSiteNatal(usuarioId)) return;
    let cancelado = false;
    let exibido = false;
    const tentar = () => {
      if (exibido || cancelado || document.visibilityState !== "visible") return;
      exibido = true;
      marcarAvisoSiteNatal(usuarioId); // marca já na exibição: nunca aparece duas vezes para a mesma pessoa
      setAberto(true);
    };
    const ouvir = () => tentar();
    for (const ev of EVENTOS_PRESENCA) window.addEventListener(ev, ouvir, { passive: true });
    document.addEventListener("visibilitychange", ouvir);
    if (document.visibilityState === "visible" && document.hasFocus()) {
      // Pequena pausa para o Workspace terminar de abrir antes do aviso aparecer.
      const t = setTimeout(tentar, 1200);
      return () => { cancelado = true; clearTimeout(t); for (const ev of EVENTOS_PRESENCA) window.removeEventListener(ev, ouvir); document.removeEventListener("visibilitychange", ouvir); };
    }
    return () => { cancelado = true; for (const ev of EVENTOS_PRESENCA) window.removeEventListener(ev, ouvir); document.removeEventListener("visibilitychange", ouvir); };
  }, [usuarioId]);

  useEffect(() => {
    if (!aberto) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setAberto(false); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [aberto]);

  const flocos = useMemo(() => FLOCOS, []);
  const abrirSite = () => {
    // A URL (fixa, HTTPS) só existe no processo principal; aqui vai apenas a chave.
    void window.desktop?.openExternal("site-acessanet");
  };

  return (
    <AnimatePresence>
      {aberto ? (
        <motion.div
          key="fundo"
          className="asn-fundo"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.35 } }}
          exit={{ opacity: 0, transition: { duration: 0.25 } }}
          onMouseDown={(e) => { if (e.target === e.currentTarget) setAberto(false); }}
        >
          <motion.section
            className="asn-cartao"
            role="dialog"
            aria-modal="true"
            aria-labelledby="asn-titulo"
            initial={{ opacity: 0, y: 40, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: { ...MOLA, delay: 0.08 } }}
            exit={{ opacity: 0, y: 24, scale: 0.96, transition: { duration: 0.22, ease: EASE_OUT } }}
          >
            <div className="asn-neve" aria-hidden="true">
              {flocos.map((f, k) => (
                <i key={k} style={{ left: `${f.esq}%`, width: f.tam, height: f.tam, animationDuration: `${f.dur}s`, animationDelay: `${f.atraso}s`, ["--desvio" as string]: `${f.desvio}px` }} />
              ))}
            </div>
            <div className="asn-treno" aria-hidden="true"><Treno /></div>
            <div className="asn-luzes" aria-hidden="true">
              {Array.from({ length: 18 }, (_, k) => (
                <b key={k} style={{ background: LAMPADAS[k % 4], animationDelay: `${(k % 6) * 0.25}s`, top: `${Math.sin((k / 17) * Math.PI) * 8 + 2}px` }} />
              ))}
            </div>
            <button type="button" className="asn-fechar" onClick={() => setAberto(false)} aria-label="Fechar aviso" autoFocus>
              <X size={18} />
            </button>

            <motion.div className="asn-texto" initial="hidden" animate="show" transition={{ staggerChildren: 0.09, delayChildren: 0.35 }}>
              <motion.span className="asn-etiqueta" variants={entrada}><Sparkles size={14} /> Novidade · Natal 2026</motion.span>
              <motion.h2 id="asn-titulo" variants={entrada}>
                Nosso site está de <em>cara nova</em> para o Natal
              </motion.h2>
              <motion.p variants={entrada}>
                A AcessaNet lançou um novo design no site, com clima natalino: neve caindo, o chapéu de Papai Noel no nosso logo e uma navegação mais moderna e fluida.
                Dê uma olhada e mostre aos clientes!
              </motion.p>
              <motion.ul variants={entrada}>
                <li>✨ Novo design</li>
                <li>❄️ Clima de Natal</li>
                <li>📺 Planos e benefícios em destaque</li>
              </motion.ul>
              <motion.div className="asn-acoes" variants={entrada}>
                <button type="button" className="asn-principal" onClick={abrirSite}>
                  Conhecer o novo site <ExternalLink size={16} />
                </button>
                <button type="button" className="asn-secundario" onClick={() => setAberto(false)}>Agora não</button>
              </motion.div>
            </motion.div>

            <motion.div
              className="asn-palco"
              initial={{ opacity: 0, x: 60, rotate: 2 }}
              animate={{ opacity: 1, x: 0, rotate: 0, transition: { ...MOLA, delay: 0.3 } }}
            >
              <Palco />
            </motion.div>
          </motion.section>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
