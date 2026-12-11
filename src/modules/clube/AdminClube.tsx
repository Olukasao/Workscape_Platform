import { useMemo, useState, type FormEvent } from "react";
import { Bike, CheckCircle2, FileText, Gamepad2, MessageCircle, Monitor, Pencil, Phone, Plus, Smartphone, Ticket, Trophy, Tv } from "lucide-react";
import { Badge, EmptyState, Panel, Skeleton, type Tone } from "../../components/ui/primitives";
import { Button } from "../../components/ui/button";
import { errorMessage } from "../../services/api";
import { regulamentoSorteio, useAcaoClube, useSorteios, type AcaoSorteio, type EstadoSorteio, type GanhadorSorteio, type PremioSorteio, type Sorteio } from "./api";

/**
 * Sorteios, prêmios e ganhadores do Clube de Vantagens (teste), as mesmas ações do Admin do site.
 * Ninguém escolhe ganhador: "Apurar" congela a lista de números e o sistema sorteia sozinho.
 */
const FUSO = "America/Sao_Paulo";
const data = (v: string | null, hora = false) =>
  v ? new Date(v).toLocaleString("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit", year: "numeric", ...(hora ? { hour: "2-digit", minute: "2-digit" } : {}) }) : "—";
const num = (n: number) => new Intl.NumberFormat("pt-BR").format(n);
const brl = (c: number | null) => (c == null ? "" : (c / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const lucky = (n: number) => { const s = String(n).padStart(6, "0"); return `${s.slice(0, 3)}.${s.slice(3)}`; };

const ESTADO: Record<EstadoSorteio, [string, Tone]> = {
  DRAFT: ["Rascunho", "neutral"],
  SANDBOX_TESTING: ["Rascunho", "neutral"],
  SCHEDULED: ["Agendado", "info"],
  ACTIVE: ["Participações abertas", "ok"],
  PAUSED: ["Pausado", "warn"],
  CLOSED: ["Encerrado: falta apurar", "warn"],
  SNAPSHOT_LOCKED: ["Apurando", "info"],
  DRAWN: ["Apurado", "live"],
  ARCHIVED: ["Arquivado", "neutral"],
};

const ACAO: Record<AcaoSorteio, { label: string; variant: "default" | "outline" | "danger"; confirmar: string }> = {
  publicar: { label: "Publicar", variant: "default", confirmar: "Publicar este sorteio? Depois de publicado, prêmios, datas e regulamento ficam travados (dá para voltar para rascunho enquanto não abrir)." },
  abrir: { label: "Abrir participações", variant: "default", confirmar: "Abrir as participações agora? Os pagamentos em dia passam a gerar números da sorte." },
  pausar: { label: "Pausar", variant: "outline", confirmar: "Pausar o sorteio? Novos números param de ser gerados até reabrir." },
  encerrar: { label: "Encerrar participações", variant: "outline", confirmar: "Encerrar as participações? Não dá para reabrir. O próximo passo é apurar." },
  apurar: { label: "Apurar ganhadores", variant: "default", confirmar: "Apurar agora? O sistema congela a lista de números e sorteia os ganhadores sozinho. Não dá para desfazer nem sortear de novo." },
  voltar_rascunho: { label: "Voltar para rascunho", variant: "outline", confirmar: "Voltar para rascunho para editar prêmios, datas ou regulamento?" },
  arquivar: { label: "Arquivar", variant: "danger", confirmar: "Arquivar este sorteio? Ele some do site e desta lista." },
};

const IMAGENS: Record<string, [string, typeof Tv]> = {
  "/prizes/tv.svg": ["TV", Tv],
  "/prizes/console.svg": ["Videogame", Gamepad2],
  "/prizes/phone.svg": ["Celular", Smartphone],
  "/prizes/moto.svg": ["Moto", Bike],
  "/prizes/setup.svg": ["Computador", Monitor],
  "/prizes/ticket.svg": ["Vale / outro", Ticket],
};
function IconePremio({ src, size = 22 }: { src: string | null; size?: number }) {
  const Icone = IMAGENS[src ?? ""]?.[1] ?? Ticket;
  return <span className="clb-adm-ico"><Icone size={size} /></span>;
}

/** datetime-local (horário do computador) <-> ISO */
function paraCampo(v: string | null) {
  if (!v) return "";
  const d = new Date(v);
  const p = (x: number) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
const paraIso = (v: string) => new Date(v).toISOString();

function Aviso({ erro, children }: { erro?: boolean; children: React.ReactNode }) {
  return <p className={erro ? "clb-ws-erro clb-adm-msg" : "clb-ws-ok clb-adm-msg"} role={erro ? "alert" : "status"}>{erro ? null : <CheckCircle2 size={15} />}{children}</p>;
}

/* ------------------------------ Sorteios ------------------------------ */

function FormSorteio({ sorteio, onFim }: { sorteio?: Sorteio; onFim: (msg?: string) => void }) {
  const criar = useAcaoClube<{ id: string }>("/campanhas");
  const editar = useAcaoClube("/campanhas/editar");
  const m = sorteio ? editar : criar;
  const [f, setF] = useState({
    title: sorteio?.title ?? "",
    summary: sorteio?.summary ?? "",
    startsAt: paraCampo(sorteio?.startsAt ?? null),
    endsAt: paraCampo(sorteio?.endsAt ?? null),
    drawAt: paraCampo(sorteio?.drawAt ?? null),
    winnersCount: String(sorteio?.winnersCount ?? 1),
  });
  const [erro, setErro] = useState("");
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));

  function enviar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    if (new Date(f.endsAt) <= new Date(f.startsAt)) return setErro("O fim das participações precisa ser depois do início.");
    if (new Date(f.drawAt) < new Date(f.endsAt)) return setErro("A apuração precisa ser depois do fim das participações.");
    const corpo = { title: f.title.trim(), summary: f.summary.trim(), startsAt: paraIso(f.startsAt), endsAt: paraIso(f.endsAt), drawAt: paraIso(f.drawAt), winnersCount: Number(f.winnersCount) };
    m.mutate(sorteio ? { campaignId: sorteio.id, ...corpo } : corpo, {
      onSuccess: () => onFim(sorteio ? "Sorteio atualizado." : "Sorteio criado como rascunho. Agora cadastre os prêmios na aba Prêmios."),
    });
  }

  return (
    <form className="clb-adm-form" onSubmit={enviar}>
      <label className="field"><span>Nome do sorteio</span><input value={f.title} onChange={set("title")} required minLength={3} maxLength={140} placeholder="Ex.: Sorteio de Natal AcessaNet" autoFocus /></label>
      <label className="field"><span>Resumo (aparece no site)</span><textarea value={f.summary} onChange={set("summary")} required minLength={3} maxLength={400} rows={2} placeholder="Ex.: Pague sua fatura em dia e concorra a uma Smart TV." /></label>
      <div className="clb-adm-grade">
        <label className="field"><span>Participações abrem</span><input type="datetime-local" value={f.startsAt} onChange={set("startsAt")} required /></label>
        <label className="field"><span>Participações fecham</span><input type="datetime-local" value={f.endsAt} onChange={set("endsAt")} required /></label>
        <label className="field"><span>Data da apuração</span><input type="datetime-local" value={f.drawAt} onChange={set("drawAt")} required /></label>
        <label className="field"><span>Quantos ganhadores</span><input type="number" min={1} max={20} value={f.winnersCount} onChange={set("winnersCount")} required /></label>
      </div>
      {erro && <Aviso erro>{erro}</Aviso>}
      {m.isError && <Aviso erro>{errorMessage(m.error)}</Aviso>}
      <div className="clb-adm-botoes">
        <Button type="submit" disabled={m.isPending}>{m.isPending ? "Salvando…" : sorteio ? "Salvar" : "Criar sorteio"}</Button>
        <Button type="button" variant="ghost" onClick={() => onFim()}>Cancelar</Button>
      </div>
    </form>
  );
}

