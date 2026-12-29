import { Thermometer } from "lucide-react";
import { Badge } from "../../components/ui/primitives";
import { useSituacaoZabbix } from "../../services/redeOlt";

/** Temperatura de cada POP comparada com o normal dele neste horário. Some se o servidor não tem leitura recente do Zabbix. */
export default function TemperaturaPops() {
  const pops = useSituacaoZabbix().data?.pops ?? [];
  if (!pops.length) return null;
  return (
    <section className="pops-temperatura" aria-label="Temperatura dos POPs">
      <strong><Thermometer size={15} aria-hidden="true" /> Temperatura dos POPs</strong>
      {pops.map((p) => (
        <span key={p.pop} title={`Sensor mais quente: ${p.temperatura} °C, normal neste horário ${p.normal} °C. ${p.sensores} ${p.sensores === 1 ? "sensor" : "sensores"}.`}>
          <Badge tone={p.nivel === "critico" ? "crit" : p.nivel === "alerta" ? "warn" : "neutral"}>
            {p.pop} {p.temperatura} °C{p.acima >= 3 ? ` (${Math.round(p.acima)} acima do normal)` : ""}
          </Badge>
        </span>
      ))}
    </section>
  );
}
