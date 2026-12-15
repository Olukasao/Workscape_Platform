import { useMemo, useRef, useState, type FormEvent } from "react";
import L from "leaflet";
import { Activity, Crosshair, RefreshCw, Router as RouterIcon, Search, ShieldAlert, Sparkles, X, Zap } from "lucide-react";
import { clsx } from "clsx";
import { Button } from "../../components/ui/button";
import { Badge, EmptyState, Skeleton } from "../../components/ui/primitives";
import { errorMessage } from "../../services/api";
import { LeafletMap } from "../agenda/LeafletMap";
import { Ficha } from "./SaudeSinal";
import { useSession } from "../../stores/workspace";
import { marcarVisto, useTour } from "../../tour/tour";
import { passosTourMapa, TOUR_MAPA } from "../../tour/passosMapa";
import { haQuanto, tipoRotulo, useMapaRede, useNomesClientes, useQuedasMapa, type EstadoMapa, type PontoMapa } from "../../services/redeOlt";

const COR: Record<EstadoMapa, string> = {
  bom: "#22c55e",
  baixo: "#f5b400",
  critico: "#ef4444",
  alto: "#a855f7",
  sem_leitura: "#94a3b8",
  semEnergia: "#5b6b84",
  loss: "#7f1d1d",
};
const ROTULO: Record<EstadoMapa, string> = {
  bom: "Sinal bom",
  baixo: "Sinal baixo",
  critico: "Sinal crítico",
  alto: "Sinal forte demais",
  sem_leitura: "Sem leitura",
  semEnergia: "Sem energia",
  loss: "LOSS (sem sinal)",
};
// Ordem de desenho: os piores por cima.
const ORDEM: EstadoMapa[] = ["bom", "sem_leitura", "alto", "baixo", "semEnergia", "loss", "critico"];
const LEGENDA: EstadoMapa[] = ["bom", "baixo", "critico", "alto", "sem_leitura", "semEnergia", "loss"];
const COR_QUEDA = "#ff2d55";

/** Enquadra pelos pontos do meio (2% a 98%): uns poucos cadastros com coordenada errada no SGP não levam o mapa para outro estado. */
function enquadrar(lats: number[], lngs: number[]) {
  if (!lats.length) return null;
  const faixa = (v: number[]) => {
    const o = [...v].sort((a, b) => a - b);
    return [o[Math.floor(o.length * 0.02)], o[Math.min(o.length - 1, Math.ceil(o.length * 0.98) - 1)]] as const;
  };
  const [la, lb] = faixa(lats), [ga, gb] = faixa(lngs);
  return L.latLngBounds([la, ga], [lb, gb]);
}

const dbm = (v: number | null) => (v === null ? "—" : `${v.toFixed(1).replace(".", ",")} dBm`);

interface Selecao { contrato: string; idOlt: string; estado: EstadoMapa; rx: number | null; lat: number; lng: number; naQueda?: string }

function Cartao({ s, fechar, abrirFicha }: { s: Selecao; fechar: () => void; abrirFicha: () => void }) {
  const nomes = useNomesClientes([s.contrato]);
  const nome = nomes.data?.[s.contrato];
  return (
    <div className="rmapa-cartao" role="dialog" aria-label="Cliente no mapa">
      <button type="button" className="rmapa-cartao-fechar" aria-label="Fechar" onClick={fechar}><X size={15} /></button>
      <div className="rmapa-cartao-nome">{nome || (nomes.isPending ? "Buscando nome…" : `Contrato ${s.contrato}`)}</div>
      <div className="muted">Contrato {s.contrato}</div>
      <div className="rmapa-cartao-estado">
        <i style={{ background: COR[s.estado] }} /> {ROTULO[s.estado]}{s.rx !== null ? ` · ${dbm(s.rx)}` : ""}
      </div>
      {s.naQueda ? <Badge tone="crit">Na queda: {s.naQueda}</Badge> : null}
      <div className="rmapa-cartao-acoes">
        {s.idOlt ? <Button size="sm" onClick={abrirFicha}><RouterIcon size={14} /> Ficha da ONU</Button> : null}
        <Button
          size="sm"
          variant="ghost"
          onClick={() => void window.desktop?.copyText(s.contrato)}
        >
          Copiar contrato
        </Button>
      </div>
    </div>
  );
}