function Regulamento({ sorteio, podeEditar }: { sorteio: Sorteio; podeEditar: boolean }) {
  const [texto, setTexto] = useState<string | null>(null);
  const [versao, setVersao] = useState(0);
  const [erro, setErro] = useState("");
  const salvar = useAcaoClube<{ version: number }>("/regulamento");
  const carregar = () => {
    if (texto !== null) return;
    regulamentoSorteio(sorteio.id).then((r) => { setTexto(r.body); setVersao(r.version); }).catch((e) => setErro(errorMessage(e)));
  };
  return (
    <details className="clb-ws-det" onToggle={(e) => (e.currentTarget.open ? carregar() : undefined)}>
      <summary><FileText size={14} /> Regulamento {versao ? `(versão ${versao})` : ""}</summary>
      {erro && <Aviso erro>{erro}</Aviso>}
      {texto === null && !erro ? <p className="mudo">Carregando…</p> : null}
      {texto !== null && (
        <>
          <label className="field"><span>{podeEditar ? "Cada vez que salvar vira uma versão nova; as antigas ficam guardadas." : "Para mudar, volte o sorteio para rascunho."}</span>
            <textarea className="clb-adm-reg" rows={12} value={texto} readOnly={!podeEditar} onChange={(e) => setTexto(e.target.value)} />
          </label>
          {podeEditar && (
            <div className="clb-adm-botoes">
              <Button size="sm" disabled={salvar.isPending || texto.length < 50} onClick={() => salvar.mutate({ campaignId: sorteio.id, body: texto }, { onSuccess: (r) => setVersao(r.version) })}>
                {salvar.isPending ? "Salvando…" : "Salvar nova versão"}
              </Button>
              {salvar.isSuccess && <Aviso>Regulamento salvo.</Aviso>}
              {salvar.isError && <Aviso erro>{errorMessage(salvar.error)}</Aviso>}
            </div>
          )}
        </>
      )}
    </details>
  );
}

