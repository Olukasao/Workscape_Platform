import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import L from "leaflet";
import { Activity, CalendarCheck, Contact, Crosshair, MapPinned, RefreshCw, Router as RouterIcon, Search, ShieldAlert, Sparkles, Spline, X, Zap } from "lucide-react";
import { clsx } from "clsx";
import { Button } from "../../components/ui/button";
import { Badge, EmptyState, Skeleton } from "../../components/ui/primitives";
import { errorMessage } from "../../services/api";
import { LeafletMap, escapeHtml, pin } from "../agenda/LeafletMap";
import { today, useAgendaFeed } from "../../services/agenda";
import { clientesPerto, coresDosTecnicos, ctoMaisProxima, distanciaM, ctosMaisProximas, montarGrade, partesPon, passaNoFiltro, SEM_FILTRO, visitasDoDia, type FiltroRede } from "./mapaLogica";
import { Ficha } from "./SaudeSinal";
import { abrirFichaCliente } from "../../services/clienteLigacao";
import { useSession } from "../../stores/workspace";
import { marcarVisto, useTour } from "../../tour/tour";
import { passosTourMapa, TOUR_MAPA } from "../../tour/passosMapa";
import AvisoSemColeta from "./AvisoSemColeta";
import { buscarEnderecoMapa, haQuanto, tipoRotulo, useMapaRede, useNomesClientes, useQuedasMapa, type CtoTupla, type EnderecoEncontrado, type EstadoMapa, type PontoMapa, useFocoMapaRede } from "../../services/redeOlt";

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

interface Selecao { contrato: string; idOlt: string; estado: EstadoMapa; rx: number | null; ultimaLeitura?: string | null; lat: number; lng: number; naQueda?: string; pon?: string; bairro?: string; cto?: { nome: string; metros: number; registrada: boolean } }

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
      {s.estado === "sem_leitura" && s.ultimaLeitura !== undefined ? (
        <div className="muted">{s.ultimaLeitura ? `Última leitura de sinal: ${new Date(s.ultimaLeitura).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}` : "A OLT Cloud nunca leu o sinal dessa ONU"}</div>
      ) : null}
      {s.pon || s.bairro ? <div className="muted">{[s.bairro, s.pon].filter(Boolean).join(" · ")}</div> : null}
      {s.cto ? (
        <div className="muted" title={s.cto.registrada ? "A OLT tem essa ligação registrada" : "Estimada pela distância: a OLT não registra a CTO desse cliente"}>
          CTO {s.cto.nome || "próxima"} · {Math.round(s.cto.metros)} m {s.cto.registrada ? "(registrada)" : "(estimada)"}
        </div>
      ) : null}
      {s.naQueda ? <Badge tone="crit">Na queda: {s.naQueda}</Badge> : null}
      <div className="rmapa-cartao-acoes">
        {s.idOlt ? <Button size="sm" onClick={abrirFicha}><RouterIcon size={14} /> Ficha da ONU</Button> : null}
        {window.desktop?.fichaAbrir ? <Button size="sm" variant="soft" onClick={() => abrirFichaCliente(s.contrato)}><Contact size={14} /> Ficha do cliente</Button> : null}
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

const nomeCto = (c: CtoTupla) => c[4] || "sem nome";

function veredito(metros: number) {
  if (metros <= 120) return { tom: "ok" as const, texto: "Dentro do alcance da rede" };
  if (metros <= 250) return { tom: "warn" as const, texto: "Dá para atender, com mais cabo" };
  return { tom: "crit" as const, texto: "Longe da rede" };
}

