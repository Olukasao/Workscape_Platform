import { useEffect, useState } from "react";
import { usePreferences } from "../../stores/workspace";
import { epocaDeNatal } from "./periodo";

const PRIMEIRA = 2_500; // logo depois de abrir a Início
const INTERVALO = 45_000; // depois, de tempos em tempos
const VOO = 16_000; // duração de uma travessia (igual ao CSS)

function Rena({ x, lider }: { x: number; lider?: boolean }) {
  return (
    <g transform={`translate(${x} 0)`} className="natal-rena">
      {/* pernas de trás e da frente (galopam em tempos alternados) */}
      <g className="natal-pernas a"><path d="M14 52 l-6 20 M20 52 l-2 21" /></g>
      <g className="natal-pernas b"><path d="M44 52 l6 20 M50 50 l9 18" /></g>
      <ellipse cx="32" cy="44" rx="25" ry="12" fill="#9a6235" />
      <ellipse cx="32" cy="48" rx="17" ry="6" fill="#c08a58" opacity=".55" />
      <path d="M8 40 q-8 -4 -10 2 q4 2 10 2z" fill="#f2e6d4" />
      {/* pescoço e cabeça */}
      <path d="M50 38 q8 -14 12 -22 l9 4 q-4 12 -11 22z" fill="#9a6235" />
      <ellipse cx="72" cy="18" rx="11" ry="7.5" fill="#9a6235" />
      <ellipse cx="66" cy="11" rx="3" ry="5" fill="#7a4a24" transform="rotate(-30 66 11)" />
      <circle cx="74" cy="16" r="1.6" fill="#1c1209" />
      {/* galhada */}
      <path className="natal-galhada" d="M66 9 q-4 -12 -14 -16 M60 -2 q-6 -2 -9 4 M66 9 q2 -12 10 -18 M73 -4 q5 -1 6 5" />
      {/* focinho: a primeira rena é o Rudolph */}
      {lider ? <circle cx="83" cy="20" r="4.2" className="natal-nariz" /> : <circle cx="82" cy="20" r="2.6" fill="#3b2412" />}
      {/* coleira com sininho */}
      <path d="M58 32 q6 3 12 -2" stroke="#c8202f" strokeWidth="3.4" fill="none" strokeLinecap="round" />
      <circle cx="64" cy="35" r="2.6" fill="#f5c542" />
    </g>
  );
}

/** O desenho do trenó com o Papai Noel e as três renas (a da frente é o Rudolph). */
export function Treno() {
  return (
    <svg className="natal-treno" viewBox="-60 -30 560 130" width="560" height="130">
      {/* rastro de estrelinhas */}
      <g className="natal-rastro">
        {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={-10 - i * 9} cy={58 + (i % 2 ? 6 : -4)} r={2.2 - i * 0.25} style={{ animationDelay: `${i * 0.12}s` }} />)}
      </g>
      {/* trenó com o Papai Noel e o saco de presentes */}
      <g className="natal-balanco">
        <path d="M6 30 q-8 -30 18 -28 l20 2 q-10 8 -8 20z" fill="#7b4a1f" />
        <circle cx="16" cy="6" r="4" fill="#2bb673" /><circle cx="28" cy="0" r="4" fill="#f5c542" />
        <g>
          <circle cx="58" cy="20" r="15" fill="#d42a35" />
          <circle cx="60" cy="0" r="9" fill="#f6d2b8" />
          <path d="M51 2 q9 16 18 0 q-2 12 -9 13 q-7 -1 -9 -13z" fill="#ffffff" />
          <path d="M50 -3 q8 -16 22 -2 q-3 -10 -14 -12 q-6 3 -8 14z" fill="#d42a35" />
          <path d="M49 -3 h24" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
          <circle cx="73" cy="-12" r="3.4" fill="#fff" />
          <circle cx="63" cy="-1" r="1.2" fill="#1c1209" />
          <path d="M70 18 l28 14" stroke="#d42a35" strokeWidth="5" strokeLinecap="round" />
        </g>
        <path d="M0 26 h96 q14 0 16 -14 l6 2 q-2 26 -24 26 h-78 q-14 0 -16 -14z" fill="#c8202f" />
        <path d="M8 34 h84" stroke="#f5c542" strokeWidth="2.4" />
        <path d="M-6 56 h110 q14 0 16 -10" stroke="#f5c542" strokeWidth="3.4" fill="none" strokeLinecap="round" />
        <path d="M16 40 v16 M80 40 v16" stroke="#f5c542" strokeWidth="2.6" />
      </g>
      {/* rédeas ligando o trenó às renas */}
      <path className="natal-redea" d="M104 32 Q170 48 230 34 T344 34 T458 32" />
      <Rena x={150} />
      <Rena x={262} />
      <Rena x={374} lider />
    </svg>
  );
}

/** Papai Noel com o trenó e as renas atravessando o topo da Início de vez em quando. */
export default function Renas() {
  const ligado = usePreferences((s) => s.natal) && epocaDeNatal();
  const [voo, setVoo] = useState(0); // muda a chave a cada travessia para reiniciar a animação

  useEffect(() => {
    if (!ligado || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let t = window.setTimeout(function passar() {
      if (!document.hidden) setVoo((n) => n + 1);
      t = window.setTimeout(passar, INTERVALO);
    }, PRIMEIRA);
    return () => window.clearTimeout(t);
  }, [ligado]);

  useEffect(() => {
    if (!voo) return;
    const t = window.setTimeout(() => setVoo((n) => (n === voo ? -n : n)), VOO + 200);
    return () => window.clearTimeout(t);
  }, [voo]);

  if (!ligado || voo <= 0) return null;
  return (
    <div className="natal-ceu" aria-hidden="true">
      <div key={voo} className="natal-voo">
        <Treno />
      </div>
    </div>
  );
}