function CartaoSorteio({ s, onMsg }: { s: Sorteio; onMsg: (m: { ok: boolean; texto: string }) => void }) {
  const [editando, setEditando] = useState(false);
  const acao = useAcaoClube<{ ok: boolean; winners?: number }>("/acao");
  const [estado, tom] = ESTADO[s.state] ?? [s.state, "neutral"];

  function executar(a: AcaoSorteio) {
    if (!window.confirm(ACAO[a].confirmar)) return;
    acao.mutate({ campaignId: s.id, action: a }, {
      onSuccess: (r) => onMsg({ ok: true, texto: a === "apurar" ? `Apuração feita: ${r.winners ?? 0} ganhador(es). Veja na aba Ganhadores.` : `${ACAO[a].label}: feito.` }),
      onError: (e) => onMsg({ ok: false, texto: errorMessage(e) }),
    });
  }

  return (
    <Panel title={s.title} icon={Trophy} actions={<Badge tone={tom} dot>{estado}</Badge>}>
      {editando ? (
        <FormSorteio sorteio={s} onFim={(m) => { setEditando(false); if (m) onMsg({ ok: true, texto: m }); }} />
      ) : (
        <div className="clb-adm-cartao">
          <p className="mudo">{s.summary}</p>
          <dl className="clb-adm-fatos">
            <div><dt>Participações</dt><dd>{data(s.startsAt)} a {data(s.endsAt)}</dd></div>
            <div><dt>Apuração</dt><dd>{data(s.drawAt, true)}</dd></div>
            <div><dt>Números da sorte</dt><dd>{num(s.numeros)}</dd></div>
            <div><dt>Clientes</dt><dd>{num(s.participantes)}</dd></div>
            <div><dt>Prêmios</dt><dd>{s.prizes.length} de {s.winnersCount}</dd></div>
          </dl>
          {s.prizes.length > 0 && (
            <ul className="clb-adm-premios-mini">
              {s.prizes.map((p) => <li key={p.position}><IconePremio src={p.image} size={15} /> {p.position}º {p.name}</li>)}
            </ul>
          )}
          {s.draw && <p className="mudo clb-adm-prova">Apurado em {data(s.draw.executedAt, true)} entre {num(s.draw.entries)} números. Código da lista congelada: <code>{s.draw.sha256.slice(0, 16)}…</code></p>}
          <div className="clb-adm-botoes">
            {s.editable && <Button size="sm" variant="outline" onClick={() => setEditando(true)}><Pencil size={14} /> Editar</Button>}
            {s.actions.map((a) => (
              <Button key={a} size="sm" variant={ACAO[a].variant} disabled={acao.isPending} onClick={() => executar(a)}>
                {acao.isPending && acao.variables?.action === a ? "Aguarde…" : ACAO[a].label}
              </Button>
            ))}
          </div>
          <Regulamento sorteio={s} podeEditar={s.editable} />
        </div>
      )}
    </Panel>
  );
}

