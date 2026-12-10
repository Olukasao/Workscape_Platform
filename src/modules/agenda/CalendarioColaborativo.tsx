import { useEffect, useMemo, useRef, useState } from "react";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  BellRing, CalendarDays, Check, ChevronLeft, ChevronRight, Copy, CornerDownRight, Eye, History, MessageSquare,
  MoreHorizontal, Paperclip, Pencil, Pin, Search, Trash2, X,
} from "lucide-react";
import { Button } from "../../components/ui/button";
import { Avatar, EmptyState, Segmented, Skeleton } from "../../components/ui/primitives";
import { errorMessage } from "../../services/api";
import {
  BASE, api, chaves, estaApagada, urlAnexo, useCalendarioStatus, useDia, useMes, useTempoReal,
  type Comentario, type ContagemDia, type Nota, type NotaAtiva, type NotaApagada,
} from "./calendario/api";
import Editor from "./calendario/Editor";
import TextoNota from "./calendario/TextoNota";
import "../../styles/calendario.css";

const FUSO = "America/Sao_Paulo";
const fmtHora = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" });
const fmtDiaHora = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const fmtMes = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
const fmtLongo = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const fmtCurto = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit", timeZone: "UTC" });
const SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const hojeSP = () => new Intl.DateTimeFormat("en-CA", { timeZone: FUSO }).format(new Date());
const utc = (d: string) => new Date(`${d}T00:00:00Z`);
const somar = (d: string, dias: number) => { const x = utc(d); x.setUTCDate(x.getUTCDate() + dias); return x.toISOString().slice(0, 10); };
const somarMes = (mes: string, n: number) => { const [a, m] = mes.split("-").map(Number); return new Date(Date.UTC(a, m - 1 + n, 1)).toISOString().slice(0, 7); };
const horaDe = (iso: string) => {
  const d = new Date(iso);
  return new Intl.DateTimeFormat("en-CA", { timeZone: FUSO }).format(d) === hojeSP() ? `às ${fmtHora.format(d)}` : `em ${fmtDiaHora.format(d).replace(",", " às")}`;
};
const PRIO_ROTULO = { normal: "", importante: "Importante", urgente: "Urgente" } as const;

/** Dias da grade do mês (começa no domingo antes do dia 1, sempre 6 semanas). */
function gradeDoMes(mes: string) {
  const primeiro = `${mes}-01`;
  const inicio = somar(primeiro, -utc(primeiro).getUTCDay());
  return Array.from({ length: 42 }, (_, i) => somar(inicio, i));
}

type Props = { date: string; setDate: (d: string) => void; active: boolean };

