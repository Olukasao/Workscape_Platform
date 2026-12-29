import { useEffect, useMemo, useState } from "react";
import L from "leaflet";
import { CalendarCheck, Car, Check, Clock, Copy, Link2, MapPinOff, Phone, RadioTower, RefreshCw, Route as RouteIcon, Search, UserRound, X } from "lucide-react";
import { today } from "../services/agenda";
import { errorMessage } from "../services/api";
import { Button } from "../components/ui/button";
import { Badge, EmptyState, PageHeader, Segmented, Skeleton } from "../components/ui/primitives";
import { LeafletMap, escapeHtml, pin } from "./agenda/LeafletMap";
import { textoVisitaSgp, useCarros, useDadosVisitas, type Chamado } from "./visitas/dados";
import { compararOrdem, distancia, horario, maisPertoAgora, riscosDeAtraso, sugerirVisitas, type CarroPerto, type Opcao, type Ordem, type Resultado } from "./visitas/sugestao";
import { decidirAtendimento, problemaNaRede, resumirOnu, textosOnu, type Atendimento, type Decisao, type Onu, type ProblemaRede } from "./visitas/atendimento";
import { agruparPorCausa, textoGrupo, type GrupoCausa } from "./visitas/grupos";
import { useEstabilidades, useIncidentesRede, useQuedasMassa, useSituacaoZabbix } from "../services/redeOlt";
import { ligarPara } from "../services/ramais";
import "../styles/visitas.css";

const norm = (v = "") => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const agoraEmMinutos = () => {
  const [h, m] = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date()).split(":").map(Number);
  return (h % 24) * 60 + m;
};
const rotuloDia = (data: string, hoje: string) => {
  const texto = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit", timeZone: "UTC" }).format(new Date(`${data}T12:00:00Z`));
  return data === hoje ? `Hoje, ${texto}` : texto;
};
const quandoFoi = (iso: string | null) => (iso ? new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "não informada");
const iconeCarro = (c: { tecnico: string; sinal: string }, fora: string) => L.divIcon({
  className: "agenda-pin",
  html: `<span class="carro-pin${c.sinal === "antigo" ? "" : ` is-${c.sinal}`}"><i>🚗</i><b>${escapeHtml(c.tecnico)}${fora ? ` · ${escapeHtml(fora)}` : ""}</b></span>`,
  iconSize: [34, 34], iconAnchor: [17, 17],
});
const emKm = (n: number) => `${n.toFixed(1).replace(".", ",")} km`;
const FILAS = ["Offline", "Atenuação"];
const CHAVE_ESCOLHAS = "workspace:visitas:atendimento";
const lerEscolhas = (): Record<string, Atendimento> => { try { return JSON.parse(localStorage.getItem(CHAVE_ESCOLHAS) || "{}") || {}; } catch { return {}; } };
/** Situação da ONU no cartão: undefined = ainda lendo, null = contrato não está na OLT Cloud, "erro" = não deu para consultar. */
type OnuCartao = Onu | null | undefined | "erro";
const temLocal = (c: Chamado): c is Chamado & { latitude: number; longitude: number } => !!c.latitude && !!c.longitude;