function AbaSorteios({ sorteios }: { sorteios: Sorteio[] }) {
  const [novo, setNovo] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);
  return (
    <>
      {msg && <Aviso erro={!msg.ok}>{msg.texto}</Aviso>}
      {novo ? (
        <Panel title="Novo sorteio" icon={Plus}>
          <FormSorteio onFim={(m) => { setNovo(false); if (m) setMsg({ ok: true, texto: m }); }} />
        </Panel>
      ) : (
        <div><Button onClick={() => setNovo(true)}><Plus size={15} /> Novo sorteio</Button></div>
      )}
      {sorteios.length === 0 && !novo && <p className="mudo">Nenhum sorteio ainda.</p>}
      <div className="clb-adm-lista">{sorteios.map((s) => <CartaoSorteio key={s.id} s={s} onMsg={setMsg} />)}</div>
    </>
  );
}

/* ------------------------------ Prêmios ------------------------------ */

function FormPremio({ s, posicao, premio, imagens }: { s: Sorteio; posicao: number; premio?: PremioSorteio; imagens: string[] }) {
  const salvar = useAcaoClube("/premios");
  const remover = useAcaoClube("/premios/remover");
  const [f, setF] = useState({ name: premio?.name ?? "", description: premio?.description ?? "", image: premio?.image ?? "/prizes/ticket.svg", valor: brl(premio?.referenceValueCents ?? null) });
  const [erro, setErro] = useState("");
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));
  const travado = !s.editable;

  function enviar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    const valor = f.valor.trim() ? Math.round(Number(f.valor.replace(/\./g, "").replace(",", ".")) * 100) : undefined;
    if (valor !== undefined && !Number.isFinite(valor)) return setErro("Valor inválido. Use, por exemplo, 2.499,90.");
    salvar.mutate({ campaignId: s.id, position: posicao, name: f.name.trim(), ...(f.description.trim() ? { description: f.description.trim() } : {}), image: f.image, ...(valor !== undefined ? { referenceValueCents: valor } : {}) });
  }

  return (
    <form className="clb-adm-premio" onSubmit={enviar}>
      <div className="clb-adm-premio-lado"><IconePremio src={f.image} size={30} /><b>{posicao}º lugar</b></div>
      <div className="clb-adm-premio-campos">
        <label className="field"><span>Prêmio</span><input value={f.name} onChange={set("name")} required minLength={2} maxLength={140} readOnly={travado} placeholder="Ex.: Smart TV 50 polegadas" /></label>
        <label className="field"><span>Descrição (opcional)</span><input value={f.description} onChange={set("description")} maxLength={400} readOnly={travado} placeholder="Ex.: Marca X, entrega em até 30 dias" /></label>
        <div className="clb-adm-grade">
          <label className="field"><span>Imagem no site</span>
            <select value={f.image} onChange={set("image")} disabled={travado}>{imagens.map((i) => <option key={i} value={i}>{IMAGENS[i]?.[0] ?? i}</option>)}</select>
          </label>
          <label className="field"><span>Valor de referência (R$)</span><input value={f.valor} onChange={set("valor")} inputMode="decimal" readOnly={travado} placeholder="Ex.: 2.499,90" /></label>
        </div>
        {!travado && (
          <div className="clb-adm-botoes">
            <Button type="submit" size="sm" disabled={salvar.isPending}>{salvar.isPending ? "Salvando…" : premio ? "Salvar" : "Cadastrar prêmio"}</Button>
            {premio && <Button type="button" size="sm" variant="ghost" disabled={remover.isPending} onClick={() => window.confirm(`Tirar o ${posicao}º prêmio?`) && remover.mutate({ campaignId: s.id, position: posicao })}>Remover</Button>}
            {salvar.isSuccess && <Aviso>Salvo.</Aviso>}
          </div>
        )}
        {erro && <Aviso erro>{erro}</Aviso>}
        {(salvar.isError || remover.isError) && <Aviso erro>{errorMessage(salvar.error ?? remover.error)}</Aviso>}
      </div>
    </form>
  );
}