export default function CalendarioColaborativo({ date, setDate, active }: Props) {
  const status = useCalendarioStatus();
  const [visao, setVisao] = useState<"mes" | "semana">("mes");
  const [mesVisto, setMesVisto] = useState(date.slice(0, 7));
  const [busca, setBusca] = useState("");
  const [filtros, setFiltros] = useState({ prioridade: "", pendentes: false });
  const mostrarBusca = busca.trim().length >= 2 || !!filtros.prioridade || filtros.pendentes;
  const mes = visao === "mes" ? mesVisto : date.slice(0, 7);
  const contagem = useMes(mes, active);
  const tempoReal = useTempoReal(date, active);

  const escolher = (d: string) => { setDate(d); if (d.slice(0, 7) !== mesVisto) setMesVisto(d.slice(0, 7)); };
  const hoje = hojeSP();

  if (!status.data?.enabled) return null;
  return (
    <section className="cal" aria-label="Calendário colaborativo">
      <div className="toolbar cal-toolbar">
        <div className="date-stepper">
          <Button
            variant="outline" size="icon" aria-label={visao === "mes" ? "Mês anterior" : "Semana anterior"}
            onClick={() => (visao === "mes" ? setMesVisto(somarMes(mesVisto, -1)) : escolher(somar(date, -7)))}
          ><ChevronLeft size={17} /></Button>
          <Button variant={date === hoje ? "soft" : "ghost"} size="sm" onClick={() => escolher(hoje)}>Hoje</Button>
          <Button
            variant="outline" size="icon" aria-label={visao === "mes" ? "Próximo mês" : "Próxima semana"}
            onClick={() => (visao === "mes" ? setMesVisto(somarMes(mesVisto, 1)) : escolher(somar(date, 7)))}
          ><ChevronRight size={17} /></Button>
        </div>
        <h2 className="cal-titulo">{fmtMes.format(utc(`${mes}-01`))}</h2>
        <Segmented label="Visão" value={visao} options={[["mes", "Mês"], ["semana", "Semana"]]} onChange={setVisao} />
        <label className="search-box cal-busca">
          <Search size={16} />
          <input aria-label="Buscar no histórico" placeholder="Buscar texto, OS, pessoa" value={busca} onChange={(e) => setBusca(e.target.value)} />
          {busca ? <button type="button" className="search-clear" aria-label="Limpar busca" onClick={() => setBusca("")}><X size={14} /></button> : null}
        </label>
        <select aria-label="Filtrar prioridade" value={filtros.prioridade} onChange={(e) => setFiltros((f) => ({ ...f, prioridade: e.target.value }))}>
          <option value="">Todas as prioridades</option>
          <option value="urgente">Urgentes</option>
          <option value="importante">Importantes</option>
          <option value="normal">Normais</option>
        </select>
        <label className="cal-filtro-pend">
          <input type="checkbox" checked={filtros.pendentes} onChange={(e) => setFiltros((f) => ({ ...f, pendentes: e.target.checked }))} />
          Com tarefas abertas
        </label>
      </div>

      <div className="cal-corpo">
        <div className={`cal-grade is-${visao}`} role="grid" aria-label="Dias">
          {SEMANA.map((d) => <div key={d} className="cal-grade-semana" role="columnheader">{d}</div>)}
          {(visao === "mes" ? gradeDoMes(mesVisto) : Array.from({ length: 7 }, (_, i) => somar(date, i - utc(date).getUTCDay()))).map((d) => (
            <Dia
              key={d}
              data={d}
              c={contagem.data?.[d]}
              fora={visao === "mes" && d.slice(0, 7) !== mesVisto}
              hoje={d === hoje}
              selecionado={d === date}
              semana={visao === "semana"}
              ativo={active}
              onClick={() => escolher(d)}
            />
          ))}
        </div>

        <div className="cal-painel">
          {mostrarBusca ? (
            <Busca key={`${busca.trim()}|${filtros.prioridade}|${filtros.pendentes}`} q={busca.trim()} filtros={filtros} onIr={(d) => { escolher(d); setBusca(""); setFiltros({ prioridade: "", pendentes: false }); }} />
          ) : (
            <PainelDia data={date} active={active} {...tempoReal} euId={status.data.eu?.id} />
          )}
        </div>
      </div>
    </section>
  );
}

function Dia({ data, c, fora, hoje, selecionado, semana, ativo, onClick }: {
  data: string; c?: ContagemDia; fora: boolean; hoje: boolean; selecionado: boolean; semana: boolean; ativo: boolean; onClick: () => void;
}) {
  // Na semana, mostra as primeiras anotações do dia (o conteúdo só é buscado nessa visão).
  const dia = useDia(data, ativo && semana && !!c?.total);
  const rotulo = `${fmtLongo.format(utc(data))}${c?.total ? `, ${c.total} anotaç${c.total > 1 ? "ões" : "ão"}` : ""}${c?.urgentes ? `, ${c.urgentes} urgente${c.urgentes > 1 ? "s" : ""}` : ""}`;
  return (
    <button
      type="button"
      role="gridcell"
      aria-selected={selecionado}
      aria-label={rotulo}
      className={`cal-dia${fora ? " is-fora" : ""}${hoje ? " is-hoje" : ""}${c?.urgentes ? " tem-urgente" : ""}`}
      onClick={onClick}
    >
      <span className="cal-dia-num">{Number(data.slice(8))}</span>
      {c?.total ? (
        <span className="cal-dia-marcas" aria-hidden="true">
          <span className={`cal-dia-total${c.urgentes ? " is-urgente" : c.importantes ? " is-importante" : ""}`}>{c.total}</span>
          {c.pendentes ? <span className="cal-dia-pend" title="Tarefas abertas">{c.pendentes}</span> : null}
          {c.fixadas ? <Pin size={11} /> : null}
        </span>
      ) : null}
      {semana && dia.data ? (
        <span className="cal-dia-previa" aria-hidden="true">
          {dia.data.filter((n): n is NotaAtiva => !estaApagada(n)).slice(0, 4).map((n) => (
            <span key={n.id} className={`is-${n.prioridade}`}><TextoNota texto={n.conteudo} curto /></span>
          ))}
        </span>
      ) : null}
    </button>
  );
}

