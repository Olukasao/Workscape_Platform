import { useEffect, useMemo, useState } from "react";
import L from "leaflet";
import { useNavigate } from "react-router-dom";
import { ChevronDown, ChevronUp, MapPinned, X, Zap, Cable } from "lucide-react";
import { LeafletMap, escapeHtml } from "../modules/agenda/LeafletMap";
import { leituraQueda, useFocoMapaRede, useQuedasMassa, useRompimento, type QuedaMassa } from "../services/redeOlt";
import "../styles/queda-massa.css";

const COR = { energia: "#ffb020", loss: "#ff4d55" } as const;

const desde = (iso: string, agora: number) => {
  const min = Math.max(0, Math.round((agora - Date.parse(iso)) / 60000));
  if (!Number.isFinite(min)) return "";
  return min < 1 ? "agora" : min < 60 ? `há ${min} min` : `há ${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")} min`;
};
const hora = (iso: string) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

/** Dispensada volta a aparecer se a queda crescer bastante (mais 50% e pelo menos 3 clientes). */
const voltaAAparecer = (q: QuedaMassa, vistos: number | undefined) => vistos === undefined || q.afetados >= Math.max(vistos + 3, Math.ceil(vistos * 1.5));

export function MiniMapa({ q }: { q: QuedaMassa }) {
  return (
    <LeafletMap
      className="qm-mapa"
      fitKey={`${q.id}|${q.pontos.length}`}
      deps={[q]}
      draw={(layer) => {
        const bounds = L.latLngBounds([]);
        // Enquadra pelo miolo da queda: cadastro com coordenada errada (longe dos demais) aparece, mas não abre o zoom.
        const mediana = (v: number[]) => { const o = [...v].sort((x, y) => x - y); return o[Math.floor(o.length / 2)] ?? 0; };
        const meio: [number, number] = [mediana(q.pontos.map((p) => p[0])), mediana(q.pontos.map((p) => p[1]))];
        const perto = (lat: number, lng: number) => L.latLng(lat, lng).distanceTo(meio) <= 2500;
        if (q.cto) {
          L.circleMarker([q.cto[0], q.cto[1]], { radius: 6, color: "#8aa0b8", weight: 2, fillColor: "#0b1226", fillOpacity: 0.9 })
            .bindTooltip(`CTO ${escapeHtml(q.cto[2] || "")}`)
            .addTo(layer);
          if (!q.pontos.length || perto(q.cto[0], q.cto[1])) bounds.extend([q.cto[0], q.cto[1]]);
        }
        for (const [lat, lng, energia] of q.pontos) {
          L.circleMarker([lat, lng], { radius: 6, color: "#0b1226", weight: 1.5, fillColor: energia ? COR.energia : COR.loss, fillOpacity: 0.92 })
            .bindTooltip(energia ? "Sem energia" : "LOSS (perda de sinal)")
            .addTo(layer);
          if (perto(lat, lng)) bounds.extend([lat, lng]);
        }
        if (bounds.isValid()) return bounds.pad(0.35);
        return null;
      }}
    />
  );
}

/** Por onde o técnico deve começar. Sem resposta útil, não ocupa espaço no aviso. */
function ComecarPor({ olt, slotPon, desde: inicio }: { olt: string; slotPon: string; desde: string }) {
  const leitura = useRompimento(olt, slotPon, inicio).data?.leitura;
  if (!leitura || leitura.tipo === "sem_queda" || leitura.tipo === "inconclusivo") return null;
  return <p className="qm-comecar"><strong>Por onde começar</strong> {leitura.texto}</p>;
}

/**
 * Aviso de queda em massa: várias ONUs da mesma caixa (CTO) ou do mesmo bairro caíram juntas.
 * Fica no canto da tela com o mapa da área e o número de clientes fora, até alguém dispensar.
 * Só para quem acompanha a Rede (o servidor confere a permissão).
 */
