import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { Info, OctagonAlert, TriangleAlert, X } from "lucide-react";
import { clsx } from "clsx";
import { MAX_VISIVEIS, duracaoPadrao, useAvisos, type Aviso } from "../stores/avisos";
import { MOLA, DUR, EASE_OUT } from "../services/movimento";
import { NumeroAnimado } from "./motion/NumeroAnimado";

const ICONE = { info: Info, atencao: TriangleAlert, critico: OctagonAlert } as const;

/** Um aviso: entra com mola, sai deslizando, dá para arrastar para o lado, e a barra de tempo pausa com o mouse em cima. */
function Cartao({ aviso, posicao }: { aviso: Aviso; posicao: number }) {
  const dispensar = useAvisos((s) => s.dispensar);
  const nivel = aviso.nivel ?? "info";
  const total = aviso.duracaoMs ?? duracaoPadrao(nivel);
  const [pausado, setPausado] = useState(false);
  const restante = useRef(total);
  const inicio = useRef(0);
  // O tempo conta só enquanto o mouse (ou o teclado) não está no aviso. O que sobra fica guardado ao pausar.
  useEffect(() => {
    if (!total || pausado) return;
    inicio.current = Date.now();
    const t = setTimeout(() => dispensar(aviso.id), Math.max(200, restante.current));
    return () => { clearTimeout(t); restante.current -= Date.now() - inicio.current; };
  }, [pausado, total, aviso.id, dispensar]);
  const Icone = ICONE[nivel];
  const aoArrastar = (_: unknown, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 90 || Math.abs(info.velocity.x) > 500) dispensar(aviso.id);
  };
  const de = aviso.entrada === "cima" ? { opacity: 0, y: -48, scale: 0.94 } : { opacity: 0, x: 72, scale: 0.96 };
  // Os avisos de trás ficam um pouco menores e mais apagados, como numa pilha.
  const fundo = { scale: 1 - posicao * 0.035, opacity: 1 - posicao * 0.12 };
  const clicar = () => { aviso.aoClicar?.(); dispensar(aviso.id); };
  return (
    <motion.div
      layout
      className={clsx("aviso", `aviso--${nivel}`, aviso.brilho && "aviso--brilho")}
      role={nivel === "info" ? "status" : "alert"}
      initial={de}
      animate={{ x: 0, y: 0, ...fundo, transition: MOLA }}
      exit={{ opacity: 0, x: 90, scale: 0.94, transition: { duration: DUR.media, ease: EASE_OUT } }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.55}
      onDragEnd={aoArrastar}
      onHoverStart={() => setPausado(true)}
      onHoverEnd={() => setPausado(false)}
      onFocus={() => setPausado(true)}
      onBlur={() => setPausado(false)}
    >
      <span className="aviso-icone" aria-hidden="true"><Icone size={18} /></span>
      <button type="button" className="aviso-corpo" onClick={clicar}>
        <strong>
          {aviso.numero != null ? <b className="aviso-numero"><NumeroAnimado valor={aviso.numero} /></b> : null}
          {aviso.titulo}
        </strong>
        {aviso.texto ? <span>{aviso.texto}</span> : null}
        {aviso.detalhe ? <small>{aviso.detalhe}</small> : null}
      </button>
      {aviso.acao ? (
        <button type="button" className="aviso-acao" onClick={() => { aviso.acao!.aoClicar(); }}>{aviso.acao.rotulo}</button>
      ) : null}
      <button type="button" className="aviso-fechar" aria-label="Dispensar aviso" onClick={() => dispensar(aviso.id)}><X size={15} /></button>
      {total ? <span className="aviso-tempo" aria-hidden="true" style={{ animationDuration: `${total}ms`, animationPlayState: pausado ? "paused" : "running" }} /> : null}
    </motion.div>
  );
}

/** Pilha de avisos no canto da tela: no máximo 3 de cada vez, o resto espera na fila (aparece como "+N"). */
export default function PilhaAvisos() {
  const fila = useAvisos((s) => s.fila);
  const visiveis = fila.slice(0, MAX_VISIVEIS);
  const espera = fila.length - visiveis.length;
  return (
    <div className="pilha-avisos" aria-label="Avisos">
      <AnimatePresence initial={false}>
        {visiveis.map((a, i) => <Cartao key={a.id} aviso={a} posicao={i} />)}
      </AnimatePresence>
      <AnimatePresence>
        {espera > 0 ? (
          <motion.span key="mais" className="aviso-mais" layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}>
            +{espera} {espera === 1 ? "aviso na fila" : "avisos na fila"}
          </motion.span>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