function PainelDia({ data, active, presentes, digitando, euId }: {
  data: string; active: boolean; presentes: { id: number; nome: string }[]; digitando: { id: number; nome: string }[]; euId?: number;
}) {
  const dia = useDia(data, active);
  const outros = presentes.filter((p) => p.id !== euId);
  const escrevendo = digitando.filter((p) => p.id !== euId);
  const notas = dia.data || [];
  const ativas = notas.filter((n) => !estaApagada(n)).length;
  return (
    <>
      <header className="cal-painel-topo">
        <div>
          <h3>{fmtLongo.format(utc(data))}</h3>
          <p>{ativas ? `${ativas} anotaç${ativas > 1 ? "ões" : "ão"} da equipe` : "Nenhuma anotação ainda"}</p>
        </div>
        {outros.length ? (
          <div className="cal-presentes" title={`Vendo agora: ${outros.map((p) => p.nome).join(", ")}`}>
            <Eye size={13} />
            <span className="cal-presentes-avatares">{outros.slice(0, 4).map((p) => <Avatar key={p.id} name={p.nome} size="xs" />)}</span>
            {outros.length > 4 ? <small>+{outros.length - 4}</small> : null}
          </div>
        ) : null}
      </header>
      <Editor data={data} />
      <p className="cal-digitando" aria-live="polite">
        {escrevendo.length ? `${escrevendo.map((p) => p.nome.split(" ")[0]).join(", ")} ${escrevendo.length > 1 ? "estão" : "está"} escrevendo…` : ""}
      </p>
      {dia.isLoading ? <Skeleton lines={4} /> : null}
      {dia.isError ? <p className="cal-erro">{errorMessage(dia.error)}</p> : null}
      {dia.data && !notas.length ? (
        <EmptyState compact icon={CalendarDays} title="Dia sem anotações">
          Escreva acima o que a equipe precisa saber sobre este dia: pendências, avisos, combinados.
        </EmptyState>
      ) : null}
      <ol className="cal-notas">
        {notas.map((n) => <li key={n.id}>{estaApagada(n) ? <Apagada n={n} /> : <Cartao n={n} />}</li>)}
      </ol>
    </>
  );
}

function Apagada({ n }: { n: NotaApagada }) {
  const propria = n.excluidaPor.id === n.autor.id;
  return (
    <div className="cal-apagada">
      <Trash2 size={13} />
      <span>
        {propria ? <>Anotação apagada por <b>{n.excluidaPor.nome}</b></> : <>Anotação de {n.autor.nome} apagada por <b>{n.excluidaPor.nome}</b></>} {horaDe(n.excluidaEm)}
      </span>
    </div>
  );
}