function AbaPremios({ sorteios, imagens }: { sorteios: Sorteio[]; imagens: string[] }) {
  const [id, setId] = useState(() => (sorteios.find((s) => s.editable) ?? sorteios[0])?.id ?? "");
  const s = sorteios.find((x) => x.id === id) ?? sorteios[0];
  if (!s) return <p className="mudo">Crie um sorteio na aba Sorteios primeiro.</p>;
  return (
    <>
      <label className="field clb-adm-escolha"><span>Sorteio</span>
        <select value={s.id} onChange={(e) => setId(e.target.value)}>{sorteios.map((x) => <option key={x.id} value={x.id}>{x.title} ({ESTADO[x.state]?.[0] ?? x.state})</option>)}</select>
      </label>
      {!s.editable && <p className="mudo">Este sorteio já foi publicado: os prêmios ficam travados. Para mudar, volte para rascunho na aba Sorteios (só antes de abrir).</p>}
      <p className="mudo">{s.winnersCount} ganhador(es): um prêmio por posição. Para mais prêmios, aumente o número de ganhadores em Editar.</p>
      <div className="clb-adm-lista">
        {Array.from({ length: s.winnersCount }, (_, i) => i + 1).map((p) => {
          const premio = s.prizes.find((x) => x.position === p);
          return <Panel key={`${s.id}-${p}-${premio?.name ?? ""}`}><FormPremio s={s} posicao={p} premio={premio} imagens={imagens} /></Panel>;
        })}
      </div>
    </>
  );
}

/* ------------------------------ Ganhadores ------------------------------ */

function Entrega({ g }: { g: GanhadorSorteio }) {
  const m = useAcaoClube("/ganhadores/entrega");
  const [nota, setNota] = useState("");
  const [abrir, setAbrir] = useState(false);
  if (g.deliveredAt) {
    return (
      <div className="clb-adm-entrega">
        <Badge tone="ok" dot>Entregue {data(g.deliveredAt)}</Badge>
        {g.deliveryNote && <small className="mudo">{g.deliveryNote}</small>}
        <button type="button" className="clb-adm-link" disabled={m.isPending} onClick={() => window.confirm("Desmarcar a entrega deste prêmio?") && m.mutate({ winnerId: g.id, delivered: false })}>Desmarcar</button>
      </div>
    );
  }
  if (!abrir) return <Button size="sm" variant="outline" onClick={() => setAbrir(true)}>Marcar entregue</Button>;
  return (
    <form className="clb-adm-entrega" onSubmit={(e) => { e.preventDefault(); m.mutate({ winnerId: g.id, delivered: true, ...(nota.trim() ? { note: nota.trim() } : {}) }); }}>
      <input value={nota} onChange={(e) => setNota(e.target.value)} maxLength={200} placeholder="Observação (opcional)" aria-label="Observação da entrega" autoFocus />
      <div className="clb-adm-botoes">
        <Button type="submit" size="sm" disabled={m.isPending}>{m.isPending ? "Salvando…" : "Confirmar entrega"}</Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setAbrir(false)}>Cancelar</Button>
      </div>
      {m.isError && <Aviso erro>{errorMessage(m.error)}</Aviso>}
    </form>
  );
}

