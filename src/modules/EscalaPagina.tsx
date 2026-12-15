import { CalendarClock } from "lucide-react";
import { PageHeader } from "../components/ui/primitives";
import Escalas from "./agenda/escalas/Escalas";

/** Página própria das Escalas (atalho na barra lateral, logo abaixo da Agenda). */
export default function EscalaPagina() {
  return (
    <div className="esc-pagina">
      <PageHeader icon={CalendarClock} title="Escala" description="Quem trabalha e quem folga: NOC e técnicos de rua, por dia da semana." />
      <Escalas active />
    </div>
  );
}