function Cartao({ n }: { n: NotaAtiva }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [editando, setEditando] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const fora = (e: MouseEvent) => { if (!menuRef.current?.contains(e.target as Node)) setMenu(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(false); };
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", fora); document.removeEventListener("keydown", esc); };
  }, [menu]);
  const [painel, setPainel] = useState<"" | "comentarios" | "historico" | "copiar" | "mover" | "excluir">("");
  const [erro, setErro] = useState("");
  const recarregar = (datas: string[] = [n.data]) => {
    for (const d of datas) {
      void qc.invalidateQueries({ queryKey: chaves.dia(d) });
      void qc.invalidateQueries({ queryKey: chaves.mes(d.slice(0, 7)) });
    }
  };
  const acao = async (fn: () => Promise<unknown>, datas?: string[]) => {
    setErro("");
    try { await fn(); recarregar(datas); } catch (e) { setErro(errorMessage(e)); }
  };
  const abrirOS = (os: string) => navigate(`/agenda?aba=tecnica&os=${os}&data=${n.data}`);
  const abertas = n.checklistTotal - n.checks.length;

  if (editando) return <div className="cal-cartao is-editando"><Editor data={n.data} nota={n} autoFoco onPronto={() => setEditando(false)} onCancelar={() => setEditando(false)} /></div>;
  return (
    <article className={`cal-cartao is-${n.prioridade}${n.fixada ? " is-fixada" : ""}`}>
      <header>
        <Avatar name={n.autor.nome} src={n.autor.avatar} size="sm" />
        <div className="cal-cartao-quem">
          <b>{n.autor.nome}</b>
          <span>{[n.autor.setor, fmtHora.format(new Date(n.criadoEm))].filter(Boolean).join(", ")}</span>
        </div>
        <div className="cal-cartao-selos">
          {n.fixada ? <span className="cal-selo is-fixada"><Pin size={11} /> Fixada</span> : null}
          {n.prioridade !== "normal" ? <span className={`cal-selo is-${n.prioridade}`}>{PRIO_ROTULO[n.prioridade]}</span> : null}
          {n.os ? <button type="button" className="cal-selo is-os" onClick={() => abrirOS(n.os!)} title="Abrir esta OS na agenda">OS {n.os}</button> : null}
          {n.lembrete ? <span className="cal-selo" title="Lembrete"><BellRing size={11} /> {n.lembrete.slice(8, 10)}/{n.lembrete.slice(5, 7)} {n.lembrete.slice(11)}</span> : null}
        </div>
        <div className="cal-cartao-menu" ref={menuRef}>
          <button type="button" aria-label="Mais ações" aria-expanded={menu} onClick={() => setMenu((m) => !m)}><MoreHorizontal size={16} /></button>
          {menu ? (
            <div className="cal-menu" role="menu" onClick={() => setMenu(false)}>
              {n.podeEditar ? <button type="button" role="menuitem" onClick={() => setEditando(true)}><Pencil size={14} /> Editar</button> : null}
              {n.podeFixar ? <button type="button" role="menuitem" onClick={() => void acao(() => api.post(`${BASE}/notas/${n.id}/fixar`))}><Pin size={14} /> {n.fixada ? "Desafixar" : "Fixar no topo"}</button> : null}
              <button type="button" role="menuitem" onClick={() => setPainel("copiar")}><Copy size={14} /> Copiar para outro dia</button>
              {n.podeExcluir ? (
                <>
                  <button type="button" role="menuitem" onClick={() => void acao(() => api.post(`${BASE}/notas/${n.id}/mover`, {}), [n.data, somar(n.data, 1)])}><CornerDownRight size={14} /> Passar para amanhã</button>
                  <button type="button" role="menuitem" onClick={() => setPainel("mover")}><CalendarDays size={14} /> Mover para…</button>
                </>
              ) : null}
              {n.editada ? <button type="button" role="menuitem" onClick={() => setPainel("historico")}><History size={14} /> Ver versões anteriores</button> : null}
              {n.podeExcluir ? <button type="button" role="menuitem" className="is-perigo" onClick={() => setPainel("excluir")}><Trash2 size={14} /> Excluir</button> : null}
            </div>
          ) : null}
        </div>
      </header>

      <TextoNota texto={n.conteudo} checks={n.checks} onCheck={(i) => void acao(() => api.post(`${BASE}/notas/${n.id}/checks/${i}`))} onOS={abrirOS} />

      {n.anexos.length ? (
        <ul className="cal-anexos">
          {n.anexos.map((a) => (
            <li key={a.id}>
              {a.mime.startsWith("image/") ? (
                <a href={urlAnexo(a.url)} target="_blank" rel="noopener noreferrer"><img src={urlAnexo(a.url)} alt={a.nome} loading="lazy" /></a>
              ) : (
                <a href={urlAnexo(a.url)} target="_blank" rel="noopener noreferrer" className="cal-anexo-arq"><Paperclip size={13} /> {a.nome}</a>
              )}
            </li>
          ))}
        </ul>
      ) : null}

      {n.editada && n.editadaPor && n.editadaEm ? (
        <p className="cal-editada">
          Editada por <b>{n.editadaPor.nome}</b> {horaDe(n.editadaEm)}
        </p>
      ) : null}

      <footer>
        <button type="button" className={`cal-acao${n.euCiente ? " is-on" : ""}`} aria-pressed={n.euCiente}
          title={n.ciencias.length ? `Cientes: ${n.ciencias.map((c) => c.nome).join(", ")}` : "Marcar que você viu"}
          onClick={() => void acao(() => api.post(`${BASE}/notas/${n.id}/ciencia`))}>
          <Check size={14} /> {n.euCiente ? "Ciente" : "Marcar ciente"}{n.ciencias.length ? ` (${n.ciencias.length})` : ""}
        </button>
        <button type="button" className={`cal-acao${painel === "comentarios" ? " is-on" : ""}`} aria-expanded={painel === "comentarios"}
          onClick={() => setPainel((p) => (p === "comentarios" ? "" : "comentarios"))}>
          <MessageSquare size={14} /> {n.comentarios ? `${n.comentarios} comentário${n.comentarios > 1 ? "s" : ""}` : "Comentar"}
        </button>
        {n.checklistTotal ? <span className={`cal-tarefas${abertas ? "" : " is-ok"}`}>{abertas ? `${abertas} de ${n.checklistTotal} tarefas abertas` : "Tarefas concluídas"}</span> : null}
      </footer>

      {erro ? <p className="cal-erro" role="alert">{erro}</p> : null}
      {painel === "comentarios" ? <Comentarios notaId={n.id} /> : null}
      {painel === "historico" ? <Historico notaId={n.id} onFechar={() => setPainel("")} /> : null}
      {painel === "copiar" || painel === "mover" ? (
        <EscolherData
          titulo={painel === "copiar" ? "Copiar para" : "Mover para"}
          inicial={somar(n.data, 1)}
          onCancelar={() => setPainel("")}
          onOk={(d) => void acao(async () => {
            await api.post(`${BASE}/notas/${n.id}/${painel}`, { data: d });
            setPainel("");
          }, [n.data, d])}
        />
      ) : null}
      {painel === "excluir" ? (
        <div className="cal-confirma" role="alert">
          <span>Excluir esta anotação{n.podeEditar ? "" : ` de ${n.autor.nome}`}? No dia fica registrado quem apagou.</span>
          <Button size="sm" variant="ghost" onClick={() => setPainel("")}>Manter</Button>
          <Button size="sm" variant="danger" onClick={() => void acao(() => api.delete(`${BASE}/notas/${n.id}`))}>Excluir</Button>
        </div>
      ) : null}
    </article>
  );
}

