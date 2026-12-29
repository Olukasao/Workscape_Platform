import { useState } from "react";
import L from "leaflet";
import { Clipboard, Route } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Badge, type Tone } from "../../components/ui/primitives";
import { copiarTexto } from "../../services/copiar";
import { useRompimento, type CaixaPon } from "../../services/redeOlt";
import { nomeCaixa as nome, textoParaTecnico } from "./rompimentoTexto";
import { LeafletMap, escapeHtml } from "../agenda/LeafletMap";

const COR = { fora: "#ff4d55", parte: "#ffb020", funcionando: "#2fbf71" } as const;
const ROTULO = { fora: "Fora", parte: "Parte fora", funcionando: "Funcionando" } as const;
const TOM: Record<CaixaPon["estado"], Tone> = { fora: "crit", parte: "warn", funcionando: "ok" };
const kmTexto = (m: number | null) => (m ? `${(m / 1000).toFixed(1).replace(".", ",")} km` : "—");

/** Queda de uma PON: caixas atingidas, as que seguem funcionando e por onde o técnico deve começar. */
export default function OndeRompeu({ olt, slotPon, desde }: { olt: string; slotPon: string; desde: string | null }) {
  const q = useRompimento(olt, slotPon, desde);
  const [copiado, setCopiado] = useState<boolean | null>(null);
  if (q.isLoading) return <p className="rompeu muted">Comparando as caixas desta PON…</p>;
  if (q.isError) return <p className="rompeu muted">Não foi possível comparar as caixas desta PON agora.</p>;
  const r = q.data;
  if (!r?.leitura) return null;
  const caixas = r.caixas ?? [], noMapa = caixas.filter((c) => c.pos), sugeridas = new Set([r.leitura.comecar, ...(r.leitura.entre ?? [])]);
  return (
    <section className="rompeu" aria-label="Onde deve estar o rompimento">
      <div className="rompeu-topo">
        <strong><Route size={15} aria-hidden="true" /> Por onde começar</strong>
        {caixas.length ? (
          <Button variant="ghost" size="sm" onClick={async () => { setCopiado(await copiarTexto(textoParaTecnico(olt, slotPon, r))); setTimeout(() => setCopiado(null), 2500); }}>
            <Clipboard size={14} /> {copiado === null ? "Copiar para o técnico" : copiado ? "Copiado" : "Não foi possível copiar"}
          </Button>
        ) : null}
      </div>
      <p className="rompeu-leitura">{r.leitura.texto}</p>
      {noMapa.length ? (
        <div className="rompeu-mapa">
        <LeafletMap
          fitKey={`${olt}|${slotPon}|${noMapa.length}`}
          deps={[r]}
          draw={(layer) => {
            const bounds = L.latLngBounds([]);
            for (const c of noMapa) {
              L.circleMarker(c.pos!, { radius: sugeridas.has(c.caixa) ? 13 : 10, color: sugeridas.has(c.caixa) ? "#0b1226" : "#ffffff", weight: sugeridas.has(c.caixa) ? 3 : 1.5, fillColor: COR[c.estado], fillOpacity: 0.95 })
                .bindTooltip(String(c.caixa).padStart(2, "0"), { permanent: true, direction: "center", className: "rompeu-numero" })
                .bindPopup(`<strong>${escapeHtml(nome(c.caixa))}: ${escapeHtml(ROTULO[c.estado].toLowerCase())}</strong><br>${c.fora} fora, ${c.online} no ar${c.local ? `<br>${escapeHtml(c.local)}` : ""}`)
                .addTo(layer);
              bounds.extend(c.pos!);
            }
            return bounds.isValid() ? bounds.pad(0.25) : null;
          }}
        />
        </div>
      ) : null}
      {caixas.length ? (
        <>
          <div className="rede-mapa-legenda" aria-label="Legenda do mapa">
            {(["fora", "parte", "funcionando"] as const).map((e) => <span key={e}><i style={{ background: COR[e] }} /> {ROTULO[e]} ({caixas.filter((c) => c.estado === e).length})</span>)}
          </div>
          <table className="rede-tabela">
            <thead><tr><th>Caixa</th><th>Situação</th><th>Clientes fora</th><th>No ar</th><th>Fibra até a OLT</th><th>Local no cadastro</th></tr></thead>
            <tbody>
              {caixas.map((c) => (
                <tr key={c.caixa}>
                  <td>{nome(c.caixa)}</td><td><Badge tone={TOM[c.estado]}>{ROTULO[c.estado]}</Badge></td><td>{c.fora}{c.semEnergia ? ` (${c.semEnergia} sem energia)` : ""}</td><td>{c.online}</td><td>{kmTexto(c.distancia)}</td><td>{c.local || "—"}{c.pos ? "" : " (fora do mapa)"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : null}
      <p className="muted rede-nota">
        É uma estimativa: a caixa vem do apelido da ONU, e o ponto no mapa é o meio das casas dos clientes, não a caixa em si.
        {r.semCaixa ? ` ${r.semCaixa} ${r.semCaixa === 1 ? "ONU está" : "ONUs estão"} sem número de caixa no cadastro.` : ""}
      </p>
    </section>
  );
}
