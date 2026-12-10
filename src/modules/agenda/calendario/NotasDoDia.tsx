import "../../../styles/calendario.css";
import { useEffect } from "react";
import { NotebookPen, Pin } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { socket } from "../../../services/socket";
import { estaApagada, useCalendarioStatus, useDia, type NotaAtiva } from "./api";
import TextoNota from "./TextoNota";

/**
 * "Notas do dia" na Agenda Manutenção/Instalação: uma faixa discreta com as anotações do
 * calendário colaborativo para a data aberta. Só aparece com a chave ligada e se houver notas.
 */
export default function NotasDoDia({ date, active, onAbrir }: { date: string; active: boolean; onAbrir: () => void }) {
  const status = useCalendarioStatus();
  const ligado = !!status.data?.enabled;
  const dia = useDia(date, active && ligado);
  if (!ligado || !dia.data) return null;
  const notas = dia.data.filter((n): n is NotaAtiva => !estaApagada(n));
  if (!notas.length) return null;
  const urgentes = notas.filter((n) => n.prioridade === "urgente").length;
  return (
    <aside className={`cal-faixa${urgentes ? " tem-urgente" : ""}`} aria-label="Notas do dia">
      <span className="cal-faixa-rotulo"><NotebookPen size={14} /> Notas do dia</span>
      <ul>
        {notas.slice(0, 3).map((n) => (
          <li key={n.id} className={`is-${n.prioridade}`}>
            {n.fixada ? <Pin size={11} aria-label="Fixada" /> : null}
            <b>{n.autor.nome.split(" ")[0]}:</b> <TextoNota texto={n.conteudo} curto />
          </li>
        ))}
      </ul>
      <button type="button" onClick={onAbrir}>
        {notas.length > 3 ? `Ver todas (${notas.length})` : "Abrir no calendário"}
      </button>
    </aside>
  );
}

/** Avisos de menção, comentário e lembrete (notificação do Windows, como os demais avisos do app). */
export function AvisosCalendario() {
  const status = useCalendarioStatus();
  const navigate = useNavigate();
  const ligado = !!status.data?.enabled;
  useEffect(() => {
    if (!ligado) return;
    const s = socket;
    const alvo = (data: string) => `/agenda?aba=calendario&data=${data}`;
    const avisar = (title: string, body: string, data: string, tone: "info" | "warn" | "crit" = "info") => {
      if (window.desktop) void window.desktop.notify({ title, body, target: alvo(data), context: "Calendário da equipe", kind: "system", size: "grande", tone });
      else if ("Notification" in window && Notification.permission === "granted") {
        const n = new Notification(title, { body });
        n.onclick = () => navigate(alvo(data));
      }
    };
    const dataBR = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
    const mencao = (e: { data: string; por: { nome: string } }) => avisar(`${e.por.nome} mencionou você`, `Anotação do dia ${dataBR(e.data)} no calendário da equipe.`, e.data);
    const comentario = (e: { data: string; por: { nome: string } }) => avisar(`${e.por.nome} comentou sua anotação`, `Dia ${dataBR(e.data)} no calendário da equipe.`, e.data);
    const lembrete = (e: { data: string; resumo: string; prioridade: string }) => avisar("Lembrete do calendário", e.resumo, e.data, e.prioridade === "urgente" ? "crit" : "warn");
    s.on("calendario:mencao", mencao);
    s.on("calendario:comentario", comentario);
    s.on("calendario:lembrete", lembrete);
    return () => { s.off("calendario:mencao", mencao); s.off("calendario:comentario", comentario); s.off("calendario:lembrete", lembrete); };
  }, [ligado, navigate]);
  return null;
}