function EscolherData({ titulo, inicial, onOk, onCancelar }: { titulo: string; inicial: string; onOk: (d: string) => void; onCancelar: () => void }) {
  const [d, setD] = useState(inicial);
  return (
    <div className="cal-confirma">
      <label>{titulo} <input type="date" value={d} onChange={(e) => setD(e.target.value)} /></label>
      <Button size="sm" variant="ghost" onClick={onCancelar}>Cancelar</Button>
      <Button size="sm" disabled={!/^\d{4}-\d{2}-\d{2}$/.test(d)} onClick={() => onOk(d)}>{titulo.split(" ")[0]}</Button>
    </div>
  );
}

function Comentarios({ notaId }: { notaId: number }) {
  const qc = useQueryClient();
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState("");
  const q = useQuery({
    queryKey: chaves.comentarios(notaId),
    queryFn: async () => (await api.get<{ comentarios: Comentario[] }>(`${BASE}/notas/${notaId}/comentarios`)).data.comentarios,
  });
  const recarregar = () => { void qc.invalidateQueries({ queryKey: chaves.comentarios(notaId) }); void qc.invalidateQueries({ queryKey: ["calendario", "dia"] }); };
  const enviar = async () => {
    if (!texto.trim()) return;
    setErro("");
    try { await api.post(`${BASE}/notas/${notaId}/comentarios`, { texto }); setTexto(""); recarregar(); } catch (e) { setErro(errorMessage(e)); }
  };
  return (
    <div className="cal-comentarios">
      {q.isLoading ? <Skeleton lines={2} /> : null}
      <ul>
        {(q.data || []).map((c) => c.excluido ? (
          <li key={c.id} className="cal-comentario is-apagado">
            <Trash2 size={12} /> Comentário de {c.autor.nome} apagado por <b>{c.excluidoPor?.nome}</b> {c.excluidoEm ? horaDe(c.excluidoEm) : ""}
          </li>
        ) : (
          <li key={c.id} className="cal-comentario">
            <Avatar name={c.autor.nome} src={c.autor.avatar} size="xs" />
            <div>
              <span><b>{c.autor.nome}</b> {fmtHora.format(new Date(c.em))}</span>
              <TextoNota texto={c.texto} />
            </div>
            {c.podeExcluir ? (
              <button type="button" aria-label="Excluir comentário" title="Excluir comentário"
                onClick={() => void api.delete(`${BASE}/comentarios/${c.id}`).then(recarregar).catch((e) => setErro(errorMessage(e)))}><X size={13} /></button>
            ) : null}
          </li>
        ))}
      </ul>
      <div className="cal-comentar">
        <input value={texto} maxLength={2000} placeholder="Responder…" aria-label="Escrever comentário"
          onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void enviar(); }} />
        <Button size="sm" disabled={!texto.trim()} onClick={() => void enviar()}>Enviar</Button>
      </div>
      {erro ? <p className="cal-erro" role="alert">{erro}</p> : null}
    </div>
  );
}