function AbaGanhadores({ sorteios }: { sorteios: Sorteio[] }) {
  const linhas = useMemo(() => sorteios.flatMap((s) => s.winners.map((g) => ({ ...g, sorteio: s.title }))), [sorteios]);
  if (!linhas.length) return <p className="mudo">Nenhum ganhador ainda. Eles aparecem aqui depois de apurar um sorteio.</p>;
  return (
    <Panel title="Ganhadores" icon={Trophy}>
      <p className="mudo">Contato vem do SGP pelo contrato do número sorteado. Use só para avisar e entregar o prêmio.</p>
      <div className="clb-adm-rolagem">
        <table className="clb-adm-tabela">
          <thead><tr><th>Sorteio</th><th>Prêmio</th><th>Número</th><th>Ganhador</th><th>Telefone</th><th>Contrato</th><th>Cidade</th><th>Entrega</th></tr></thead>
          <tbody>
            {linhas.map((g) => {
              const tel = (g.cliente?.telefone ?? "").replace(/\D/g, "");
              return (
                <tr key={g.id}>
                  <td>{g.sorteio}<small>{data(g.drawnAt, true)}</small></td>
                  <td>{g.position}º · {g.prize ?? "—"}</td>
                  <td><b className="clb-adm-num">{lucky(g.luckyNumber)}</b></td>
                  <td>{g.cliente?.nome ?? <span className="mudo">Não encontrado no SGP</span>}{g.cliente?.cpf && <small>CPF {g.cliente.cpf}</small>}</td>
                  <td>
                    {tel ? (
                      <span className="clb-adm-tel">
                        <a href={`tel:${tel}`}><Phone size={13} /> {g.cliente?.telefone}</a>
                        <a href={`https://wa.me/55${tel}`} target="_blank" rel="noreferrer"><MessageCircle size={13} /> WhatsApp</a>
                      </span>
                    ) : "—"}
                  </td>
                  <td>{g.contract ?? "—"}</td>
                  <td>{g.cliente?.cidade ?? "—"}</td>
                  <td><Entrega g={g} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

/* ------------------------------ Conjunto ------------------------------ */

export type AbaAdminClube = "sorteios" | "premios" | "ganhadores";

export function contarEntregasPendentes(sorteios: Sorteio[] | undefined) {
  return (sorteios ?? []).reduce((n, s) => n + s.winners.filter((g) => !g.deliveredAt).length, 0);
}

export default function AdminClube({ aba }: { aba: AbaAdminClube }) {
  const q = useSorteios();
  if (q.isLoading) return <Skeleton lines={8} />;
  if (q.isError) return <EmptyState icon={Trophy} title="Não foi possível carregar os sorteios" tone="crit">{errorMessage(q.error)}</EmptyState>;
  const sorteios = q.data?.campaigns ?? [];
  const imagens = q.data?.prizeImages?.length ? q.data.prizeImages : Object.keys(IMAGENS);
  if (aba === "premios") return <AbaPremios sorteios={sorteios.filter((s) => s.state !== "ARCHIVED")} imagens={imagens} />;
  if (aba === "ganhadores") return <AbaGanhadores sorteios={sorteios} />;
  return <AbaSorteios sorteios={sorteios} />;
}