/** Lê os chamados de Offline e Atenuação abertos no SGP, localiza a casa e orienta técnico e horário. Não grava nada no SGP. */
export default function Visitas() {
  const [incluirFolga, setIncluirFolga] = useState(false);
  const { carros, falhou: semRastreador, emDia } = useCarros();
  const d = useDadosVisitas(incluirFolga, emDia);
  const [verCarros, setVerCarros] = useState(true);
  const recentes = carros.filter((c) => c.sinal === "recente").length, parados = carros.filter((c) => c.sinal === "parado").length;
  const [fila, setFila] = useState<"todos" | "Offline" | "Atenuação">("todos");
  const [ordem, setOrdem] = useState<Ordem>(() => { try { return localStorage.getItem("workspace:visitas:ordem") === "recentes" ? "recentes" : "antigos"; } catch { return "antigos"; } });
  const mudarOrdem = (o: Ordem) => { setOrdem(o); try { localStorage.setItem("workspace:visitas:ordem", o); } catch { /* vale só nesta sessão */ } };
  const [duracao, setDuracao] = useState(60);
  const [busca, setBusca] = useState("");
  const [escolhido, setFoco] = useState<string | null>(null);
  const [copiado, setCopiado] = useState<string | null>(null);
  const [agora, setAgora] = useState(agoraEmMinutos);
  useEffect(() => { const t = window.setInterval(() => setAgora(agoraEmMinutos()), 60_000); return () => window.clearInterval(t); }, []);
  const hoje = today();

  const abertos = useMemo<Chamado[]>(() => [
    ...(d.mapa?.chamados || []),
    ...(d.mapa?.naoLocalizados || []).map((c) => ({ ...c, endereco: { enderecoCompleto: c.enderecoCompleto }, latitude: null, longitude: null })),
  ], [d.mapa]);
  const daFila = useMemo(() => abertos.filter((c) => fila === "todos" ? FILAS.includes(c.fila) : c.fila === fila), [abertos, fila]);
  const leituras = useEstabilidades(useMemo(() => daFila.map((c) => String(c.contrato || "")), [daFila]));
  const onuDe = (c: Chamado): OnuCartao => {
    const q = leituras.get(String(c.contrato || ""));
    if (!q) return null;
    return q.data ? (q.data.configurada ? resumirOnu(q.data) : "erro") : q.isError ? "erro" : undefined;
  };
  // Problema na PON ou na região: três fontes, e qualquer uma que falhe só deixa de avisar.
  const pons = useSituacaoZabbix().data?.pons, incidentes = useIncidentesRede().data?.incidentes, quedas = useQuedasMassa(true).data?.quedas;
  const redeDe = (c: Chamado) => problemaNaRede(leituras.get(String(c.contrato || ""))?.data, String(c.contrato || ""), { pons, incidentes, quedas });
  const [escolhas, setEscolhas] = useState(lerEscolhas);
  const decisoes = new Map(daFila.map((c) => { const o = onuDe(c); return [c.id, decidirAtendimento(c.motivo, o && o !== "erro" ? o : null, escolhas[c.id], redeDe(c))] as const; }));
  const escolher = (c: Chamado, tipo: Atendimento) => {
    // Só guarda o que ainda está aberto: chamado encerrado some da lista de escolhas.
    const novas = Object.fromEntries(Object.entries({ ...lerEscolhas(), [c.id]: tipo }).filter(([id]) => id === c.id || abertos.some((x) => x.id === id)));
    setEscolhas(novas);
    try { localStorage.setItem(CHAVE_ESCOLHAS, JSON.stringify(novas)); } catch { /* vale só nesta sessão */ }
  };
  const chaveSemVisita = [...decisoes].filter(([, x]) => x.tipo !== "visita").map(([id, x]) => `${id}:${x.tipo}`).join();
  // Mesma queda, um técnico só. "Precisa de visita" escolhido à mão tira o chamado do grupo.
  const causas = agruparPorCausa(daFila.filter((c) => escolhas[c.id] !== "visita").map((c) => ({ id: c.id, onu: leituras.get(String(c.contrato || ""))?.data })));
  const causaDe = new Map(causas.flatMap((g) => g.ids.map((id) => [id, g] as const)));
  const chaveCausas = causas.map((g) => g.ids.join("+")).join();
  const [grupo, setGrupo] = useState<Atendimento | "rede" | "todos">("visita");
  const chaveAgenda = `${d.atualizadoEm}|${d.dias.join()}|${!!d.agenda}|${incluirFolga}|${emDia}|${d.foraHoje.join()}`;
  // A busca não entra no cálculo: filtrar a lista não pode mudar a sugestão de ninguém.
  const resultados = useMemo(
    () => (d.agenda ? sugerirVisitas({ chamados: daFila, dias: d.agenda, hoje, agora, duracao, semVisita: new Map(chaveSemVisita.split(",").map((x) => x.split(":") as [string, "telefone" | "rede"])), grupos: chaveCausas ? chaveCausas.split(",").map((x) => x.split("+")) : [] }) : new Map<string, Resultado>()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [daFila, chaveAgenda, chaveSemVisita, chaveCausas, hoje, agora, duracao],
  );
  const diaHoje = d.agenda?.find((x) => x.data === hoje);
  const atrasos = diaHoje ? riscosDeAtraso(diaHoje, agora) : [];
  const lista = useMemo(() => {
    const b = norm(busca);
    const ordenada = daFila
      .filter((c) => { const t = resultados.get(c.id)?.tipo; return grupo === "todos" || (t === "telefone" || t === "rede" ? t : "visita") === grupo; })
      .filter((c) => !b || norm([c.cliente, c.contrato, c.numero, c.endereco.enderecoCompleto, c.endereco.bairro].filter(Boolean).join(" ")).includes(b))
      .sort(compararOrdem(ordem));
    // Os da mesma queda ficam lado a lado, logo depois do principal.
    const juntoDe = (id: string) => { const r = resultados.get(id); return r?.tipo === "junto" ? r.com : id; };
    const naTela = new Set(ordenada.map((c) => c.id));
    return ordenada.filter((c) => juntoDe(c.id) === c.id || !naTela.has(juntoDe(c.id)))
      .flatMap((c) => [c, ...ordenada.filter((x) => x.id !== c.id && juntoDe(x.id) === c.id)]);
  }, [daFila, busca, ordem, grupo, resultados]);
  // Se o chamado saiu da lista (filtro, busca ou encerrado), nada fica preso: o mapa volta a mostrar todos.
  const selecionado = lista.find((c) => c.id === escolhido), foco = selecionado?.id ?? null;
  useEffect(() => {
    if (!foco) return;
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") setFoco(null); };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [foco]);
  const rSel = selecionado && resultados.get(selecionado.id);
  const melhorSel = rSel?.tipo === "sugestao" ? rSel.opcoes[0] : undefined;
  const contar = (t: Resultado["tipo"]) => [...resultados.values()].filter((r) => r.tipo === t).length;

  // Clique na casa: destaca o cartão e rola a lista até ele, onde estão o nome, o endereço e a sugestão.
  const escolherNoMapa = (id: string) => {
    if (id === foco) { setFoco(null); return; }
    setFoco(id);
    const suave = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(`visita-${id}`)?.scrollIntoView({ block: "center", behavior: suave ? "smooth" : "auto" });
  };
  const copiar = async (c: Chamado, o: Opcao) => {
    const texto = [
      `Chamado ${c.numero || c.id} · contrato ${c.contrato || "não informado"}`,
      c.cliente, c.endereco.enderecoCompleto,
      `Sugestão: ${o.tecnico}, ${rotuloDia(o.data, hoje)} às ${horario(o.inicio)}`,
    ].filter(Boolean).join("\n");
    try {
      if (window.desktop?.copyText) await window.desktop.copyText(texto); else await navigator.clipboard.writeText(texto);
      setCopiado(c.id);
      window.setTimeout(() => setCopiado((x) => (x === c.id ? null : x)), 2000);
    } catch { /* área de transferência ocupada por outro programa */ }
  };

  if (!d.ligado) return <div className="page"><EmptyState icon={RouteIcon} title="Conecte sua agenda">Configure a URL do serviço em Configurações.</EmptyState></div>;
  return (
    <div className="page visitas">
      <PageHeader icon={RouteIcon} title="Sugestão de visitas" description="Chamados de Offline e Atenuação abertos no SGP, com o técnico e o horário que dão menos deslocamento." />
      <div className="panel visitas-filtros">
        <Segmented label="Fila" value={fila} options={[["todos", "Offline e Atenuação"], ["Offline", "Só Offline"], ["Atenuação", "Só Atenuação"]]} onChange={setFila} />
        <Segmented label="Atendimento" value={grupo} options={[["visita", `Visita (${daFila.length - contar("telefone") - contar("rede")})`], ["telefone", `Por telefone (${contar("telefone")})`], ...(contar("rede") || grupo === "rede" ? [["rede", `Problema na rede (${contar("rede")})`] as const] : []), ["todos", "Tudo"]]} onChange={(g) => { setGrupo(g); setFoco(null); }} />
        <label className="visitas-duracao">Ordem
          <select value={ordem} onChange={(e) => mudarOrdem(e.target.value as Ordem)}>
            <option value="antigos">Mais tempo pendente</option>
            <option value="recentes">Mais recentes</option>
          </select>
        </label>
        <label className="visitas-duracao">Tempo da visita
          <select value={duracao} onChange={(e) => setDuracao(Number(e.target.value))}>
            {[30, 60, 90, 120].map((m) => <option key={m} value={m}>{m} min</option>)}
          </select>
        </label>
        <label className="search-box"><Search size={15} />
          <input aria-label="Buscar chamado" placeholder="Buscar cliente, contrato ou endereço" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </label>
        <span className="visitas-resumo muted text-xs">
          {d.agenda && d.mapa ? `${daFila.length} abertos · ${contar("sugestao")} com sugestão · ${contar("agendado")} já na agenda` : ""}
          {Number.isFinite(d.atualizadoEm) ? ` · atualizado às ${new Date(d.atualizadoEm).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}` : ""}
        </span>
        <Button size="sm" variant="outline" onClick={d.atualizar} disabled={d.buscando}><RefreshCw size={14} className={d.buscando ? "animate-spin" : ""} /> Atualizar</Button>
      </div>
      {d.foraHoje.length ? (
        <p className="visitas-fora"><span>Fora hoje: {d.foraHoje.join(", ")}.</span>
          {d.temFolga ? <label><input type="checkbox" checked={incluirFolga} onChange={(e) => setIncluirFolga(e.target.checked)} /> Incluir quem está de folga hoje</label> : null}
        </p>
      ) : null}
      {atrasos.length ? (
        <section className="panel visitas-atrasos" aria-label="Risco de atraso">
          <strong><Clock size={15} /> Risco de atraso</strong>
          <ul>{atrasos.map((a) => (
            <li key={a.tecnico}>
              <b>{a.tecnico}</b> está a {emKm(a.km)} da visita das {a.hora}{a.visita.cliente ? ` (${a.visita.cliente})` : ""}. {a.terminando ? `Terminando antes a visita das ${a.terminando}` : "Saindo agora"}, chega por volta das {a.chegada}, {a.atrasoMin} min depois do horário.
              {a.paradoDesde ? <small> Carro parado, último sinal às {a.paradoDesde}.</small> : null}
            </li>
          ))}</ul>
        </section>
      ) : null}
      {d.erro ? <p className="inline-error" role="alert">{errorMessage(d.erro)}{d.mapa && d.agenda ? " Mostrando a última leitura." : ""}</p> : null}
      <div className="visitas-corpo">
        <section className="visitas-lista" aria-label="Chamados abertos">
          {!d.mapa || !d.agenda ? (d.erro ? null : <>
            <p className="muted text-xs">Lendo o SGP e a agenda dos técnicos. A primeira leitura pode levar até 1 minuto.</p>
            <Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-28" />
          </>) : lista.length ? lista.map((c) => (
            <CartaoChamado key={c.id} c={c} r={resultados.get(c.id)} causa={causaDe.get(c.id)} nomeDe={(id) => abertos.find((x) => x.id === id)?.cliente || "outro chamado"} perto={diaHoje && temLocal(c) && resultados.get(c.id)?.tipo !== "longe" ? maisPertoAgora(c, diaHoje, agora) : null} hoje={hoje} onu={onuDe(c)} rede={redeDe(c)} decisao={decisoes.get(c.id)!} aoEscolher={(t) => escolher(c, t)} ativo={foco === c.id} copiado={copiado === c.id} aoFocar={() => setFoco(foco === c.id ? null : c.id)} aoCopiar={(o) => void copiar(c, o)} />
          )) : <EmptyState icon={CalendarCheck} title={busca ? "Nada encontrado" : "Nenhum chamado aberto nesta fila"}>{busca ? "Confira o texto da busca." : "Os chamados novos aparecem aqui sozinhos."}</EmptyState>}
        </section>
        <div className="agenda-map-frame visitas-mapa">
          <div className="agenda-map-toolbar">
            <button type="button" aria-pressed={verCarros} onClick={() => setVerCarros((v) => !v)} title="Mostra no mapa os técnicos que estão com carro, pela posição do rastreador">
              <Car size={13} /> {!verCarros ? "Técnicos com carro" : semRastreador && !carros.length ? "Rastreador sem resposta" : `${carros.length} com carro · ${recentes} com sinal recente · ${parados} parados`}
            </button>
            {foco ? <button type="button" onClick={() => setFoco(null)}><X size={13} /> Fechar chamado</button> : null}
          </div>
          <LeafletMap
            aoClicarFundo={() => setFoco(null)}
            fitKey={`${fila}|${foco}|${melhorSel?.tecnico}|${melhorSel?.data}|${!!d.mapa}`}
            deps={[lista, foco, resultados, verCarros, carros, d.foraHoje.join()]}
            draw={(layer) => {
              const limites = L.latLngBounds([]);
              for (const c of lista) {
                if (!temLocal(c)) continue;
                const este = c.id === foco;
                const pos: L.LatLngExpression = [c.latitude, c.longitude];
                const r = resultados.get(c.id);
                if (foco ? este : r?.tipo !== "longe") limites.extend(pos);
                L.marker(pos, { icon: pin(r?.tipo === "agendado" ? "#17b26a" : "#2f6bff", este ? "Casa" : c.fila === "Offline" ? "O" : "A", este ? 40 : foco ? 16 : 22), opacity: foco && !este ? 0.6 : 1, zIndexOffset: este ? 3000 : 0 })
                  .bindTooltip(`${escapeHtml(c.cliente)}<br>${escapeHtml(c.endereco.enderecoCompleto)}`)
                  .on("click", () => escolherNoMapa(c.id)).addTo(layer);
              }
              // Com um chamado escolhido, mostra também o dia do técnico sugerido.
              const dia = melhorSel && d.agenda?.find((x) => x.data === melhorSel.data);
              for (const v of dia?.visitas || []) {
                if (v.tecnico !== melhorSel!.tecnico || !v.latitude || !v.longitude) continue;
                const pos: L.LatLngExpression = [v.latitude, v.longitude];
                limites.extend(pos);
                L.marker(pos, { icon: pin("#f5a524", v.hora.slice(0, 5), 38) }).bindTooltip(`${escapeHtml(v.tecnico)} às ${escapeHtml(v.hora.slice(0, 5))}<br>${escapeHtml(v.motivo)}`).addTo(layer);
              }
              for (const carro of verCarros ? carros : []) {
                const pos: L.LatLngExpression = [carro.latitude, carro.longitude];
                // O mapa só se abre até o carro de quem foi sugerido para hoje; os outros aparecem sem mudar o zoom.
                if (melhorSel?.tecnico === carro.tecnico && melhorSel.data === hoje && carro.sinal !== "antigo") limites.extend(pos);
                const ate = selecionado ? distancia(carro, selecionado) : null;
                L.marker(pos, { icon: iconeCarro(carro, d.motivoFora(carro.tecnico)), zIndexOffset: carro.sinal === "recente" ? 2500 : 2000 })
                  .bindTooltip([
                    `<strong>${escapeHtml(carro.tecnico)}</strong> · ${escapeHtml(carro.veiculo)}`,
                    carro.sinal === "recente" ? (carro.velocidade > 0 ? `Andando a ${carro.velocidade} km/h` : carro.ligado ? "Parado com o carro ligado" : "Parado") : carro.sinal === "parado" ? "Carro desligado, deve continuar aqui" : "Sinal antigo, pode não estar mais aqui",
                    `Última posição: ${escapeHtml(quandoFoi(carro.em))}`,
                    ate === null ? "" : `A ${emKm(ate)} da casa em linha reta`,
                  ].filter(Boolean).join("<br>")).addTo(layer);
              }
              return limites;
            }}
          />
        </div>
      </div>
    </div>
  );
}

function CartaoChamado({ c, r, causa, nomeDe, perto, onu, rede, decisao, aoEscolher, hoje, ativo, copiado, aoFocar, aoCopiar }: { c: Chamado; r?: Resultado; causa?: GrupoCausa; nomeDe: (id: string) => string; perto: CarroPerto | null; onu: OnuCartao; rede: ProblemaRede | null; decisao: Decisao; aoEscolher: (t: Atendimento) => void; hoje: string; ativo: boolean; copiado: boolean; aoFocar: () => void; aoCopiar: (o: Opcao) => void }) {
  const [melhor, ...outras] = r?.tipo === "sugestao" ? r.opcoes : [];
  const [erroLigacao, setErroLigacao] = useState("");
  const telefone = c.telefone?.match(/\(?\d{2}\)?\s?\d{4,5}-?\d{4}/)?.[0];
  const o = onu && onu !== "erro" ? textosOnu(onu) : null;
  return (
    <article id={`visita-${c.id}`} className={`panel visita${ativo ? " is-ativa" : ""}`}>
      <button type="button" className="visita-topo" aria-pressed={ativo} onClick={aoFocar} title="Mostrar a casa no mapa">
        <span className="visita-quem">
          <strong>{c.cliente || "Cliente sem nome"}</strong>
          <small>{c.endereco.enderecoCompleto || "Endereço não informado no SGP"}</small>
          <small>Contrato {c.contrato || "não informado"}{c.motivo && !/^\s*cpf\b/i.test(c.motivo) ? ` · ${c.motivo}` : ""}{c.tecnicoResponsavelNome ? ` · com ${c.tecnicoResponsavelNome}` : ""}</small>
        </span>
        <span className="visita-selos">
          <Badge tone="info">{c.fila}</Badge>
          {c.tempoAbertoLabel ? <Badge tone={c.prioridadeAntiga ? "crit" : "neutral"}>{c.tempoAbertoLabel}</Badge> : null}
          {/pendente|execu/i.test(c.status || "") ? <Badge tone="warn">{c.status}</Badge> : null}
          {c.fonteLocalizacao?.startsWith("geocodificacao") ? <Badge tone="warn">Local aproximado</Badge> : null}
        </span>
      </button>
      {ativo ? <Button size="sm" variant="outline" className="visita-fechar" onClick={aoFocar}><X size={14} /> Fechar e ver todos no mapa</Button> : null}
      <p className="visita-onu" aria-label="Conexão do cliente">
        {onu && onu !== "erro" && o ? <>
          <Badge tone={onu.estado === "online" ? "ok" : "crit"}>{o.estado}</Badge>
          {o.sinal ? <Badge tone={onu.sinal === "critico" ? "crit" : onu.sinal === "fraco" ? "warn" : onu.sinal === "ok" ? "ok" : "neutral"}>{o.sinal}</Badge> : null}
          <Badge tone={onu.quedas24h >= 3 || onu.quedas7d >= 5 ? "crit" : onu.quedas7d ? "warn" : "neutral"}>{o.quedas}</Badge>
        </> : <small>{onu === undefined ? "Lendo a conexão do cliente..." : onu === "erro" ? "Não foi possível ler a conexão agora" : "Contrato sem ONU na OLT Cloud"}</small>}
      </p>
      {c.visitaSgp && r?.tipo !== "agendado" ? <p className="visita-onu visita-pon"><CalendarCheck size={14} /> <small>{textoVisitaSgp(c.visitaSgp)}</small></p> : null}
      {rede?.tipo === "erros" ? <p className="visita-onu visita-pon"><RadioTower size={14} /> <small>{rede.texto}</small></p> : null}
      {causa && r?.tipo !== "junto" ? <p className="visita-grupo"><Link2 size={14} /> <span>{textoGrupo(causa)}<small>Também: {causa.ids.filter((id) => id !== c.id).map(nomeDe).join("; ")}</small></span></p> : null}
      {r?.tipo === "junto" ? (
        <div className="visita-sugestao">
          <div>
            <strong><Link2 size={15} /> Mesma queda de {nomeDe(r.com)}</strong>
            <small>Vai o mesmo técnico, sem ocupar outro horário. Confira a conexão deste cliente depois do reparo.</small>
          </div>
          <span className="visita-botoes"><Button size="sm" variant="outline" onClick={() => aoEscolher("visita")}>Visita separada</Button></span>
        </div>
      ) : r?.tipo === "rede" ? (
        <div className="visita-sugestao">
          <div>
            <strong><RadioTower size={15} /> Problema na rede, não envie técnico à casa</strong>
            <small>{decisao.motivo}</small>
          </div>
          <span className="visita-botoes"><Button size="sm" variant="outline" onClick={() => aoEscolher("visita")}>Precisa de visita</Button></span>
        </div>
      ) : r?.tipo === "telefone" ? (
        <div className="visita-sugestao">
          <div>
            <strong><Phone size={15} /> Resolver por telefone</strong>
            <small>{decisao.motivo}{telefone ? ` · ${telefone}` : ""}</small>
            {erroLigacao ? <small role="alert">{erroLigacao}</small> : null}
          </div>
          <span className="visita-botoes">
            {telefone ? <Button size="sm" variant="outline" onClick={() => { setErroLigacao(""); void ligarPara(telefone.replace(/\D/g, "")).then((e) => setErroLigacao(e || "")); }}><Phone size={14} /> Ligar</Button> : null}
            <Button size="sm" variant="outline" onClick={() => aoEscolher("visita")}>Precisa de visita</Button>
          </span>
        </div>
      ) : melhor ? (
        <div className="visita-sugestao">
          <div>
            <strong><UserRound size={15} /> {melhor.tecnico} · {rotuloDia(melhor.data, hoje)} às {horario(melhor.inicio)}</strong>
            <small>{melhor.motivos.join(" · ")}</small>
            {decisao.motivo ? <small>{decisao.motivo}</small> : null}
            {outras.length ? <small>Também dá: {outras.map((o) => `${o.tecnico}, ${rotuloDia(o.data, hoje)} às ${horario(o.inicio)}`).join("; ")}</small> : null}
          </div>
          <span className="visita-botoes">
            <Button size="sm" variant="outline" onClick={() => aoCopiar(melhor)}>{copiado ? <Check size={14} /> : <Copy size={14} />} {copiado ? "Copiado" : "Copiar"}</Button>
            <Button size="sm" variant="outline" title="Tira este chamado do cálculo das visitas" onClick={() => aoEscolher("telefone")}><Phone size={14} /> Por telefone</Button>
          </span>
        </div>
      ) : (
        <p className="visita-aviso">
          {r?.tipo === "agendado" ? <><CalendarCheck size={15} /> Já está na agenda: {r.tecnico}, {rotuloDia(r.data, hoje)} às {r.hora}</>
            : r?.tipo === "sem_local" ? <><MapPinOff size={15} /> Não consegui localizar a casa. Confira o endereço no SGP.</>
              : r?.tipo === "longe" ? <><MapPinOff size={15} /> A localização no SGP fica a {r.km} km da área atendida. Confira o cadastro.</>
                : <><CalendarCheck size={15} /> Nenhum técnico livre nos próximos 3 dias de trabalho.</>}
        </p>
      )}
      {perto && r?.tipo !== "telefone" && r?.tipo !== "rede" && r?.tipo !== "junto" ? (
        <p className="visita-perto"><Car size={14} /> <span>Mais perto agora: <b>{perto.tecnico}</b>, a {emKm(perto.km)} · {perto.situacao}{perto.paradoDesde ? ` · carro parado, último sinal às ${perto.paradoDesde}` : ""}</span></p>
      ) : null}
    </article>
  );
}