function Historico({ notaId, onFechar }: { notaId: number; onFechar: () => void }) {
  const q = useQuery({
    queryKey: ["calendario", "historico", notaId],
    queryFn: async () => (await api.get<{ versoes: { versao: number; conteudo: string; em: string; editor: string }[] }>(`${BASE}/notas/${notaId}/historico`)).data.versoes,
  });
  return (
    <div className="cal-historico">
      <header><b>Versões anteriores</b><button type="button" aria-label="Fechar" onClick={onFechar}><X size={14} /></button></header>
      {q.isLoading ? <Skeleton lines={2} /> : null}
      {(q.data || []).map((v) => (
        <div key={v.versao} className="cal-versao">
          <small>Versão {v.versao}, substituída por {v.editor || "alguém"} {horaDe(v.em)}</small>
          <TextoNota texto={v.conteudo} />
        </div>
      ))}
    </div>
  );
}

function Busca({ q, filtros, onIr }: { q: string; filtros: { prioridade: string; pendentes: boolean }; onIr: (d: string) => void }) {
  const [pagina, setPagina] = useState(1);
  const params = useMemo(() => ({ q: q.length >= 2 ? q : undefined, prioridade: filtros.prioridade || undefined, pendentes: filtros.pendentes ? "1" : undefined }), [q, filtros]);
  const [paginas] = useQueries({
    queries: [{
      queryKey: ["calendario", "busca", params, pagina],
      queryFn: async () => (await api.get<{ notas: Nota[]; temMais: boolean }>(`${BASE}/buscar`, { params: { ...params, pagina } })).data,
      staleTime: 10_000,
    }],
  });
  const lista = (paginas.data?.notas || []).filter((n): n is NotaAtiva => !estaApagada(n));
  return (
    <div className="cal-resultados">
      <header className="cal-painel-topo"><div><h3>Busca no histórico</h3><p>{paginas.isLoading ? "Procurando…" : `${lista.length}${paginas.data?.temMais ? "+" : ""} resultado${lista.length === 1 ? "" : "s"}`}</p></div></header>
      {paginas.isError ? <p className="cal-erro">{errorMessage(paginas.error)}</p> : null}
      {paginas.data && !lista.length ? <EmptyState compact icon={Search} title="Nada encontrado">Tente outra palavra, o número da OS ou o nome de quem escreveu.</EmptyState> : null}
      <ol className="cal-notas">
        {lista.map((n) => (
          <li key={n.id}>
            <button type="button" className={`cal-resultado is-${n.prioridade}`} onClick={() => onIr(n.data)}>
              <span className="cal-resultado-data">{fmtCurto.format(utc(n.data))}</span>
              <span className="cal-resultado-texto"><TextoNota texto={n.conteudo} curto /></span>
              <small>{n.autor.nome}{n.os ? `, OS ${n.os}` : ""}</small>
            </button>
          </li>
        ))}
      </ol>
      {pagina > 1 || paginas.data?.temMais ? (
        <div className="cal-paginas">
          <Button size="sm" variant="outline" disabled={pagina === 1} onClick={() => setPagina((p) => p - 1)}>Anteriores</Button>
          <Button size="sm" variant="outline" disabled={!paginas.data?.temMais} onClick={() => setPagina((p) => p + 1)}>Mais antigos</Button>
        </div>
      ) : null}
    </div>
  );
}
