import { useEffect, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { BellRing, Smartphone, X } from "lucide-react";
import { useSession } from "../stores/workspace";
import { jaViuAvisoAppAndroid, marcarAvisoAppAndroid, QTD_PESSOAS_APP } from "../services/avisoAppAndroid";
import { jaViuAvisoSiteNatal } from "../services/avisoSiteNatal";
import { EASE_OUT, MOLA } from "../services/movimento";
import { AMBIENTE_TESTE } from "./AmbienteTeste";
import "../styles/aviso-app-android.css";

// Só conta como "visto" quando alguém está de fato na frente do computador (igual ao aviso do site de Natal).
const EVENTOS_PRESENCA = ["mousemove", "mousedown", "keydown", "wheel", "touchstart"] as const;
const OUTRAS_TELAS_CHEIAS = ".atualizacao-camada, .asn-fundo";

// Clientes "chegando" ao redor do celular: posição, cor e atraso fixos.
const PESSOAS = [
  { ini: "MA", cor: "#ff7a7f", x: "4%", y: "14%", atraso: 0.9 },
  { ini: "JS", cor: "#ffd76a", x: "80%", y: "6%", atraso: 1.3 },
  { ini: "RC", cor: "#7ee08a", x: "88%", y: "44%", atraso: 1.7 },
  { ini: "AL", cor: "#3ad6ff", x: "0%", y: "52%", atraso: 2.1 },
  { ini: "PF", cor: "#c79bff", x: "82%", y: "76%", atraso: 2.5 },
];

const entrada = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE_OUT } } };

/** Número que sobe devagar até o total (1,8 s), para dar a sensação de "gente chegando". */
function Contador({ ate }: { ate: number }) {
  const reduzido = useReducedMotion();
  const mv = useMotionValue(0);
  const texto = useTransform(mv, (n) => Math.round(n).toLocaleString("pt-BR"));
  useEffect(() => {
    if (reduzido) { mv.set(ate); return; }
    const c = animate(mv, ate, { duration: 1.8, delay: 0.55, ease: EASE_OUT });
    return () => c.stop();
  }, [ate, reduzido, mv]);
  return <motion.span>{texto}</motion.span>;
}

/** Tela do app (simplificada) dentro do celular: saudação, internet, atalhos e a fatura com Pix (onde o polegar toca). */
function TelaApp() {
  return (
    <div className="aaa-tela">
      <div className="aaa-status"><span>9:41</span><span className="aaa-sinais"><i /><i /><i /></span></div>
      <div className="aaa-app-topo">
        <span className="aaa-app-logo">A</span>
        <div><b>Central do Assinante</b><small>AcessaNet</small></div>
      </div>
      <p className="aaa-ola">Olá, Maria 👋</p>
      <div className="aaa-card aaa-card--net">
        <span className="aaa-ponto" />
        <div><small>Sua internet</small><b>Fibra 600 Mega</b></div>
      </div>
      <div className="aaa-atalhos">
        <span><i>📄</i>2ª via</span>
        <span><i>🛠️</i>Chamado</span>
        <span><i>📶</i>Wi-Fi</span>
      </div>
      <div className="aaa-card aaa-card--fatura">
        <small>Fatura de dezembro</small>
        <b className="aaa-valor">R$ 99,90</b>
        <span className="aaa-vence">Vence em 10/12</span>
        <span className="aaa-pix">Pagar com Pix</span>
      </div>
      <div className="aaa-toast"><span>✓</span><div><b>Pix recebido!</b><small>Fatura de dezembro paga</small></div></div>
    </div>
  );
}

/** Mão segurando o celular: a palma fica atrás do aparelho, os dedos na borda esquerda e o polegar toca a tela. */
function CelularNaMao() {
  return (
    <div className="aaa-mao-celular">
      <svg className="aaa-palma" viewBox="0 0 260 480" aria-hidden="true">
        <path d="M118 448 L212 448 L222 480 L108 480 Z" fill="#1f4fd0" />
        <path d="M112 452 L216 452" stroke="#6f9bff" strokeWidth="5" strokeLinecap="round" />
        <path d="M150 246 C214 248 246 298 241 362 C237 410 204 440 158 446 L104 446 C66 440 44 410 40 378 Z" fill="#e3ab84" />
        <path d="M120 446 L206 446 L210 462 L116 462 Z" fill="#d79c74" />
      </svg>
      <div className="aaa-celular">
        <span className="aaa-camera" />
        <TelaApp />
      </div>
      <svg className="aaa-dedos" viewBox="0 0 260 480" aria-hidden="true">
        {[214, 254, 294].map((y) => (
          <g key={y}>
            <ellipse cx="36" cy={y} rx="15" ry="17" fill="#e8b48f" stroke="#c98d68" strokeWidth="1.5" />
            <ellipse cx="44" cy={y - 2} rx="4.5" ry="7" fill="#f6d2b8" opacity=".9" />
          </g>
        ))}
        <ellipse cx="38" cy="330" rx="12" ry="14" fill="#e8b48f" stroke="#c98d68" strokeWidth="1.5" />
        <g className="aaa-polegar">
          <path d="M238 440 C234 380 202 312 154 282" stroke="#c98d68" strokeWidth="38" strokeLinecap="round" fill="none" />
          <path d="M238 440 C234 380 202 312 154 282" stroke="#e8b48f" strokeWidth="35" strokeLinecap="round" fill="none" />
          <ellipse cx="156" cy="280" rx="9" ry="11" fill="#f6d2b8" transform="rotate(-55 156 280)" />
        </g>
      </svg>
      <span className="aaa-toque" aria-hidden="true" />
    </div>
  );
}

