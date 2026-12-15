import AvisoSemColeta from "./AvisoSemColeta";
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, ArrowLeft, CheckCircle2, Copy, RefreshCw, Router as RouterIcon, Search, ShieldAlert } from "lucide-react";
import { clsx } from "clsx";
import { Button } from "../../components/ui/button";
import { Badge, EmptyState, Segmented, Skeleton } from "../../components/ui/primitives";
import { errorMessage } from "../../services/api";
import { useFuncoes } from "../../services/funcoes";
import {
  haQuanto,
  useBuscaOnus,
  useFichaOnu,
  useNomesClientes,
  useSaudeBase,
  type FaixaSinal,
  type FichaOnu,
  type OnuLinha,
  type PontoSinal,
} from "../../services/redeOlt";

const DBM = -27;
const milhar = (n = 0) => n.toLocaleString("pt-BR");
const dbm = (v: number | null | undefined) => (v === null || v === undefined ? "—" : `${v.toFixed(1).replace(".", ",")} dBm`);
const dataHora = (iso: string | null) => (iso ? new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—");
const local = (o: Pick<OnuLinha, "olt" | "slot" | "pon">) => `${o.olt || "OLT"} · ${o.slot}/${o.pon}`;

const FAIXAS: readonly (readonly [FaixaSinal, string, string])[] = [
  ["bom", "Bom", "ok"],
  ["baixo", "Baixo", "warn"],
  ["critico", "Crítico", "crit"],
  ["alto", "Alto demais", "info"],
  ["sem_leitura", "Sem leitura", "neutral"],
];
const ROTULO_FAIXA: Record<string, string> = { bom: "bom", baixo: "baixo", critico: "crítico", alto: "alto demais", sem_leitura: "sem leitura", offline: "sem contato" };
const tomDoSinal = (v: number | null, limite: number, alto: number) =>
  v === null ? "neutral" : v > alto ? "info" : v <= limite ? "crit" : v <= limite + 2 ? "warn" : "ok";

function PilulaSinal({ v, limite, alto }: { v: number | null; limite: number; alto: number }) {
  return <span className={clsx("sbase-pilula", `tom-${tomDoSinal(v, limite, alto)}`)}>{dbm(v)}</span>;
}

// ---------- painel ----------
function Cartao({ valor, titulo, sub, tom, onClick, ativo }: { valor: number; titulo: string; sub?: string; tom?: string; onClick?: () => void; ativo?: boolean }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag type={onClick ? "button" : undefined} className={clsx("sbase-cartao", tom && `tom-${tom}`, onClick && "clicavel", ativo && "ativo")} onClick={onClick}>
      <strong>{milhar(valor)}</strong>
      <span>{titulo}</span>
      {sub ? <small>{sub}</small> : null}
    </Tag>
  );
}

