import { useMemo, useState } from "react";
import { clsx } from "clsx";
import { AlertTriangle, CalendarDays, CheckCircle2, Clock, Download, MousePointerClick, RefreshCw, Router, Search, Megaphone, Smartphone, UserPlus, Users, Wifi } from "lucide-react";
import { EmptyState, Panel, PageHeader, Skeleton } from "../components/ui/primitives";
import { errorMessage } from "../services/api";
import { useDetalheWifi, useOfertasWifi, type CliquesAnuncios, type DetalheWifi, type Ofertas, type Periodo, type Ponto } from "./roteador-publico/api";
import "./roteador-publico/roteadorPublico.css";

const PERIODOS: [Periodo, string][] = [["today", "Hoje"], ["7d", "7 dias"], ["30d", "30 dias"], ["90d", "90 dias"], ["custom", "Personalizado"]];
const num = (n: number) => new Intl.NumberFormat("pt-BR").format(n);
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "—");
const FUSO = "America/Sao_Paulo";
const dataHora = (iso: string) => new Date(iso).toLocaleString("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });
const hora = (iso: string) => new Date(iso).toLocaleTimeString("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" });
const dia = (iso: string) => (/^\d{4}-\d{2}-\d{2}/.test(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : iso);
const diaCompleto = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
const horaCheia = (h: number) => `${String(h).padStart(2, "0")}h–${String((h + 1) % 24).padStart(2, "0")}h`;
const telefone = (t: string) => { const n = t.replace(/\D/g, ""); return n.length === 11 ? `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}` : n.length === 10 ? `(${n.slice(0, 2)}) ${n.slice(2, 6)}-${n.slice(6)}` : t || "—"; };
const SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function Kpi({ icone: Icone, valor, titulo, apoio }: { icone: typeof Users; valor: string; titulo: string; apoio?: string }) {
  return <div className="mk-kpi"><span className="ic"><Icone size={17} /></span><b>{valor}</b><small>{titulo}</small>{apoio && <em>{apoio}</em>}</div>;
}

function Colunas({ pontos, vazio = "Sem dados no período." }: { pontos: Ponto[]; vazio?: string }) {
  if (!pontos.length) return <p className="mudo">{vazio}</p>;
  const max = Math.max(1, ...pontos.map((p) => p.value));
  const w = 560, h = 130, passo = w / pontos.length;
  const rot = (i: number) => i === 0 || i === pontos.length - 1 || (pontos.length > 8 && i === Math.floor(pontos.length / 2));
  return (
    <svg viewBox={`0 0 ${w} ${h + 24}`} className="mk-serie" role="img" aria-label={`Gráfico: ${pontos.map((p) => `${dia(p.label)} ${p.value}`).join(", ")}`}>
      {pontos.map((p, i) => (
        <g key={p.label}>
          <rect x={i * passo + 2} y={h - (p.value / max) * h} width={Math.min(34, Math.max(2, passo - 4))} height={Math.max(1, (p.value / max) * h)} rx="2"><title>{`${dia(p.label)}: ${num(p.value)}`}</title></rect>
          {rot(i) && <text x={i * passo + 2} y={h + 17} textAnchor={i === pontos.length - 1 && pontos.length > 1 ? "end" : "start"}>{dia(p.label)}</text>}
        </g>
      ))}
    </svg>
  );
}

function Barras({ pontos, vazio = "Sem dados no período." }: { pontos: Ponto[]; vazio?: string }) {
  if (!pontos.length) return <p className="mudo">{vazio}</p>;
  const max = Math.max(1, ...pontos.map((p) => p.value));
  return <ul className="mk-barras">{pontos.map((p) => <li key={p.label}><span title={p.label}>{p.label}</span><div><i style={{ width: `${(p.value / max) * 100}%` }} /></div><b>{num(p.value)}</b></li>)}</ul>;
}

function Horas({ pontos }: { pontos: Ponto[] }) {
  const max = Math.max(1, ...pontos.map((p) => p.value));
  return (
    <div className="mk-horas rp-horas" role="img" aria-label="Sessões por hora do dia, horário de Brasília">
      {pontos.map((p) => <div key={p.label} title={`${p.label}h: ${num(p.value)} sessões`}><span className="rp-n">{p.value || ""}</span><i style={{ height: `${Math.max(3, (p.value / max) * 100)}%` }} /><small>{Number(p.label) % 3 === 0 ? p.label : ""}</small></div>)}
    </div>
  );
}

/** Mapa de calor: dias da semana x horas (horário de Brasília). */
function MapaCalor({ matriz }: { matriz: number[][] }) {
  const max = Math.max(1, ...matriz.flat());
  return (
    <div className="rp-calor" role="img" aria-label="Mapa de calor de sessões por dia da semana e hora">
      <div className="rp-calor-topo"><span />{Array.from({ length: 24 }, (_, h) => <small key={h}>{h % 3 === 0 ? String(h).padStart(2, "0") : ""}</small>)}</div>
      {matriz.map((linha, d) => (
        <div className="rp-calor-linha" key={d}>
          <span>{SEMANA[d]}</span>
          {linha.map((v, h) => <i key={h} title={`${SEMANA[d]} ${horaCheia(h)}: ${num(v)} sessões`} style={{ opacity: v ? 0.2 + 0.8 * (v / max) : 1 }} className={clsx(v === 0 && "zero")} />)}
        </div>
      ))}
    </div>
  );
}

function csv(d: DetalheWifi) {
  const aspas = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const linhas = [["Data e hora (Brasília)", "Pessoa", "Aparelho (final do MAC)", "Antena", "Rede", "Situação", "Liberada às", "Visita nº", "Aceitou ofertas"].map(aspas).join(";")];
  for (const s of d.sessions) linhas.push([dataHora(s.at), s.person, s.device, s.antenna, s.ssid, s.status, s.authorizedAt ? dataHora(s.authorizedAt) : "", s.visitNumber, s.marketingOptIn ? "Sim" : "Não"].map(aspas).join(";"));
  return "﻿" + linhas.join("\r\n");
}

function baixar(d: DetalheWifi) {
  const url = URL.createObjectURL(new Blob([csv(d)], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `roteador-publico-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function Acessos({ d }: { d: DetalheWifi }) {
  const [busca, setBusca] = useState("");
  const [limite, setLimite] = useState(30);
  const filtradas = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return d.sessions;
    return d.sessions.filter((s) => [s.person, s.device, s.antenna, s.ssid, s.status, dataHora(s.at)].some((v) => v.toLowerCase().includes(q)));
  }, [d.sessions, busca]);
  return (
    <Panel title={`Cada acesso, com data e hora (${num(Math.min(d.sessions.length, d.totals.sessions))} mais recentes)`}>
      <div className="rp-tabela-barra">
        <label className="rp-busca"><Search size={14} /><input type="search" placeholder="Buscar por pessoa, aparelho, rede, data…" value={busca} onChange={(e) => { setBusca(e.target.value); setLimite(30); }} /></label>
        <button type="button" className="btn btn--outline btn--sm" onClick={() => baixar(d)} disabled={!d.sessions.length}><Download size={14} /> Baixar planilha (CSV)</button>
      </div>
      {!filtradas.length ? <p className="mudo">Nenhum acesso encontrado.</p> : (
        <div className="rp-rolagem">
          <table className="rp-tabela">
            <thead><tr><th>Data e hora</th><th>Pessoa</th><th>Aparelho</th><th>Rede</th><th>Situação</th><th>Liberada às</th><th>Visita</th><th>Ofertas</th></tr></thead>
            <tbody>
              {filtradas.slice(0, limite).map((s) => (
                <tr key={s.id}>
                  <td className="nowrap"><b>{dataHora(s.at)}</b></td>
                  <td>{s.person}</td>
                  <td title={`Antena ${s.antenna}`}>…{s.device}</td>
                  <td>{s.ssid}</td>
                  <td><span className={clsx("rp-tag", s.authorizedAt ? "ok" : "pend")}>{s.status}</span></td>
                  <td className="nowrap">{s.authorizedAt ? hora(s.authorizedAt) : "—"}</td>
                  <td>{s.visitNumber === 1 ? "1ª" : `${s.visitNumber}ª`}</td>
                  <td>{s.marketingOptIn ? "Sim" : "Não"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {filtradas.length > limite && <button type="button" className="btn btn--outline btn--sm rp-mais" onClick={() => setLimite((l) => l + 50)}>Mostrar mais ({num(filtradas.length - limite)} restantes)</button>}
    </Panel>
  );
}

const MARCAS: Record<string, string> = { acessanet: "AcessaNet", kollect: "Kollect", projecta: "Projecta", anuncie: "Anuncie aqui" };
const TIPOS: Record<string, string> = { instagram: "Instagram", site: "Site", whatsapp: "WhatsApp", links: "Links" };

/** Quantas pessoas tocaram num botão dos anúncios (Instagram, Site, WhatsApp...) na tela de espera do Wi-Fi público. */
function CliquesDosAnuncios({ c }: { c: CliquesAnuncios }) {
  return (
    <Panel title={`Cliques nos anúncios da tela de espera (${num(c.total)})`}>
      <p className="mudo">Conta quando a pessoa escolhe um botão (Instagram, Site, WhatsApp...) para ir depois de conectar. A contagem começou quando este recurso entrou no ar.</p>
      {c.total === 0 ? <p className="mudo">Nenhum clique no período.</p> : (
        <>
          <div className="mk-duas">
            <div>
              <h4>Por marca</h4>
              <Barras pontos={c.porMarca.map((m) => ({ label: `${MARCAS[m.brand] ?? m.brand} (${Object.entries(m.tipos).map(([k, v]) => `${TIPOS[k] ?? k} ${num(v)}`).join(" · ")})`, value: m.total }))} />
            </div>
            <div>
              <h4>Por tipo de botão</h4>
              <Barras pontos={Object.entries(c.porTipo).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ label: TIPOS[k] ?? k, value: v }))} />
            </div>
          </div>
          <h4>Por dia</h4>
          <Colunas pontos={c.porDia.map((x) => ({ label: x.dia, value: x.total }))} />
        </>
      )}
    </Panel>
  );
}

function Conteudo({ d }: { d: DetalheWifi }) {
  const t = d.totals;
  const semDados = t.sessions === 0;
  return (
    <>
      <div className="mk-kpis">
        <Kpi icone={MousePointerClick} valor={num(t.sessions)} titulo="Acessos no período" apoio={`média de ${num(t.averagePerDay)} por dia · ${num(t.activeDays)} dia(s) com acesso`} />
        <Kpi icone={Users} valor={num(t.uniquePeople)} titulo="Pessoas diferentes" apoio={`${num(t.newPeople)} novas · ${num(t.returningPeople)} recorrentes`} />
        <Kpi icone={Smartphone} valor={num(t.uniqueDevices)} titulo="Aparelhos diferentes" />
        <Kpi icone={CheckCircle2} valor={pct(t.authorized, t.sessions)} titulo="Liberados pela antena" apoio={`${num(t.authorized)} liberados · ${num(t.notAuthorized)} sem liberação`} />
        <Kpi icone={Clock} valor={d.peakHour ? horaCheia(d.peakHour.hour) : "—"} titulo="Horário de pico" apoio={d.peakHour ? `${num(d.peakHour.sessions)} acessos nessa hora` : undefined} />
        <Kpi icone={CalendarDays} valor={d.peakDay ? dia(d.peakDay.day) : "—"} titulo="Dia de maior movimento" apoio={d.peakDay ? `${num(d.peakDay.sessions)} acessos` : undefined} />
        <Kpi icone={UserPlus} valor={num(t.marketingOptIn)} titulo="Aceitaram receber ofertas" apoio={`${pct(t.marketingOptIn, t.uniquePeople)} das pessoas`} />
        <Kpi icone={Wifi} valor={num(t.sessionsAllTime)} titulo="Acessos desde o início" apoio={`${num(t.peopleAllTime)} cadastros no total`} />
      </div>

      <Panel title="Acessos recentes (todo o histórico)">
        <ul className="mk-lista rp-recentes">
          <li><span>Hoje</span><b>{num(t.sessionsToday)}</b></li>
          <li><span>Últimos 7 dias</span><b>{num(t.sessions7d)}</b></li>
          <li><span>Últimos 30 dias</span><b>{num(t.sessions30d)}</b></li>
          <li><span>Primeiro acesso do período</span><b>{d.firstSessionAt ? dataHora(d.firstSessionAt) : "—"}</b></li>
          <li><span>Último acesso do período</span><b>{d.lastSessionAt ? dataHora(d.lastSessionAt) : "—"}</b></li>
        </ul>
      </Panel>

      {d.cliquesAnuncios ? <CliquesDosAnuncios c={d.cliquesAnuncios} /> : null}

      {semDados ? <EmptyState icon={Wifi} title="Nenhum acesso no período">Escolha um período maior para ver o movimento do Wi-Fi público.</EmptyState> : (
        <>
          <div className="mk-duas">
            <Panel title="Acessos por dia"><Colunas pontos={d.byDay.map((x) => ({ label: x.day, value: x.sessions }))} /></Panel>
            <Panel title="Pessoas diferentes por dia"><Colunas pontos={d.byDay.map((x) => ({ label: x.day, value: x.people }))} /></Panel>
          </div>
          <div className="mk-duas">
            <Panel title="Acessos por hora do dia (horário de Brasília)"><Horas pontos={d.byHour} /></Panel>
            <Panel title="Acessos por dia da semana"><Barras pontos={d.byWeekday} /></Panel>
          </div>
          <Panel title="Mapa de calor: dia da semana × hora"><MapaCalor matriz={d.heatmap} /></Panel>
          <div className="mk-duas">
            <Panel title="Por antena"><Barras pontos={d.byAntenna} /></Panel>
            <Panel title="Por rede (SSID)"><Barras pontos={d.bySsid} /></Panel>
          </div>
          <div className="mk-duas">
            <Panel title="Situação dos acessos"><Barras pontos={d.byStatus} /></Panel>
            <Panel title="Quantas vezes cada pessoa acessou"><Barras pontos={d.visitsPerPerson} /></Panel>
          </div>
          <Panel title="Dia a dia">
            <div className="rp-rolagem">
              <table className="rp-tabela">
                <thead><tr><th>Dia</th><th>Acessos</th><th>Pessoas</th><th>Liberados</th></tr></thead>
                <tbody>{[...d.byDay].reverse().map((x) => <tr key={x.day}><td><b>{diaCompleto(x.day)}</b></td><td>{num(x.sessions)}</td><td>{num(x.people)}</td><td>{num(x.authorized)} ({pct(x.authorized, x.sessions)})</td></tr>)}</tbody>
              </table>
            </div>
          </Panel>
          <Acessos d={d} />
        </>
      )}
      {d.truncated && <p className="mk-nota">O período tem mais acessos do que o limite de leitura; escolha um período menor para ver todos.</p>}
      <p className="mk-nota">Todos os horários são de Brasília. A pessoa aparece só com primeiro nome e inicial do sobrenome, e o aparelho só pelo final do endereço (MAC): não há e-mail nem telefone nesta aba (os contatos de quem aceitou ofertas ficam na aba “Aceitaram ofertas”). “Liberado” quer dizer que a antena chegou a liberar a internet depois do cadastro.</p>
    </>
  );
}

function baixarOfertas(o: Ofertas) {
  const aspas = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const linhas = [["Nome", "E-mail", "Telefone", "Aceitou em (Brasília)", "Cadastrado em", "Rede", "Acessos", "Último acesso"].map(aspas).join(";")];
  for (const l of o.items) linhas.push([l.name, l.email, telefone(l.phone), dataHora(l.consentAt), dataHora(l.registeredAt), l.ssid, l.visits, l.lastAccessAt ? dataHora(l.lastAccessAt) : ""].map(aspas).join(";"));
  const url = URL.createObjectURL(new Blob(["\uFEFF" + linhas.join("\r\n")], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `aceitaram-ofertas-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Aba "Aceitaram ofertas": nomes de quem marcou a caixa de promoções e ofertas ao se cadastrar no Wi-Fi público. */
function AceitaramOfertas() {
  const { data: o, isLoading, error, isFetching, refetch } = useOfertasWifi(true);
  const [busca, setBusca] = useState("");
  const [limite, setLimite] = useState(50);
  const mensagem = error ? errorMessage(error) : "";
  const lista = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return (o?.items ?? []).filter((l) => !q || l.name.toLowerCase().includes(q) || l.email.toLowerCase().includes(q) || l.phone.includes(q.replace(/\D/g, "") || "\u0000") || l.ssid.toLowerCase().includes(q));
  }, [o, busca]);
  if (isLoading) return <Skeleton lines={6} />;
  if (mensagem) return <EmptyState icon={AlertTriangle} title="Não foi possível carregar a lista" tone="warn">{mensagem}</EmptyState>;
  if (!o) return null;
  const hoje = new Date().toLocaleDateString("pt-BR", { timeZone: FUSO });
  const hojeN = o.items.filter((l) => new Date(l.consentAt).toLocaleDateString("pt-BR", { timeZone: FUSO }) === hoje).length;
  return (
    <>
      <div className="mk-kpis">
        <Kpi icone={Megaphone} valor={num(o.total)} titulo="Aceitaram promoções e ofertas" apoio={`${num(hojeN)} hoje`} />
        <Kpi icone={Clock} valor={o.items[0] ? dataHora(o.items[0].consentAt).slice(0, 10) : "—"} titulo="Último aceite" apoio={o.items[0] ? `${o.items[0].name} às ${hora(o.items[0].consentAt)}` : undefined} />
      </div>
      <Panel title={`Quem aceitou receber promoções e ofertas — dados do cadastro (${num(lista.length)})`}>
        <div className="rp-tabela-barra">
          <label className="rp-busca"><Search size={14} /><input type="search" placeholder="Buscar por nome, e-mail, telefone ou rede…" value={busca} onChange={(e) => { setBusca(e.target.value); setLimite(50); }} /></label>
          <span className="grow" />
          <button type="button" className="btn btn--outline btn--sm" onClick={() => void refetch()} disabled={isFetching}><RefreshCw size={14} className={clsx(isFetching && "girando")} /> Atualizar</button>
          <button type="button" className="btn btn--outline btn--sm" onClick={() => baixarOfertas(o)} disabled={!o.items.length}><Download size={14} /> Baixar planilha (CSV)</button>
        </div>
        {!lista.length ? <p className="mudo">Ninguém encontrado.</p> : (
          <div className="rp-rolagem">
            <table className="rp-tabela">
              <thead><tr><th>Nome</th><th>E-mail</th><th>Telefone</th><th>Aceitou em</th><th>Cadastrado em</th><th>Rede</th><th>Acessos</th><th>Último acesso</th></tr></thead>
              <tbody>
                {lista.slice(0, limite).map((l) => (
                  <tr key={l.id}>
                    <td><b>{l.name || "—"}</b></td>
                    <td>{l.email ? <a href={`mailto:${l.email}`}>{l.email}</a> : "—"}</td>
                    <td className="nowrap">{telefone(l.phone)}</td>
                    <td className="nowrap">{dataHora(l.consentAt)}</td>
                    <td className="nowrap">{dataHora(l.registeredAt).slice(0, 10)}</td>
                    <td>{l.ssid}</td>
                    <td>{num(l.visits)}</td>
                    <td className="nowrap">{l.lastAccessAt ? dataHora(l.lastAccessAt) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {lista.length > limite && <button type="button" className="btn btn--outline btn--sm rp-mais" onClick={() => setLimite((n) => n + 100)}>Mostrar mais ({num(lista.length - limite)} restantes)</button>}
      </Panel>
      <p className="mk-nota">São as pessoas que marcaram a caixa “quero receber promoções e ofertas” ao se cadastrar no Wi-Fi público (e não desfizeram depois). A lista traz os dados do cadastro (nome, e-mail e telefone) só de quem aceitou. Use apenas para contato de marketing, como combinado no consentimento, e não repasse a terceiros.</p>
    </>
  );
}

export default function RoteadorPublico() {
  const [aba, setAba] = useState<"resumo" | "ofertas">("resumo");
  const [periodo, setPeriodo] = useState<Periodo>("30d");
  const [de, setDe] = useState(() => new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10));
  const [ate, setAte] = useState(() => new Date().toISOString().slice(0, 10));
  const { data: d, isLoading, error, isFetching, refetch } = useDetalheWifi(periodo, de, ate);
  const mensagem = error ? errorMessage(error) : "";
  return (
    <div className="page marketing-page">
      <PageHeader icon={Router} title="Roteador público" description="Quem acessou o Wi-Fi público da AcessaNet: horários, totais e cada acesso." />
      <div className="marketing-abas" role="tablist" aria-label="Roteador público">
        <button role="tab" aria-selected={aba === "resumo"} className={clsx("marketing-aba", aba === "resumo" && "on")} onClick={() => setAba("resumo")}><Wifi size={15} />Acessos</button>
        <button role="tab" aria-selected={aba === "ofertas"} className={clsx("marketing-aba", aba === "ofertas" && "on")} onClick={() => setAba("ofertas")}><Megaphone size={15} />Aceitaram ofertas</button>
      </div>
      {aba === "ofertas" ? <div className="mk-site"><AceitaramOfertas /></div> : (
      <div className="mk-site">
        <div className="mk-barra">
          <div className="mk-periodos" role="tablist" aria-label="Período">
            {PERIODOS.map(([id, r]) => <button key={id} role="tab" aria-selected={periodo === id} className={clsx(periodo === id && "on")} onClick={() => setPeriodo(id)}>{r}</button>)}
          </div>
          {periodo === "custom" && (
            <div className="mk-datas"><CalendarDays size={15} />
              <input type="date" aria-label="Data inicial" value={de} max={ate} onChange={(e) => setDe(e.target.value)} /> até
              <input type="date" aria-label="Data final" value={ate} min={de} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setAte(e.target.value)} />
            </div>
          )}
          <span className="grow" />
          {d && <small className="mudo"><Clock size={12} /> Atualizado às {hora(d.generatedAt)}</small>}
          <button type="button" className="btn btn--outline btn--sm" onClick={() => void refetch()} disabled={isFetching}><RefreshCw size={14} className={clsx(isFetching && "girando")} /> Atualizar</button>
        </div>
        {isLoading ? <Skeleton lines={8} /> : mensagem ? (
          <EmptyState icon={AlertTriangle} title="Não foi possível carregar os dados do Wi-Fi público" tone="warn">{mensagem}</EmptyState>
        ) : d ? <Conteudo d={d} /> : null}
      </div>
      )}
    </div>
  );
}