export default function QuedaMassaAviso({ ativo }: { ativo: boolean }) {
  const q = useQuedasMassa(ativo);
  const navigate = useNavigate();
  const focar = useFocoMapaRede((s) => s.focar);
  const [dispensadas, setDispensadas] = useState<Record<string, number>>({});
  const [selecionada, setSelecionada] = useState<string | null>(null);
  const [recolhido, setRecolhido] = useState(false);
  const [agora, setAgora] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setAgora(Date.now()), 30000);
    return () => window.clearInterval(t);
  }, []);

  const visiveis = useMemo(() => (q.data?.quedas ?? []).filter((x) => voltaAAparecer(x, dispensadas[x.id])), [q.data, dispensadas]);
  // Esquece o que já normalizou (se voltar a cair, aparece de novo).
  useEffect(() => {
    const ativas = new Set((q.data?.quedas ?? []).map((x) => x.id));
    setDispensadas((d) => {
      const nd = Object.fromEntries(Object.entries(d).filter(([id]) => ativas.has(id)));
      return Object.keys(nd).length === Object.keys(d).length ? d : nd;
    });
  }, [q.data]);
  // Queda nova abre o aviso de novo, mesmo recolhido.
  const ids = visiveis.map((x) => x.id).join("|");
  useEffect(() => { if (ids) setRecolhido(false); }, [ids]);

  if (!ativo || !visiveis.length) return null;
  const atual = visiveis.find((x) => x.id === selecionada) ?? visiveis[0];
  const totalFora = visiveis.reduce((s, x) => s + x.afetados, 0);
  const Icone = atual.leitura === "energia" ? Zap : Cable;

  if (recolhido) {
    return (
      <button type="button" className="qm-pilula" onClick={() => setRecolhido(false)} aria-label="Abrir aviso de queda em massa">
        <span className="qm-pulso" aria-hidden="true" />
        Queda em massa · {totalFora} {totalFora === 1 ? "cliente" : "clientes"} fora
        <ChevronUp size={14} aria-hidden="true" />
      </button>
    );
  }

  return (
    <section className="qm-aviso" role="alert" aria-label="Queda em massa">
      <header className="qm-topo">
        <span className="qm-pulso" aria-hidden="true" />
        <strong>Queda em massa</strong>
        <span className="qm-sub">{visiveis.length === 1 ? (atual.tipo === "cto" ? "na caixa" : "no bairro") : `${visiveis.length} áreas`}</span>
        <button type="button" className="qm-icone" onClick={() => setRecolhido(true)} aria-label="Recolher" title="Recolher"><ChevronDown size={15} /></button>
      </header>

      {visiveis.length > 1 ? (
        <div className="qm-abas" role="tablist">
          {visiveis.slice(0, 6).map((x) => (
            <button key={x.id} type="button" role="tab" aria-selected={x.id === atual.id} className={x.id === atual.id ? "on" : ""} onClick={() => setSelecionada(x.id)}>
              {x.tipo === "cto" ? x.nome.replace(/ · .*/, "") : x.nome} <b>{x.afetados}</b>
            </button>
          ))}
        </div>
      ) : null}

      <div className="qm-corpo">
        <h3>{atual.nome}</h3>
        <p className="qm-numero">
          <b>{atual.afetados}</b>{atual.total ? <> de {atual.total}</> : null} {atual.afetados === 1 ? "cliente fora do ar" : "clientes fora do ar"}
        </p>
        <p className={`qm-leitura ${atual.leitura}`}><Icone size={14} aria-hidden="true" /> {leituraQueda(atual)}</p>
        <p className="qm-detalhe">
          Caiu às {hora(atual.inicio)} ({desde(atual.inicio, agora)})
          {atual.pon ? <> · {atual.pon.olt} · PON {atual.pon.slotPon}</> : null}
          {atual.pico > atual.afetados ? <> · chegou a {atual.pico}</> : null}
        </p>
        {atual.pon && atual.leitura !== "energia" ? <ComecarPor olt={atual.pon.olt} slotPon={atual.pon.slotPon} desde={atual.inicio} /> : null}
        {/* O mapa da agenda é absoluto: a altura fica na área em volta. */}
        {atual.pontos.length ? <div className="qm-mapa-area"><MiniMapa q={atual} /></div> : <p className="qm-detalhe">Sem localização cadastrada para mostrar no mapa.</p>}
        <p className="qm-site">Os clientes afetados já veem "instabilidade na sua região" na Central e no app.</p>
      </div>

      <footer className="qm-acoes">
        <button
          type="button"
          className="qm-botao principal"
          disabled={!atual.centro}
          onClick={() => {
            if (atual.centro) focar(atual.centro[0], atual.centro[1]);
            navigate("/rede");
          }}
        >
          <MapPinned size={15} aria-hidden="true" /> Ver no Mapa da Rede
        </button>
        <button type="button" className="qm-botao" onClick={() => setDispensadas((d) => ({ ...d, [atual.id]: atual.afetados }))}>
          <X size={15} aria-hidden="true" /> Dispensar
        </button>
      </footer>
    </section>
  );
}