function BuscaOnu({ abrir }: { abrir: (id: string) => void }) {
  const [texto, setTexto] = useState("");
  const [termo, setTermo] = useState("");
  const q = useBuscaOnus(termo);
  const enviar = (e: FormEvent) => { e.preventDefault(); setTermo(texto); };
  return (
    <div className="sbase-busca">
      <form onSubmit={enviar} role="search">
        <Search size={15} aria-hidden="true" />
        <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar ONU por série ou contrato" aria-label="Buscar ONU por série ou contrato" />
        <Button type="submit" size="sm" disabled={texto.trim().length < 3}>Buscar</Button>
      </form>
      {termo.trim().length >= 3 ? (
        q.isPending ? <p className="muted">Procurando…</p>
          : q.isError ? <p className="muted">{errorMessage(q.error)}</p>
          : !q.data?.length ? <p className="muted">Nenhuma ONU com "{termo.trim()}".</p>
          : (
            <ul className="sbase-busca-lista">
              {q.data.map((o) => (
                <li key={o.idOlt}>
                  <button type="button" onClick={() => abrir(o.idOlt)}>
                    <span><strong>{o.serie}</strong> {o.contrato ? `· contrato ${o.contrato}` : "· sem contrato"}</span>
                    <span className="muted">{local(o)} · {o.status || "—"} · {dbm(o.rxOnu)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )
      ) : null}
    </div>
  );
}

function Painel({ abrir }: { abrir: (id: string) => void }) {
  const q = useSaudeBase(DBM, true);
  const [lista, setLista] = useState<"piores" | "altos">("piores");
  const d = q.data;
  const linhas = (lista === "piores" ? d?.piores : d?.altos) ?? [];
  const nomes = useNomesClientes(linhas.map((o) => o.contrato));
  if (q.isPending) {
    return (
      <div className="rede-lista" aria-busy="true">
        <p className="muted">Lendo o sinal de todas as ONUs (a primeira leitura leva cerca de 20 segundos)…</p>
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
    );
  }
  if (q.isError) {
    return <EmptyState icon={ShieldAlert} tone="warn" title="Não foi possível consultar a rede" action={<Button onClick={() => void q.refetch()}>Tentar de novo</Button>}>{errorMessage(q.error)}</EmptyState>;
  }
  if (!d?.configurada) return <EmptyState icon={ShieldAlert} tone="warn" title="OLT Cloud ainda não configurada">O servidor do Chat precisa das credenciais da OLT Cloud.</EmptyState>;

  const dist = d.distribuicao ?? { bom: 0, baixo: 0, critico: 0, alto: 0, sem_leitura: 0 };
  const limite = d.limite ?? DBM;
  const alto = d.limiteAlto ?? -8;
  const atencao = dist.critico + dist.alto;
  const maiorFaixa = Math.max(1, ...Object.values(dist));
  const tudoBem = atencao === 0;

  return (
    <section className="sbase" aria-label="Saúde do sinal da base">
      <AvisoSemColeta olts={d.semColeta} />
      <div className={clsx("sbase-faixa", tudoBem ? "tom-ok" : "tom-warn")}>
        <div className="sbase-faixa-icone" aria-hidden="true">{tudoBem ? <CheckCircle2 size={24} /> : <AlertTriangle size={24} />}</div>
        <div className="sbase-faixa-texto">
          <h2>{tudoBem ? "Sinal da base em ordem." : `Base no ar, com ${milhar(atencao)} ponto${atencao === 1 ? "" : "s"} de atenção.`}</h2>
          <div className="sbase-chips">
            <span className="sbase-chip">OLT Cloud: lido {haQuanto(d.atualizadoEm ?? null)}</span>
            <span className="sbase-chip">Crítico: {String(limite).replace(".", ",")} dBm ou pior</span>
          </div>
        </div>
        <div className="sbase-faixa-num">
          <div><strong>{milhar(d.online)}</strong><span>online de {milhar(d.clientes)} clientes</span></div>
          <div><strong>{milhar(d.total)}</strong><span>ONUs na OLT Cloud</span></div>
        </div>
        <Button variant="outline" size="sm" disabled={q.isFetching} onClick={() => void q.refetch()} title="Ler de novo">
          <RefreshCw size={15} className={clsx(q.isFetching && "girando")} />
        </Button>
      </div>

      <BuscaOnu abrir={abrir} />

      <div className="sbase-cartoes">
        <Cartao valor={d.total ?? 0} titulo="ONUs no total" sub="na OLT Cloud" />
        <Cartao valor={d.online ?? 0} titulo="online" sub="clientes com contrato" tom="ok" />
        <Cartao valor={d.semContato ?? 0} titulo="sem contato" sub="cliente com ONU offline" tom={d.semContato ? "warn" : undefined} />
        <Cartao valor={dist.baixo + dist.critico} titulo="com sinal ruim" sub={`${milhar(dist.critico)} crítico${dist.critico === 1 ? "" : "s"}`} tom={dist.critico ? "crit" : dist.baixo ? "warn" : undefined} onClick={() => setLista("piores")} ativo={lista === "piores"} />
        <Cartao valor={d.semCliente ?? 0} titulo="sem cliente ligado" sub="ONU sem contrato" />
        <Cartao valor={dist.alto} titulo="sinal alto demais" sub="possível saturação" tom={dist.alto ? "info" : undefined} onClick={() => setLista("altos")} ativo={lista === "altos"} />
        <Cartao valor={dist.sem_leitura} titulo="sem leitura de sinal" sub="online, mas sem medida" />
      </div>

      <div className="sbase-grade">
        <div className="panel sbase-bloco">
          <div className="sbase-bloco-topo">
            <h3>{lista === "piores" ? "Pior sinal" : "Sinal alto demais"}</h3>
            <Segmented label="Lista" value={lista} options={[["piores", "Pior sinal"], ["altos", "Alto demais"]] as const} onChange={setLista} />
          </div>
          {!linhas.length ? (
            <p className="muted sbase-vazio">{lista === "piores" ? "Nenhum cliente online com sinal baixo ou crítico." : `Nenhuma ONU acima de ${alto} dBm.`}</p>
          ) : (
            <table className="rede-tabela sbase-tabela">
              <thead><tr><th>Cliente / série</th><th>OLT · slot/PON</th><th>Sinal na ONU</th><th>Sinal na OLT</th></tr></thead>
              <tbody>
                {linhas.map((o) => (
                  <tr key={o.idOlt} className="rede-linha-clicavel" onClick={() => abrir(o.idOlt)} tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter") abrir(o.idOlt); }}>
                    <td>
                      <div className="sbase-cliente">{nomes.data?.[o.contrato] || `Contrato ${o.contrato}`}</div>
                      <div className="sbase-serie">{o.serie}{nomes.data?.[o.contrato] ? ` · contrato ${o.contrato}` : ""}</div>
                    </td>
                    <td>{local(o)}</td>
                    <td><PilulaSinal v={o.rxOnu} limite={limite} alto={alto} /></td>
                    <td><PilulaSinal v={o.rxOlt === null ? null : o.rxOlt} limite={limite - 3} alto={alto} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="panel sbase-bloco">
          <div className="sbase-bloco-topo"><h3>Distribuição do sinal</h3></div>
          <ul className="sbase-dist">
            {FAIXAS.map(([k, rotulo, tom]) => (
              <li key={k}>
                <span>{rotulo}</span>
                <span className="sbase-dist-barra"><i className={`tom-${tom}`} style={{ width: `${(dist[k] / maiorFaixa) * 100}%` }} /></span>
                <strong>{milhar(dist[k])}</strong>
              </li>
            ))}
          </ul>
          <p className="muted sbase-legenda">
            Só clientes online. Bom: acima de {limite + 2} dBm. Baixo: de {limite + 2} a {limite} dBm. Crítico: {limite} dBm ou pior (ou sinal de subida 3 dB abaixo disso). Alto demais: acima de {alto} dBm.
          </p>
        </div>
      </div>
    </section>
  );
}

// ---------- gráfico ----------
function GraficoSinal({ pontos, limite, alto }: { pontos: PontoSinal[]; limite: number; alto: number }) {
  const [foco, setFoco] = useState<number | null>(null);
  const L = 44, R = 12, T = 12, B = 26, W = 760, H = 240;
  const geo = useMemo(() => {
    const valores = pontos.flatMap((p) => [p.rxOnu, p.rxOlt, p.txOnu]).filter((v): v is number => v !== null);
    const brutoMax = Math.max(4, ...valores) + 1;
    const brutoMin = Math.min(limite - 3, ...valores) - 1;
    const passo = brutoMax - brutoMin > 40 ? 10 : 5;
    const max = Math.ceil(brutoMax / passo) * passo;
    const min = Math.floor(brutoMin / passo) * passo;
    const t0 = Date.parse(pontos[0]?.em ?? "");
    const t1 = Date.parse(pontos.at(-1)?.em ?? "");
    const x = (iso: string) => (pontos.length < 2 || t1 === t0 ? L + (W - L - R) / 2 : L + ((Date.parse(iso) - t0) / (t1 - t0)) * (W - L - R));
    const y = (v: number) => T + ((max - v) / (max - min)) * (H - T - B);
    const caminho = (campo: "rxOnu" | "rxOlt" | "txOnu") => {
      let d = "";
      let solto = true;
      for (const p of pontos) {
        const v = p[campo];
        if (v === null) { solto = true; continue; }
        d += `${solto ? "M" : "L"}${x(p.em).toFixed(1)},${y(v).toFixed(1)}`;
        solto = false;
      }
      return d;
    };
    const marcas: number[] = [];
    for (let v = max; v >= min; v -= passo) marcas.push(v);
    const datas = pontos.filter((_, i) => i % Math.max(1, Math.ceil(pontos.length / 6)) === 0);
    return { x, y, caminho, marcas, datas };
  }, [pontos, limite]);
  const pf = foco !== null ? pontos[foco] : null;

  return (
    <div className="sbase-grafico">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Sinal óptico nos últimos dias"
        onMouseLeave={() => setFoco(null)}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * W;
          let melhor = 0;
          pontos.forEach((p, i) => { if (Math.abs(geo.x(p.em) - px) < Math.abs(geo.x(pontos[melhor].em) - px)) melhor = i; });
          setFoco(pontos.length ? melhor : null);
        }}
      >
        {geo.marcas.map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={geo.y(v)} y2={geo.y(v)} className="grade" />
            <text x={L - 8} y={geo.y(v) + 4} textAnchor="end" className="eixo">{v}</text>
          </g>
        ))}
        <line x1={L} x2={W - R} y1={geo.y(limite + 2)} y2={geo.y(limite + 2)} className="limite atencao" />
        <line x1={L} x2={W - R} y1={geo.y(limite)} y2={geo.y(limite)} className="limite critico" />
        {alto < geo.marcas[0] ? <line x1={L} x2={W - R} y1={geo.y(alto)} y2={geo.y(alto)} className="limite alto" /> : null}
        {geo.datas.map((p) => (
          <text key={p.em} x={geo.x(p.em)} y={H - 6} textAnchor="middle" className="eixo">
            {new Date(p.em).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}
          </text>
        ))}
        <path d={geo.caminho("txOnu")} className="serie tx" />
        <path d={geo.caminho("rxOlt")} className="serie rx-olt" />
        <path d={geo.caminho("rxOnu")} className="serie rx-onu" />
        {pf ? (
          <g>
            <line x1={geo.x(pf.em)} x2={geo.x(pf.em)} y1={T} y2={H - B} className="foco" />
            {pf.rxOnu !== null ? <circle cx={geo.x(pf.em)} cy={geo.y(pf.rxOnu)} r={4} className="ponto rx-onu" /> : null}
            {pf.rxOlt !== null ? <circle cx={geo.x(pf.em)} cy={geo.y(pf.rxOlt)} r={3.5} className="ponto rx-olt" /> : null}
          </g>
        ) : null}
      </svg>
      {pf ? (
        <div className="sbase-dica" role="status">
          <strong>{dataHora(pf.em)}</strong> · ONU {dbm(pf.rxOnu)} · OLT {dbm(pf.rxOlt)} · TX {dbm(pf.txOnu)}{pf.temperatura !== null ? ` · ${pf.temperatura} °C` : ""}
        </div>
      ) : null}
      <div className="sbase-grafico-legenda">
        <span><i className="rx-onu" /> Sinal na ONU (recebido)</span>
        <span><i className="rx-olt" /> Sinal na OLT (subida)</span>
        <span><i className="tx" /> TX da ONU</span>
        <span><i className="atencao tracejado" /> atenção</span>
        <span><i className="critico tracejado" /> crítico</span>
      </div>
    </div>
  );
}

// ---------- ficha ----------
function Linha({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return <div className="sbase-linha"><span>{rotulo}</span><strong>{children}</strong></div>;
}

export function Ficha({ id, voltar, rotuloVoltar = "Voltar ao painel" }: { id: string; voltar: () => void; rotuloVoltar?: string }) {
  const q = useFichaOnu(id, DBM);
  const f = q.data;
  const nomes = useNomesClientes(f?.contrato ? [f.contrato] : []);
  const { pode } = useFuncoes();
  const navigate = useNavigate();
  const [copiado, setCopiado] = useState(false);
  const topo = (
    <div className="sbase-ficha-topo">
      <Button variant="ghost" size="sm" onClick={voltar}><ArrowLeft size={15} /> {rotuloVoltar}</Button>
    </div>
  );
  if (q.isPending) return <div className="sbase">{topo}<Skeleton className="h-28" /><Skeleton className="h-28" /></div>;
  if (q.isError || !f) {
    return <div className="sbase">{topo}<EmptyState icon={ShieldAlert} tone="warn" title="Não foi possível abrir a ONU" action={<Button onClick={() => void q.refetch()}>Tentar de novo</Button>}>{errorMessage(q.error)}</EmptyState></div>;
  }
  const nome = f.contrato ? nomes.data?.[f.contrato] : undefined;
  const historico = f.historico ?? [];
  const tomFaixa = f.faixa === "critico" ? "crit" : f.faixa === "baixo" || f.faixa === "offline" ? "warn" : f.faixa === "alto" ? "info" : f.faixa === "bom" ? "ok" : "neutral";
  const minimo = historico.reduce<number | null>((m, p) => (p.rxOnu !== null && (m === null || p.rxOnu < m) ? p.rxOnu : m), null);
  const primeiro = historico.find((p) => p.rxOnu !== null)?.rxOnu ?? null;
  const ultimo = [...historico].reverse().find((p) => p.rxOnu !== null)?.rxOnu ?? null;
  const variacao = primeiro !== null && ultimo !== null ? ultimo - primeiro : null;

  return (
    <section className="sbase" aria-label={`Ficha da ONU ${f.serie}`}>
      {topo}
      <div className={clsx("sbase-faixa", `tom-${tomFaixa}`)}>
        <div className="sbase-faixa-icone" aria-hidden="true"><RouterIcon size={22} /></div>
        <div className="sbase-faixa-texto">
          <h2>{nome || (f.contrato ? `Contrato ${f.contrato}` : "ONU sem contrato")}</h2>
          <div className="sbase-chips">
            <span className="sbase-chip">Série {f.serie}</span>
            {f.contrato ? <span className="sbase-chip">Contrato {f.contrato}</span> : null}
            <span className="sbase-chip">{local(f)}</span>
            <Badge tone={tomFaixa}>Sinal {ROTULO_FAIXA[f.faixa] ?? f.faixa}</Badge>
          </div>
        </div>
        <div className="sbase-faixa-acoes">
          {f.contrato && pode("roteador") ? (
            <Button size="sm" onClick={() => navigate(`/roteador?contrato=${encodeURIComponent(f.contrato)}`)}><RouterIcon size={15} /> Abrir roteador</Button>
          ) : null}
          <Button
            variant="ghost"
            size="sm"
            onClick={async () => { await window.desktop?.copyText(f.serie); setCopiado(true); setTimeout(() => setCopiado(false), 2000); }}
          >
            <Copy size={14} /> {copiado ? "Série copiada" : "Copiar série"}
          </Button>
        </div>
      </div>

      <div className="sbase-grade">
        <div className="panel sbase-bloco">
          <div className="sbase-bloco-topo"><h3>Sinal óptico ({f.dias} dias)</h3></div>
          <div className="sbase-medidas">
            <div><PilulaSinal v={f.rxOnu} limite={f.limite} alto={f.limiteAlto} /><span>RX na ONU</span></div>
            <div><strong>{dbm(f.rxOlt)}</strong><span>RX na OLT</span></div>
            <div><strong>{dbm(f.txOnu)}</strong><span>TX da ONU</span></div>
            <div><strong>{f.temperatura !== null ? `${f.temperatura} °C` : "—"}</strong><span>temperatura</span></div>
          </div>
          {historico.length ? (
            <GraficoSinal pontos={historico} limite={f.limite} alto={f.limiteAlto} />
          ) : (
            <p className="muted sbase-vazio">{f.historicoErro ? `Histórico indisponível agora: ${f.historicoErro}` : "A OLT Cloud ainda não tem histórico desta ONU."}</p>
          )}
          {historico.length && variacao !== null ? (
            <p className={clsx("sbase-resumo-hist", Math.abs(variacao) >= 2 && "alerta")}>
              {Math.abs(variacao) < 1
                ? `Sinal estável no período (pior leitura: ${dbm(minimo)}).`
                : variacao < 0
                  ? `O sinal piorou ${Math.abs(variacao).toFixed(1).replace(".", ",")} dB no período (pior leitura: ${dbm(minimo)}). Vale conferir fibra e conectores.`
                  : `O sinal melhorou ${variacao.toFixed(1).replace(".", ",")} dB no período.`}
            </p>
          ) : null}
        </div>

        <div className="sbase-coluna">
          <div className="panel sbase-bloco">
            <div className="sbase-bloco-topo"><h3>Cliente (SGP)</h3></div>
            <Linha rotulo="Nome">{f.contrato ? nome || (nomes.isPending ? "…" : "—") : "Sem contrato"}</Linha>
            <Linha rotulo="Contrato">{f.contrato || "—"}</Linha>
          </div>
          <div className="panel sbase-bloco">
            <div className="sbase-bloco-topo"><h3>Equipamento</h3></div>
            <Linha rotulo="Série">{f.serie || "—"}</Linha>
            <Linha rotulo="Situação">{f.status || "—"}</Linha>
            <Linha rotulo="OLT">{f.olt || "—"}</Linha>
            <Linha rotulo="Slot / PON">{f.slot}/{f.pon}</Linha>
            <Linha rotulo="No ar desde">{dataHora(f.noArDesde)}</Linha>
            <Linha rotulo="Última queda">{f.ultimaQueda ? `${dataHora(f.ultimaQueda)} (${haQuanto(f.ultimaQueda)})` : "—"}</Linha>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function SaudeSinal() {
  const [ficha, setFicha] = useState<string | null>(null);
  return ficha ? <Ficha id={ficha} voltar={() => setFicha(null)} /> : <Painel abrir={setFicha} />;
}
