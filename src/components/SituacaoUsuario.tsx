import { useEffect, useRef, useState } from "react";
import { Check, ChevronUp, CircleDot } from "lucide-react";
import { useMudarSituacao, useSituacoes } from "../services/situacao";
import { useSession } from "../stores/workspace";

const DURACOES: [string, number][] = [["30 min", 30], ["1 hora", 60], ["2 horas", 120], ["Até eu mudar", 0]];
const ATE_HORA = -1; // escolha "Até às HH:MM"

/** Minutos de agora até a hora escolhida (hoje; se já passou, amanhã). Máximo 12 h, como no servidor. */
function minutosAte(hora: string) {
  const [h, m] = hora.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 60;
  const alvo = new Date();
  alvo.setHours(h, m, 0, 0);
  if (alvo.getTime() <= Date.now()) alvo.setDate(alvo.getDate() + 1);
  return Math.min(12 * 60, Math.max(1, Math.round((alvo.getTime() - Date.now()) / 60000)));
}

/** Menu da barra lateral: a pessoa diz o que está fazendo (almoço, visita…) e os colegas veem no chat e nos ramais. */
export default function SituacaoUsuario() {
  const user = useSession((s) => s.user);
  const { opcoes, mapa, rotuloDe } = useSituacoes();
  const mudar = useMudarSituacao();
  const [aberto, setAberto] = useState(false);
  const [minutos, setMinutos] = useState(60);
  const [hora, setHora] = useState("13:00");
  const [recado, setRecado] = useState("");
  const [responder, setResponder] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  // O menu abre ao lado do botão, por cima de tudo (a barra lateral recolhida cortava o menu).
  const [pos, setPos] = useState<{ left: number; bottom: number } | null>(null);
  const abrirFechar = () => {
    const r = botao.current?.getBoundingClientRect();
    if (r) setPos({ left: Math.round(r.left), bottom: Math.round(window.innerHeight - r.top + 6) });
    setAberto((v) => !v);
  };
  const minha = user ? mapa.get(user.id) : undefined;
  useEffect(() => {
    if (!aberto) return;
    // Ao abrir, começa com o recado e a resposta automática que já estão valendo.
    setRecado(minha?.recado ?? "");
    setResponder(Boolean(minha?.responder));
    const fora = (e: PointerEvent) => { if (!raiz.current?.contains(e.target as Node)) setAberto(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setAberto(false); };
    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", fora); document.removeEventListener("keydown", esc); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto]);
  if (!user || !Object.keys(opcoes).length) return null;
  const atual = minha?.situacao ?? null;
  const rotulo = rotuloDe(user.id) || "Disponível";
  const escolher = (situacao: string | null) => {
    mudar.mutate(situacao
      ? { situacao, minutos: minutos === ATE_HORA ? minutosAte(hora) : minutos, recado: recado.trim(), responder }
      : { situacao: null });
    setAberto(false);
  };
  return (
    <div className="situacao" ref={raiz}>
      <button ref={botao} type="button" className="situacao-botao" data-tip={`Situação: ${rotulo}`} aria-haspopup="menu" aria-expanded={aberto} onClick={abrirFechar}>
        <CircleDot size={15} aria-hidden="true" data-ativa={atual ? "1" : undefined} />
        <span className="nav-text">{rotulo}</span>
        <ChevronUp size={14} aria-hidden="true" className="nav-text" />
      </button>
      {aberto ? (
        <div className="situacao-menu" role="menu" aria-label="Minha situação" style={pos ? { position: "fixed", left: Math.max(8, pos.left), right: "auto", bottom: pos.bottom, zIndex: 300 } : undefined}>
          <button type="button" role="menuitemradio" aria-checked={!atual || atual === "ligacao"} onClick={() => escolher(null)}>Disponível {!atual ? <Check size={14} aria-hidden="true" /> : null}</button>
          {Object.entries(opcoes).map(([id, nome]) => (
            <button type="button" key={id} role="menuitemradio" aria-checked={atual === id} onClick={() => escolher(id)}>{nome} {atual === id ? <Check size={14} aria-hidden="true" /> : null}</button>
          ))}
          <div className="situacao-duracao" role="group" aria-label="Por quanto tempo">
            {DURACOES.map(([nome, m]) => (
              <button type="button" key={m} aria-pressed={minutos === m} onClick={() => setMinutos(m)}>{nome}</button>
            ))}
          </div>
          <label className="situacao-ate">
            <input type="radio" name="situacao-ate" checked={minutos === ATE_HORA} onChange={() => setMinutos(ATE_HORA)} />
            Até às
            <input type="time" value={hora} onChange={(e) => { setHora(e.target.value); setMinutos(ATE_HORA); }} aria-label="Hora de volta" />
          </label>
          <input
            className="situacao-recado"
            type="text"
            maxLength={140}
            placeholder="Recado (opcional), ex.: Volto às 13h"
            value={recado}
            onChange={(e) => setRecado(e.target.value)}
            onKeyDown={(e) => e.stopPropagation()}
            aria-label="Recado"
          />
          <label className="situacao-responder">
            <input type="checkbox" checked={responder} onChange={(e) => setResponder(e.target.checked)} />
            <span>Responder automaticamente quem me mandar mensagem</span>
          </label>
          <small>Escolha a situação acima para aplicar. Em ligação aparece sozinho enquanto você está no telefone.</small>
        </div>
      ) : null}
    </div>
  );
}