// Pontinhos fixos do esqueleto (posição em %), só para lembrar um mapa enquanto carrega.
const PONTOS_ESQUELETO = [
  [38, 30], [42, 34], [45, 28], [47, 38], [40, 42], [52, 44], [55, 36], [49, 50], [44, 55], [58, 52],
  [61, 46], [36, 48], [50, 60], [46, 66], [54, 68], [42, 72], [57, 74], [63, 58], [33, 38], [60, 32],
];

/** Mesmo desenho da aba (barra, faixa, mapa e legenda), com brilho correndo, enquanto a primeira leitura chega. */
function EsqueletoMapa() {
  return (
    <div className="rmapa" aria-busy="true" aria-label="Carregando o mapa da rede">
      <div className="rmapa-barra">
        <Skeleton className="rmapa-esq-busca" />
        <Skeleton className="rmapa-esq-chip" />
        <Skeleton className="rmapa-esq-chip" />
        <Skeleton className="rmapa-esq-chip" />
      </div>
      <Skeleton className="rmapa-esq-faixa" />
      <div className="rmapa-area rmapa-esq-mapa" data-tour="rmapa-mapa">
        <Skeleton className="rmapa-esq-fundo" />
        {PONTOS_ESQUELETO.map(([x, y], i) => (
          <span key={i} className="rmapa-esq-ponto" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${(i % 7) * 0.18}s` }} />
        ))}
        <div className="rmapa-esq-texto">Lendo a rede… na primeira vez do dia pode levar alguns segundos.</div>
      </div>
      <div className="rmapa-legenda">
        {Array.from({ length: 7 }, (_, i) => <Skeleton key={i} className="rmapa-esq-pilula" />)}
      </div>
    </div>
  );
}

export default function MapaRede() {
  const q = useMapaRede(true);
  const quedasQ = useQuedasMapa(true);
  const [ocultos, setOcultos] = useState<Set<EstadoMapa>>(() => new Set());
  const [verCtos, setVerCtos] = useState(false);
  const [satelite, setSatelite] = useState(false);
  const [sel, setSel] = useState<Selecao | null>(null);
  const [ficha, setFicha] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [buscaErro, setBuscaErro] = useState("");
  const mapa = useRef<L.Map | null>(null);
  const svg = useMemo(() => L.svg({ padding: 0.3 }), []);
  const usuario = useSession((st) => st.user);
  const iniciarTour = useTour((st) => st.iniciar);
  const verApresentacao = () => {
    if (usuario) marcarVisto(TOUR_MAPA, usuario.id, "convite");
    setSel(null);
    setFicha(null);
    iniciarTour(TOUR_MAPA, passosTourMapa);
  };

  const d = q.data;
  const estados = d?.estados ?? [];
  const quedas = quedasQ.data?.quedas ?? [];
  const naQueda = useMemo(() => {
    const m = new Map<string, string>();
    for (const qd of quedas) for (const p of qd.pontos) m.set(p[3], `${qd.olt} · PON ${qd.slotPon}`);
    return m;
  }, [quedas]);
  const porEstado = useMemo(() => {
    const g = new Map<EstadoMapa, PontoMapa[]>();
    for (const p of d?.pontos ?? []) {
      const e = estados[p[2]];
      if (!e) continue;
      (g.get(e) ?? g.set(e, []).get(e)!).push(p);
    }
    return g;
  }, [d?.pontos, estados]);

  const alternar = (e: EstadoMapa) =>
    setOcultos((s) => {
      const n = new Set(s);
      if (n.has(e)) n.delete(e);
      else n.add(e);
      return n;
    });

  const selecionar = (p: PontoMapa) => {
    const estado = estados[p[2]];
    setSel({ lat: p[0], lng: p[1], estado, contrato: p[3], idOlt: p[4], rx: p[5], naQueda: naQueda.get(p[3]) });
  };

  const procurar = (ev: FormEvent) => {
    ev.preventDefault();
    const t = busca.replace(/\D/g, "");
    if (!t) return;
    const p = (d?.pontos ?? []).find((x) => x[3] === t);
    if (!p) {
      setBuscaErro(d?.contagem && d.clientes ? "Contrato sem localização no SGP ou sem ONU na OLT." : "Contrato não encontrado.");
      return;
    }
    setBuscaErro("");
    selecionar(p);
    mapa.current?.flyTo([p[0], p[1]], 17, { duration: 0.8 });
  };

  if (q.isPending) return <EsqueletoMapa />;
  if (q.isError || !d) {
    return (
      <EmptyState icon={ShieldAlert} tone="warn" title="Não foi possível abrir o mapa" action={<Button onClick={() => q.refetch()}>Tentar de novo</Button>}>
        {errorMessage(q.error)}
      </EmptyState>
    );
  }
  if (!d.configurada) return <EmptyState icon={ShieldAlert} title="OLT Cloud não configurada">O mapa precisa da integração com a OLT Cloud.</EmptyState>;

  const loc = d.localizacao;
  const totalQueda = quedas.reduce((s, x) => s + x.afetados, 0);

  return (
    <div className="rmapa">
      {ficha ? <Ficha id={ficha} voltar={() => setFicha(null)} rotuloVoltar="Voltar ao mapa" /> : null}
      <div className="rmapa-corpo" hidden={!!ficha}>
        <div className="rmapa-barra">
          <form className="rmapa-busca" onSubmit={procurar} data-tour="rmapa-busca">
            <Search size={15} aria-hidden="true" />
            <input
              value={busca}
              onChange={(e) => { setBusca(e.target.value); setBuscaErro(""); }}
              placeholder="Achar contrato no mapa"
              inputMode="numeric"
              aria-label="Número do contrato"
            />
            <Button type="submit" size="sm" variant="soft"><Crosshair size={14} /> Achar</Button>
          </form>
          <label className="rede-mapa-sat" data-tour="rmapa-camadas"><input type="checkbox" checked={verCtos} onChange={(e) => setVerCtos(e.target.checked)} /> CTOs</label>
          <label className="rede-mapa-sat"><input type="checkbox" checked={satelite} onChange={(e) => setSatelite(e.target.checked)} /> Satélite</label>
          <Button variant="ghost" size="sm" data-tour="rmapa-tour" onClick={verApresentacao}>
            <Sparkles size={15} /> Como usar
          </Button>
          <Button variant="ghost" size="sm" onClick={() => { void q.refetch(); void quedasQ.refetch(); }}>
            <RefreshCw size={15} className={clsx((q.isFetching || quedasQ.isFetching) && "girando")} /> Atualizar
          </Button>
        </div>
        {buscaErro ? <p className="rmapa-aviso">{buscaErro}</p> : null}

        {loc?.rodando ? (
          <div className="rmapa-progresso" role="status">
            <Activity size={15} /> Buscando a localização dos clientes no SGP: {loc.feitos} de {loc.total}. Os pontos vão aparecendo sozinhos.
            <div className="rmapa-progresso-barra"><span style={{ width: `${loc.total ? Math.round((loc.feitos / loc.total) * 100) : 0}%` }} /></div>
          </div>
        ) : null}

        {quedas.length ? (
          <div className="rmapa-quedas" role="status" data-tour="rmapa-quedas">
            <Zap size={15} />
            <strong>{quedas.length === 1 ? "1 queda agora" : `${quedas.length} quedas agora`}</strong>
            <span>· {totalQueda} {totalQueda === 1 ? "cliente afetado" : "clientes afetados"}</span>
            <span className="rmapa-quedas-lista">
              {quedas.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  className="rmapa-queda-chip"
                  disabled={!x.pontos.length}
                  title={x.pontos.length ? "Ver no mapa" : "Sem localização dos clientes dessa PON"}
                  onClick={() => {
                    const b = L.latLngBounds(x.pontos.map((p) => [p[0], p[1]] as [number, number]));
                    if (b.isValid()) mapa.current?.flyToBounds(b.pad(0.3), { maxZoom: 16, duration: 0.8 });
                  }}
                >
                  {tipoRotulo(x.tipo)} · {x.olt} {x.slotPon} · {x.afetados} · {haQuanto(x.inicio)}
                </button>
              ))}
            </span>
          </div>
        ) : null}

        <div className="rmapa-area" data-tour="rmapa-mapa">
          <LeafletMap
            className="rmapa-mapa"
            satelite={satelite}
            fitKey={d.pontos?.length ? "rede" : undefined}
            deps={[porEstado, ocultos, verCtos, quedas, d.ctos]}
            draw={(layer, m) => {
              mapa.current = m;
              const lats: number[] = [], lngs: number[] = [];
              if (verCtos) {
                for (const c of d.ctos ?? []) {
                  L.circleMarker([c[0], c[1]], { radius: 2.5, color: "#3b4a63", weight: 1, fillColor: "#cbd5e1", fillOpacity: 0.9, interactive: false }).addTo(layer);
                }
              }
              for (const e of ORDEM) {
                if (ocultos.has(e)) continue;
                for (const p of porEstado.get(e) ?? []) {
                  L.circleMarker([p[0], p[1]], { radius: e === "bom" ? 3.5 : 5, color: "#0b1226", weight: 0.8, fillColor: COR[e], fillOpacity: 0.9 })
                    .on("click", () => selecionar(p))
                    .addTo(layer);
                  lats.push(p[0]);
                  lngs.push(p[1]);
                }
              }
              // Quedas ao vivo: anel pulsando (SVG, para a animação do CSS funcionar).
              for (const qd of quedas) {
                for (const p of qd.pontos) {
                  L.circleMarker([p[0], p[1]], { renderer: svg, radius: 9, color: COR_QUEDA, weight: 2.5, fill: false, className: "rmapa-pulso", interactive: false }).addTo(layer);
                }
              }
              return enquadrar(lats, lngs);
            }}
          />
          {sel ? (
            <Cartao
              s={sel}
              fechar={() => setSel(null)}
              abrirFicha={() => setFicha(sel.idOlt)}
            />
          ) : null}
        </div>

        <div className="rmapa-legenda" aria-label="Filtrar por estado" data-tour="rmapa-legenda">
          {LEGENDA.map((e) => (
            <button
              key={e}
              type="button"
              className={clsx("rmapa-filtro", ocultos.has(e) && "desligado")}
              aria-pressed={!ocultos.has(e)}
              onClick={() => alternar(e)}
              title={ocultos.has(e) ? "Mostrar no mapa" : "Esconder do mapa"}
            >
              <i style={{ background: COR[e] }} /> {ROTULO[e]} <strong>{(d.contagem?.[e] ?? 0).toLocaleString("pt-BR")}</strong>
            </button>
          ))}
          {quedas.length ? <span className="rmapa-filtro estatico"><i className="anel" /> Queda agora</span> : null}
        </div>
        <p className="muted rmapa-rodape">
          {(d.pontos?.length ?? 0).toLocaleString("pt-BR")} de {(d.clientes ?? 0).toLocaleString("pt-BR")} clientes no mapa
          {d.semLocal ? ` · ${d.semLocal.toLocaleString("pt-BR")} sem localização no SGP${loc?.rodando ? " (ainda lendo)" : ""}` : ""}
          {` · sinal crítico a partir de ${d.limite ?? -27} dBm · atualizado ${haQuanto(d.atualizadoEm ?? null)}`}
        </p>
      </div>
    </div>
  );
}