/**
 * Aviso "N pessoas já usam o app Android da Central do Assinante", mostrado uma única vez para cada pessoa
 * quando abre o Workspace já atualizado. Espera o aviso do site de Natal ter sido visto, para não aparecerem os dois juntos.
 * No ambiente de testes aparece sempre que a página abre (para conferir o visual).
 */
export default function AvisoAppAndroid() {
  const usuarioId = useSession((s) => s.user?.id);
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    if (usuarioId == null) return;
    if (!AMBIENTE_TESTE && (jaViuAvisoAppAndroid(usuarioId) || !jaViuAvisoSiteNatal(usuarioId))) return;
    let cancelado = false;
    let exibido = false;
    let espera: ReturnType<typeof setTimeout> | undefined;
    const tentar = () => {
      if (exibido || cancelado || document.visibilityState !== "visible") return;
      // Se outra tela cheia estiver aberta (comemoração de atualização, aviso de Natal), espera ela fechar.
      if (document.querySelector(OUTRAS_TELAS_CHEIAS)) { clearTimeout(espera); espera = setTimeout(tentar, 1500); return; }
      exibido = true;
      if (!AMBIENTE_TESTE) marcarAvisoAppAndroid(usuarioId); // marca já na exibição: nunca aparece duas vezes
      setAberto(true);
    };
    const ouvir = () => tentar();
    const limpar = () => { for (const ev of EVENTOS_PRESENCA) window.removeEventListener(ev, ouvir); document.removeEventListener("visibilitychange", ouvir); };
    for (const ev of EVENTOS_PRESENCA) window.addEventListener(ev, ouvir, { passive: true });
    document.addEventListener("visibilitychange", ouvir);
    const t = document.visibilityState === "visible" && document.hasFocus() ? setTimeout(tentar, 1500) : undefined;
    return () => { cancelado = true; if (t) clearTimeout(t); clearTimeout(espera); limpar(); };
  }, [usuarioId]);

  useEffect(() => {
    if (!aberto) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setAberto(false); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [aberto]);

  return (
    <AnimatePresence>
      {aberto ? (
        <motion.div
          key="fundo"
          className="aaa-fundo"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.35 } }}
          exit={{ opacity: 0, transition: { duration: 0.25 } }}
          onMouseDown={(e) => { if (e.target === e.currentTarget) setAberto(false); }}
        >
          <motion.section
            className="aaa-cartao"
            role="dialog"
            aria-modal="true"
            aria-label={`${QTD_PESSOAS_APP} pessoas já estão usando o app Android da Central do Assinante`}
            initial={{ opacity: 0, y: 40, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: { ...MOLA, delay: 0.08 } }}
            exit={{ opacity: 0, y: 24, scale: 0.96, transition: { duration: 0.22, ease: EASE_OUT } }}
          >
            <button type="button" className="aaa-fechar" onClick={() => setAberto(false)} aria-label="Fechar aviso" autoFocus>
              <X size={18} />
            </button>

            <motion.div className="aaa-texto" initial="hidden" animate="show" transition={{ staggerChildren: 0.09, delayChildren: 0.3 }}>
              <motion.span className="aaa-etiqueta" variants={entrada}><Smartphone size={14} /> App Central do Assinante · Android</motion.span>
              <motion.div className="aaa-numero" variants={entrada} aria-hidden="true">
                <Contador ate={QTD_PESSOAS_APP} />
                <span className="aaa-numero-rotulo">pessoas<br />já estão usando</span>
              </motion.div>
              <motion.h2 variants={entrada}>
                o <em>app Android</em> da Central do Assinante!
              </motion.h2>
              <motion.p variants={entrada}>
                Pelo celular o cliente paga com Pix, tira a 2ª via, abre chamado e acompanha a visita técnica, sem precisar ligar.
                Lembre os clientes do app no atendimento!
              </motion.p>
              <motion.ul variants={entrada}>
                <li>💸 Pix e 2ª via</li>
                <li>🛠️ Chamados e visitas</li>
                <li><BellRing size={13} /> Avisos no celular</li>
              </motion.ul>
              <motion.div className="aaa-acoes" variants={entrada}>
                <button type="button" className="aaa-principal" onClick={() => setAberto(false)}>Que legal!</button>
              </motion.div>
            </motion.div>

            <motion.div
              className="aaa-palco"
              aria-hidden="true"
              initial={{ opacity: 0, y: 80, rotate: 4 }}
              animate={{ opacity: 1, y: 0, rotate: 0, transition: { ...MOLA, delay: 0.25 } }}
            >
              <span className="aaa-brilho" />
              <CelularNaMao />
              {PESSOAS.map((p) => (
                <motion.span
                  key={p.ini}
                  className="aaa-pessoa"
                  style={{ left: p.x, top: p.y, background: p.cor }}
                  initial={{ opacity: 0, scale: 0.3, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0, transition: { ...MOLA, delay: p.atraso } }}
                >
                  {p.ini}
                  <b>+1</b>
                </motion.span>
              ))}
            </motion.div>
          </motion.section>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