/** Viabilidade: endereço ou clique no mapa -> CTOs mais próximas, distância e portas. */
function PainelViabilidade({ ponto, ctos, pontos, aoEscolher, fechar }: {
  ponto: [number, number] | null;
  ctos: CtoTupla[];
  pontos: PontoMapa[];
  aoEscolher: (lat: number, lng: number) => void;
  fechar: () => void;
}) {
  const [texto, setTexto] = useState("");
  const [achados, setAchados] = useState<EnderecoEncontrado[]>([]);
  const [erro, setErro] = useState("");
  const [buscando, setBuscando] = useState(false);
  const proximas = useMemo(() => (ponto ? ctosMaisProximas(ctos, ponto, 3) : []), [ctos, ponto]);
  const buscar = async (ev: FormEvent) => {
    ev.preventDefault();
    if (texto.trim().length < 4) return;
    setBuscando(true);
    setErro("");
    try {
      const r = await buscarEnderecoMapa(texto);
      setAchados(r);
      if (!r.length) setErro("Endereço não encontrado. Tente com rua, número e cidade, ou clique no mapa.");
      else if (r.length === 1) aoEscolher(r[0].lat, r[0].lng);
    } catch (e) {
      setErro(errorMessage(e));
    } finally {
      setBuscando(false);
    }
  };
  const melhor = proximas[0];
  const v = melhor ? veredito(melhor.metros) : null;
  return (
    <div className="rmapa-viab" role="dialog" aria-label="Viabilidade">
      <button type="button" className="rmapa-cartao-fechar" aria-label="Fechar viabilidade" onClick={fechar}><X size={15} /></button>
      <div className="rmapa-cartao-nome">Viabilidade</div>
      <form className="rmapa-busca" onSubmit={buscar}>
        <Search size={15} aria-hidden="true" />
        <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Rua, número, cidade" aria-label="Endereço" />
        <Button type="submit" size="sm" variant="soft" disabled={buscando}>{buscando ? "…" : "Buscar"}</Button>
      </form>
      <p className="muted rmapa-viab-dica">Ou clique no mapa no ponto do cliente. A busca de endereço usa o OpenStreetMap.</p>
      {erro ? <p className="rmapa-aviso">{erro}</p> : null}
      {achados.length > 1 ? (
        <ul className="rmapa-viab-lista">
          {achados.map((a, i) => (
            <li key={i}><button type="button" onClick={() => { aoEscolher(a.lat, a.lng); setAchados([]); }}>{a.nome}</button></li>
          ))}
        </ul>
      ) : null}
      {v && melhor ? (
        <>
          <Badge tone={v.tom}>{v.texto}</Badge>
          <ul className="rmapa-viab-ctos">
            {proximas.map((p) => {
              const portas = p.cto[2];
              const ocup = p.cto[3] ?? 0;
              const perto = clientesPerto(pontos, [p.cto[0], p.cto[1]]);
              const cheia = portas ? perto >= portas : false;
              return (
                <li key={p.idx}>
                  <strong>CTO {nomeCto(p.cto)}</strong> · {Math.round(p.metros)} m
                  <div className="muted">
                    {portas ? `${portas} portas` : "portas não informadas"}
                    {ocup ? ` · ${ocup} registradas como ocupadas na OLT` : ""}
                    {` · ${perto} ${perto === 1 ? "cliente" : "clientes"} num raio de 120 m`}
                    {cheia ? " · pode estar cheia" : ""}
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="muted rmapa-viab-dica">Distância em linha reta, sem considerar ruas e postes. A OLT quase não registra a ocupação das portas; os clientes por perto dão uma ideia de quantas estão em uso.</p>
        </>
      ) : ponto ? <p className="rmapa-aviso">Nenhuma CTO ativa por perto (2 km).</p> : null}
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
  const [filtro, setFiltro] = useState<FiltroRede>(SEM_FILTRO);
  const [ligar, setLigar] = useState(false);
  const [verVisitas, setVerVisitas] = useState(false);
  const [tecOcultos, setTecOcultos] = useState<Set<string>>(() => new Set());
  const [viab, setViab] = useState(false);
  const [pontoViab, setPontoViab] = useState<[number, number] | null>(null);
  const mapa = useRef<L.Map | null>(null);
  // Pedido de foco (aviso de queda em massa): centra o mapa no ponto assim que ele existir.
  const foco = useFocoMapaRede((st) => st.foco);
  const temPontos = useRef(false);
  const limparFoco = useFocoMapaRede((st) => st.limpar);
  useEffect(() => {
    if (!foco) return;
    let tentativas = 0;
    const t = window.setInterval(() => {
      tentativas += 1;
      // Espera os pontos chegarem: o primeiro enquadramento automático desfaria o foco.
      if (mapa.current && temPontos.current) { window.setTimeout(() => mapa.current?.setView([foco.lat, foco.lng], 16), 50); limparFoco(); window.clearInterval(t); }
      else if (tentativas > 240) { limparFoco(); window.clearInterval(t); }
    }, 250);
    return () => window.clearInterval(t);
  }, [foco, limparFoco]);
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
  temPontos.current = !!d?.pontos?.length;
  const estados = d?.estados ?? [];
  const quedas = quedasQ.data?.quedas ?? [];
  const naQueda = useMemo(() => {
    const m = new Map<string, string>();
    for (const qd of quedas) for (const p of qd.pontos) m.set(p[3], `${qd.olt} · PON ${qd.slotPon}`);
    return m;
  }, [quedas]);
  const pons = d?.pons ?? [];
  const bairros = d?.bairros ?? [];
  const ctos = useMemo(() => d?.ctos ?? [], [d?.ctos]);
  const filtrando = !!(filtro.olt || filtro.pon || filtro.bairro);
  const pontosFiltrados = useMemo(
    () => ((d?.pontos ?? []).filter((p) => !filtrando || passaNoFiltro(p, filtro, pons, bairros))),
    [d?.pontos, filtro, filtrando, pons, bairros],
  );
  const porEstado = useMemo(() => {
    const g = new Map<EstadoMapa, PontoMapa[]>();
    for (const p of pontosFiltrados) {
      const e = estados[p[2]];
      if (!e) continue;
      (g.get(e) ?? g.set(e, []).get(e)!).push(p);
    }
    return g;
  }, [pontosFiltrados, estados]);
  const contagemVista = useMemo(() => {
    if (!filtrando) return d?.contagem;
    const c = Object.fromEntries(estados.map((e) => [e, 0])) as Record<EstadoMapa, number>;
    for (const p of pontosFiltrados) c[estados[p[2]]] += 1;
    return c;
  }, [filtrando, d?.contagem, estados, pontosFiltrados]);
  const olts = useMemo(() => [...new Set(pons.map((x) => partesPon(x).olt))].sort((a, b) => a.localeCompare(b, "pt-BR", { numeric: true })), [pons]);
  const ponsDaOlt = useMemo(
    () => [...new Set(pons.map(partesPon).filter((x) => !filtro.olt || x.olt === filtro.olt).map((x) => x.pon))].sort((a, b) => a.localeCompare(b, "pt-BR", { numeric: true })),
    [pons, filtro.olt],
  );
  const bairrosOrdenados = useMemo(() => [...bairros].sort((a, b) => a.localeCompare(b, "pt-BR")), [bairros]);
  const grade = useMemo(() => montarGrade(ctos), [ctos]);
  const ligacaoReal = useMemo(() => {
    const m = new Map<string, number>();
    for (const [i, c] of d?.ligacoes ?? []) m.set(c, i);
    return m;
  }, [d?.ligacoes]);

  const feed = useAgendaFeed("agenda", [today()], verVisitas);
  const { visitas, semLocal: visitasSemLocal } = useMemo(() => visitasDoDia(feed.items as Array<Record<string, unknown>>), [feed.items]);
  const coresTec = useMemo(() => coresDosTecnicos(visitas), [visitas]);
  const tecnicos = useMemo(() => {
    const c = new Map<string, number>();
    for (const v of visitas) c.set(v.tecnico, (c.get(v.tecnico) ?? 0) + 1);
    return [...c.entries()].sort((a, b) => a[0].localeCompare(b[0], "pt-BR"));
  }, [visitas]);
  const visitasVisiveis = useMemo(() => (verVisitas ? visitas.filter((v) => !tecOcultos.has(v.tecnico)) : []), [verVisitas, visitas, tecOcultos]);

  // Viabilidade: com o modo ligado, um clique no mapa escolhe o ponto.
  useEffect(() => {
    const m = mapa.current;
    if (!viab || !m) return;
    const aoClicar = (ev: L.LeafletMouseEvent) => setPontoViab([ev.latlng.lat, ev.latlng.lng]);
    m.on("click", aoClicar);
    m.getContainer().style.cursor = "crosshair";
    return () => { m.off("click", aoClicar); m.getContainer().style.cursor = ""; };
  }, [viab, q.isPending]);
  const escolherPonto = (lat: number, lng: number) => {
    setPontoViab([lat, lng]);
    mapa.current?.flyTo([lat, lng], 17, { duration: 0.8 });
  };

  const alternar = (e: EstadoMapa) =>
    setOcultos((s) => {
      const n = new Set(s);
      if (n.has(e)) n.delete(e);
      else n.add(e);
      return n;
    });

  const selecionar = (p: PontoMapa) => {
    const estado = estados[p[2]];
    const registrada = ligacaoReal.get(p[3]);
    const proxima = registrada === undefined ? ctoMaisProxima(ctos, grade, [p[0], p[1]]) : null;
    const cto = registrada !== undefined && ctos[registrada]
      ? { nome: ctos[registrada][4] ?? "", metros: distanciaM([p[0], p[1]], [ctos[registrada][0], ctos[registrada][1]]), registrada: true }
      : proxima ? { nome: proxima.cto[4] ?? "", metros: proxima.metros, registrada: false } : undefined;
    const pon = pons[p[6] ?? -1];
    setSel({
      lat: p[0], lng: p[1], estado, contrato: p[3], idOlt: p[4], rx: p[5], ultimaLeitura: p.length > 8 ? p[8] : undefined, naQueda: naQueda.get(p[3]),
      pon: pon ? `${partesPon(pon).olt} ${partesPon(pon).pon}` : undefined,
      bairro: bairros[p[7] ?? -1],
      cto,
    });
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
        <AvisoSemColeta olts={d?.semColeta} />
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
          <label className="rede-mapa-sat" title="Linha de cada cliente até a CTO (a registrada na OLT ou a mais próxima)"><input type="checkbox" checked={ligar} onChange={(e) => { setLigar(e.target.checked); if (e.target.checked) setVerCtos(true); }} /> <Spline size={13} /> Ligações</label>
          <label className="rede-mapa-sat" data-tour="rmapa-visitas" title="Ordens de serviço de hoje, por técnico"><input type="checkbox" checked={verVisitas} onChange={(e) => setVerVisitas(e.target.checked)} /> <CalendarCheck size={13} /> Visitas de hoje</label>
          <Button variant={viab ? "soft" : "ghost"} size="sm" data-tour="rmapa-viab" aria-pressed={viab} onClick={() => { setViab((v) => !v); setSel(null); }}>
            <MapPinned size={15} /> Viabilidade
          </Button>
          <Button variant="ghost" size="sm" data-tour="rmapa-tour" onClick={verApresentacao}>
            <Sparkles size={15} /> Como usar
          </Button>
          <Button variant="ghost" size="sm" onClick={() => { void q.refetch(); void quedasQ.refetch(); }}>
            <RefreshCw size={15} className={clsx((q.isFetching || quedasQ.isFetching) && "girando")} /> Atualizar
          </Button>
        </div>
        {buscaErro ? <p className="rmapa-aviso">{buscaErro}</p> : null}

        <div className="rmapa-filtros" aria-label="Filtros do mapa" data-tour="rmapa-filtros">
          <select value={filtro.olt} aria-label="OLT" onChange={(e) => setFiltro({ olt: e.target.value, pon: "", bairro: filtro.bairro })}>
            <option value="">Todas as OLTs</option>
            {olts.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
          <select value={filtro.pon} aria-label="PON" onChange={(e) => setFiltro({ ...filtro, pon: e.target.value })}>
            <option value="">Todas as PONs</option>
            {ponsDaOlt.map((o) => <option key={o} value={o}>PON {o}</option>)}
          </select>
          <select value={filtro.bairro} aria-label="Bairro" onChange={(e) => setFiltro({ ...filtro, bairro: e.target.value })}>
            <option value="">Todos os bairros</option>
            {bairrosOrdenados.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
          {filtrando ? (
            <Button variant="ghost" size="sm" onClick={() => setFiltro(SEM_FILTRO)}><X size={14} /> Limpar filtros</Button>
          ) : null}
        </div>

        {verVisitas ? (
          <div className="rmapa-tecnicos" role="status">
            <CalendarCheck size={15} />
            {!feed.loaded ? <span>Buscando as visitas de hoje…</span> : !visitas.length ? <span>Nenhuma visita de hoje com localização{visitasSemLocal ? ` (${visitasSemLocal} sem coordenada)` : ""}.</span> : (
              <>
                <strong>{visitas.length} {visitas.length === 1 ? "visita" : "visitas"} hoje</strong>
                {visitasSemLocal ? <span className="muted">· {visitasSemLocal} sem coordenada</span> : null}
                <span className="rmapa-tecnicos-lista">
                  {tecnicos.map(([nome, n]) => (
                    <button
                      key={nome}
                      type="button"
                      className={clsx("rmapa-filtro", tecOcultos.has(nome) && "desligado")}
                      aria-pressed={!tecOcultos.has(nome)}
                      title={tecOcultos.has(nome) ? "Mostrar no mapa" : "Esconder do mapa"}
                      onClick={() => setTecOcultos((st) => { const n2 = new Set(st); if (n2.has(nome)) n2.delete(nome); else n2.add(nome); return n2; })}
                    >
                      <i style={{ background: coresTec.get(nome) }} /> {nome} <strong>{n}</strong>
                    </button>
                  ))}
                </span>
              </>
            )}
          </div>
        ) : null}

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
            fitKey={d.pontos?.length ? `rede|${filtro.olt}|${filtro.pon}|${filtro.bairro}` : undefined}
            deps={[porEstado, ocultos, verCtos, quedas, ctos, ligar, ligacaoReal, grade, visitasVisiveis, coresTec, pontoViab, viab, sel]}
            draw={(layer, m) => {
              mapa.current = m;
              const lats: number[] = [], lngs: number[] = [];
              if (verCtos) {
                for (const c of ctos) {
                  if (c[5] === 1) continue; // projetada: ainda não existe na rua
                  L.circleMarker([c[0], c[1]], { radius: 2.5, color: "#3b4a63", weight: 1, fillColor: "#cbd5e1", fillOpacity: 0.9, interactive: false }).addTo(layer);
                }
              }
              // Ligações: cliente -> CTO. Linha cheia = registrada na OLT; tracejada = a mais próxima (estimativa).
              const linhaDe = (p: PontoMapa) => {
                const reg = ligacaoReal.get(p[3]);
                if (reg !== undefined && ctos[reg]) return { para: [ctos[reg][0], ctos[reg][1]] as [number, number], real: true };
                const prox = ctoMaisProxima(ctos, grade, [p[0], p[1]]);
                return prox ? { para: [prox.cto[0], prox.cto[1]] as [number, number], real: false } : null;
              };
              if (ligar) {
                for (const e of ORDEM) {
                  if (ocultos.has(e)) continue;
                  for (const p of porEstado.get(e) ?? []) {
                    const l = linhaDe(p);
                    if (l) L.polyline([[p[0], p[1]], l.para], { color: l.real ? "#38bdf8" : "#64748b", weight: l.real ? 1.6 : 0.8, opacity: l.real ? 0.95 : 0.55, dashArray: l.real ? undefined : "3 4", interactive: false }).addTo(layer);
                  }
                }
              } else if (sel) {
                const l = linhaDe([sel.lat, sel.lng, 0, sel.contrato, "", null]);
                if (l) L.polyline([[sel.lat, sel.lng], l.para], { color: l.real ? "#38bdf8" : "#94a3b8", weight: 2, dashArray: l.real ? undefined : "4 5", interactive: false }).addTo(layer);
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
              // Visitas do dia: um alfinete por OS, na cor do técnico, com a inicial dele.
              for (const v of visitasVisiveis) {
                const cor = coresTec.get(v.tecnico) ?? "#2f6bff";
                const detalhe = [v.hora && `Hora: ${v.hora}`, v.turno && `Turno: ${v.turno}`, v.status && `Status: ${v.status}`, v.endereco || v.bairro].filter(Boolean).map((x) => escapeHtml(x)).join("<br/>");
                L.marker([v.lat, v.lng], { icon: pin(cor, v.tecnico.trim().charAt(0).toUpperCase(), 24), zIndexOffset: 800 })
                  .bindPopup(`<strong>${escapeHtml(v.tecnico)}</strong><br/>${escapeHtml(v.cliente)}<br/>${detalhe}`)
                  .addTo(layer);
              }
              // Viabilidade: o ponto escolhido, o círculo de 120 m e as 3 CTOs mais próximas.
              if (viab && pontoViab) {
                L.circle(pontoViab, { radius: 120, color: "#f59e0b", weight: 1.5, fillOpacity: 0.08, interactive: false }).addTo(layer);
                L.marker(pontoViab, { icon: pin("#f59e0b", "★", 26), zIndexOffset: 1000, interactive: false }).addTo(layer);
                ctosMaisProximas(ctos, pontoViab, 3).forEach((c, i) => {
                  L.polyline([pontoViab, [c.cto[0], c.cto[1]]], { color: "#f59e0b", weight: i === 0 ? 2.5 : 1.5, dashArray: "5 5", interactive: false }).addTo(layer);
                  L.circleMarker([c.cto[0], c.cto[1]], { radius: i === 0 ? 7 : 5, color: "#f59e0b", weight: 2, fillColor: "#fff", fillOpacity: 1, interactive: false }).addTo(layer);
                });
              }
              // Com viabilidade ligada, o mapa não reenquadra sozinho a cada clique.
              return viab && pontoViab ? null : enquadrar(lats, lngs);
            }}
          />
          {viab ? (
            <PainelViabilidade ponto={pontoViab} ctos={ctos} pontos={d.pontos ?? []} aoEscolher={escolherPonto} fechar={() => { setViab(false); setPontoViab(null); }} />
          ) : null}
          {sel && !viab ? (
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
              <i style={{ background: COR[e] }} /> {ROTULO[e]} <strong>{(contagemVista?.[e] ?? 0).toLocaleString("pt-BR")}</strong>
            </button>
          ))}
          {quedas.length ? <span className="rmapa-filtro estatico"><i className="anel" /> Queda agora</span> : null}
        </div>
        <p className="muted rmapa-rodape">
          {pontosFiltrados.length.toLocaleString("pt-BR")} de {(d.clientes ?? 0).toLocaleString("pt-BR")} clientes no mapa{filtrando ? " (com filtro)" : ""}
          {d.semLocal ? ` · ${d.semLocal.toLocaleString("pt-BR")} sem localização no SGP${loc?.rodando ? " (ainda lendo)" : ""}` : ""}
          {` · sinal crítico a partir de ${d.limite ?? -27} dBm · atualizado ${haQuanto(d.atualizadoEm ?? null)}`}
        </p>
      </div>
    </div>
  );
}
