import { Fragment, useMemo, useState } from "react";
import { AlertTriangle, Briefcase, CalendarCheck, Clock, ShieldCheck, Trash2, ChevronLeft, ChevronRight, CheckCircle2, Eraser, Lightbulb, Settings2, Sparkles, UserPlus, Users, Wand2, X } from "lucide-react";
import { clsx } from "clsx";
import { Button } from "../../../components/ui/button";
import { Badge, EmptyState, Skeleton } from "../../../components/ui/primitives";
import { errorMessage } from "../../../services/api";
import { today, useAgendaFeed, useInstallationFeed } from "../../../services/agenda";
import { useDemandaHistorico, type DemandaEquipe } from "./demanda";
import { feriadoEm } from "./feriados";
import {
  useAdicionarPessoa, useApagarExtra, useEditarPessoa, useEscala, useLancarExtra, usePermissoes, useRemoverPessoa, useSalvarDias, useSalvarPermissoes, useSalvarRegras, type ItemDia,
} from "./api";
import {
  coberturaDaGrade, alinharPadrao, minimoNoDiaSemana, demandaPorDiaDaSemana, furosPorDiaDaSemana, comentarios, comentariosDeExtras, formatarMin, sugerirModelo, DIAS_SEMANA_CURTO, DIA_DA_SEMANA_SEG_DOM, inicioDaSemana, NOMES_DIA, type Padrao, resumoDasExtras, type Extra, diaDaSemana, diasDoMes, escalados, gerarEscala, gradeParaLista, montarGrade, nomeDoDia, problemas, quemFolga, resumoDasPessoas,
  somarDias, sugerir, tipoDoDia, type DiaEscala, type Grade, type Grupo, type Pessoa, type Regras, type Sugestao, type Tipo,
} from "./logica";

const LETRA = ["D", "S", "T", "Q", "Q", "S", "S"];
const GRUPOS: Array<[Grupo, string]> = [["noc", "NOC"], ["rua", "Técnicos de rua"]];
const TIPOS: Array<[Tipo, string]> = [["trabalho", "Trabalho"], ["folga", "Folga"], ["ferias", "Férias"], ["atestado", "Atestado"], ["banco", "Banco de horas"]];
const ROTULO_CELULA: Record<Tipo, string> = { trabalho: "", folga: "F", ferias: "Fé", atestado: "At", banco: "Bh" };

const mesAtual = () => today().slice(0, 7);
const somarMes = (mes: string, n: number) => { const d = new Date(`${mes}-01T12:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
const tituloMes = (mes: string) => new Date(`${mes}-01T12:00:00Z`).toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
const hora = (h: string) => (h.endsWith(":00") ? `${Number(h.slice(0, 2))}h` : `${Number(h.slice(0, 2))}h${h.slice(3)}`);

function Celula({ dia, pessoa, editavel, hoje, extraMin, aoClicar, marca }: { dia?: DiaEscala; pessoa: Pessoa; editavel: boolean; hoje: boolean; extraMin: number; aoClicar: () => void; marca?: "fds" | "feriado" }) {
  const tipo = dia?.tipo;
  const horarioProprio = tipo === "trabalho" && !!dia?.entrada;
  const entrada = dia?.entrada ?? pessoa.entrada;
  return (
    <td className={clsx("esc-cel", tipo && `esc-${tipo}`, hoje && "esc-hoje", marca && `esc-col-${marca}`)}>
      <button
        type="button"
        disabled={!editavel}
        onClick={aoClicar}
        title={tipo === "trabalho" ? `Trabalha das ${dia?.entrada ?? pessoa.entrada} às ${dia?.saida ?? pessoa.saida}${dia?.nota ? ` · ${dia.nota}` : ""}` : tipo ? `${TIPOS.find((t) => t[0] === tipo)?.[1]}${dia?.nota ? ` · ${dia.nota}` : ""}` : "Sem marcação"}
      >
        {tipo === "trabalho" ? <>{hora(entrada)}{horarioProprio ? <i className="esc-ponto" /> : null}</> : tipo ? ROTULO_CELULA[tipo] : ""}
        {extraMin > 0 ? <em className="esc-extra" title={`Hora extra: ${formatarMin(extraMin)}`}>+{formatarMin(extraMin)}</em> : null}
      </button>
    </td>
  );
}

/** Pequeno painel para marcar um dia (ou vários) de uma pessoa. */
function EditorCelula({ pessoa, data, atual, extras, fechar, salvar, ocupado }: {
  pessoa: Pessoa; data: string; atual?: DiaEscala; extras: Extra[]; fechar: () => void; salvar: (itens: ItemDia[]) => void; ocupado: boolean;
}) {
  const lancar = useLancarExtra(), apagar = useApagarExtra();
  const [horas, setHoras] = useState("1"), [minutosExtra, setMinutosExtra] = useState("0");
  const [destino, setDestino] = useState<"pagar" | "banco">("pagar");
  const [motivo, setMotivo] = useState("");
  const [erroExtra, setErroExtra] = useState("");
  const totalExtra = Math.max(0, Math.floor(Number(horas) || 0)) * 60 + Math.max(0, Math.floor(Number(minutosExtra) || 0));
  const lancarExtra = async () => {
    setErroExtra("");
    try { await lancar.mutateAsync({ pessoaId: pessoa.id, data, minutos: totalExtra, destino, motivo: motivo.trim() || undefined }); setMotivo(""); } catch (e) { setErroExtra(errorMessage(e)); }
  };
  const [tipo, setTipo] = useState<Tipo | "limpar">(atual?.tipo ?? "folga");
  const [ate, setAte] = useState(data);
  const [entrada, setEntrada] = useState(atual?.entrada ?? pessoa.entrada);
  const [saida, setSaida] = useState(atual?.saida ?? pessoa.saida);
  const [nota, setNota] = useState(atual?.nota ?? "");
  const aplicar = () => {
    const itens: ItemDia[] = [];
    for (let d = data; d <= (ate < data ? data : ate) && itens.length < 62; d = somarDias(d, 1)) {
      const diferente = entrada !== pessoa.entrada || saida !== pessoa.saida; // só guarda horário próprio se mudou
      itens.push({ pessoaId: pessoa.id, data: d, tipo, entrada: tipo === "trabalho" && diferente ? entrada : null, saida: tipo === "trabalho" && diferente ? saida : null, nota: nota.trim() || null });
    }
    salvar(itens);
  };
  return (
    <div className="esc-modal-fundo" role="dialog" aria-label="Marcar dia" onMouseDown={(e) => { if (e.target === e.currentTarget) fechar(); }}>
      <div className="esc-modal esc-modal--peq">
        <button type="button" className="esc-fechar" aria-label="Fechar" onClick={fechar}><X size={16} /></button>
        <h3>{pessoa.nome}</h3>
        <p className="muted">{nomeDoDia(data)}{feriadoEm(data) ? <strong className="esc-feriado-txt"> · {feriadoEm(data)!.nome}</strong> : null} · escolha trabalho, folga ou outro</p>
        <div className="esc-tipos" role="group" aria-label="Tipo do dia">
          {TIPOS.map(([id, nome]) => <button key={id} type="button" aria-pressed={tipo === id} className={`esc-tipo esc-${id}`} onClick={() => setTipo(id)}>{nome}</button>)}
          <button type="button" aria-pressed={tipo === "limpar"} className="esc-tipo" onClick={() => setTipo("limpar")}><Eraser size={13} /> Limpar</button>
        </div>
        {tipo === "trabalho" ? (
          <div className="esc-linha">
            <span className="esc-horas">Horário: <input type="time" value={entrada} onChange={(e) => setEntrada(e.target.value)} aria-label="Entrada" /> às <input type="time" value={saida} onChange={(e) => setSaida(e.target.value)} aria-label="Saída" /></span>
            {entrada !== pessoa.entrada || saida !== pessoa.saida ? <small className="muted">Só neste(s) dia(s); o padrão de {pessoa.nome.split(" ")[0]} é {pessoa.entrada}–{pessoa.saida}.</small> : null}
          </div>
        ) : null}
        <div className="esc-linha">
          <label>Repetir até <input type="date" value={ate} min={data} max={somarDias(data, 61)} onChange={(e) => setAte(e.target.value || data)} /></label>
        </div>
        {tipo !== "limpar" ? <input className="esc-nota" placeholder="Observação (opcional)" maxLength={200} value={nota} onChange={(e) => setNota(e.target.value)} /> : null}
        <div className="esc-acoes">
          <Button variant="ghost" size="sm" onClick={fechar}>Cancelar</Button>
          <Button size="sm" disabled={ocupado} onClick={aplicar}>Salvar</Button>
        </div>
        <section className="esc-extras-form">
          <h4><Clock size={14} /> Hora extra neste dia</h4>
          {extras.map((e) => (
            <div key={e.id} className="esc-extra-item">
              <span><strong>{formatarMin(e.minutos)}</strong> · {e.destino === "banco" ? "banco de horas" : "a pagar"}{e.motivo ? ` · ${e.motivo}` : ""}{e.lancadoPor ? <small className="muted"> · {e.lancadoPor}</small> : null}</span>
              <Button size="icon-sm" variant="ghost" aria-label="Apagar hora extra" onClick={() => void apagar.mutateAsync(e.id)}><Trash2 size={13} /></Button>
            </div>
          ))}
          <div className="esc-linha">
            <input type="number" min={0} max={12} value={horas} onChange={(e) => setHoras(e.target.value)} aria-label="Horas" /> h
            <input type="number" min={0} max={59} value={minutosExtra} onChange={(e) => setMinutosExtra(e.target.value)} aria-label="Minutos" /> min
            <select value={destino} onChange={(e) => setDestino(e.target.value as "pagar" | "banco")} aria-label="Destino da hora extra"><option value="pagar">A pagar</option><option value="banco">Banco de horas</option></select>
          </div>
          <input className="esc-nota" placeholder="Motivo (ex.: queda na rede, plantão)" maxLength={200} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
          {erroExtra ? <p className="rmapa-aviso">{erroExtra}</p> : null}
          <Button size="sm" variant="soft" disabled={totalExtra < 1 || lancar.isPending} onClick={() => void lancarExtra()}>Lançar {totalExtra ? formatarMin(totalExtra) : "hora extra"}</Button>
        </section>
      </div>
    </div>
  );
}

/** Demanda real da Agenda (últimas 4 semanas) contra quem está escalado em cada dia da semana: mostra o furo e sugere o mínimo. */
function PainelDemanda({ pessoas, grade, regras, mes, editavel }: { pessoas: Pessoa[]; grade: Grade; regras: Regras; mes: string; editavel: boolean }) {
  const [ligado, setLigado] = useState(false);
  const q = useDemandaHistorico(ligado);
  const salvar = useSalvarRegras();
  const [cap, setCap] = useState<Record<string, string>>(() => { try { return JSON.parse(localStorage.getItem("escala:capacidade") || "{}"); } catch { return {}; } });
  const [aviso, setAviso] = useState("");
  const mudarCap = (eq: string, v: string) => { const n = { ...cap, [eq]: v }; setCap(n); try { localStorage.setItem("escala:capacidade", JSON.stringify(n)); } catch { /* sem armazenamento */ } };
  const equipes = [["manutencao", "Técnicos (manutenção)"], ["instalacao", "Técnicos instalação"]] as const;
  const calcular = (eq: "manutencao" | "instalacao") => {
    const d = q.data?.[eq] as DemandaEquipe;
    const capacidade = Number(cap[eq]) > 0 ? Number(cap[eq]) : d.capacidade;
    const ps = pessoas.filter((p) => p.grupo === "rua" && (eq === "instalacao" ? p.equipe === "instalacao" : p.equipe !== "instalacao"));
    const demanda = demandaPorDiaDaSemana(d.osPorDia, q.data!.datas, capacidade);
    const cobertura = coberturaDaGrade(ps, grade, "rua", regras, mes);
    const planejado = cobertura.some((c) => c.max > 0);
    const pede = demanda.reduce((a, x) => a + x.necessarios, 0), da = ps.length * regras.diasTrabalhoSemana;
    return { d, capacidade, demanda, cobertura, planejado, furos: furosPorDiaDaSemana(demanda, cobertura), pede, da, pessoas: ps.length };
  };
  const aplicar = async (res: Array<ReturnType<typeof calcular>>) => {
    const porDia: Array<number | null> = Array.from({ length: 7 }, (_, dow) => res.reduce((a, r) => a + (r.demanda.find((x) => x.dia === dow)?.necessarios ?? 0), 0));
    try { await salvar.mutateAsync({ ...regras, rua: { ...regras.rua, porDia } }); setAviso("Mínimos por dia da semana atualizados nas Regras."); } catch (e) { setAviso(errorMessage(e)); }
  };
  if (!ligado) return (
    <section className="esc-card esc-card--larga" data-tour="esc-demanda">
      <h4>Demanda e furos</h4>
      <p className="muted">Lê as ordens de serviço das últimas 4 semanas na Agenda e mostra quantos técnicos cada dia da semana pede, e quantos faltam na escala.</p>
      <Button size="sm" variant="soft" onClick={() => setLigado(true)}>Calcular com o histórico da Agenda</Button>
    </section>
  );
  if (q.isPending) return <section className="esc-card esc-card--larga"><h4>Demanda e furos</h4><Skeleton lines={3} /><p className="muted">Lendo as últimas 4 semanas da Agenda. Pode levar alguns segundos.</p></section>;
  if (q.isError || !q.data) return <section className="esc-card esc-card--larga"><h4>Demanda e furos</h4><p className="rmapa-aviso">{errorMessage(q.error)}</p><Button size="sm" variant="ghost" onClick={() => void q.refetch()}>Tentar de novo</Button></section>;
  const res = equipes.map(([eq]) => calcular(eq));
  const maior = res.flatMap((r, i) => r.planejado ? r.furos.filter((f) => f.furo > 0).map((f) => ({ ...f, equipe: equipes[i][1] })) : []).sort((a, b) => b.furo - a.furo)[0];
  const periodo = `${q.data.de.split("-").reverse().join("/")} a ${q.data.ate.split("-").reverse().join("/")}`;
  return (
    <section className="esc-card esc-card--larga" data-tour="esc-demanda">
      <h4>Demanda e furos <small className="muted">Agenda de {periodo}</small></h4>
      {equipes.map(([eq, nome], i) => {
        const r = res[i];
        return (
          <div key={eq} className="esc-demanda-bloco">
            <h5>{nome} <small className="muted">{r.d.totalOs} OS · {r.d.tecnicos} técnicos no período</small></h5>
            <label className="esc-cap">OS que um técnico atende por dia: <input type="number" min={0.5} step={0.5} value={cap[eq] ?? ""} placeholder={String(r.capacidade || "")} onChange={(e) => mudarCap(eq, e.target.value)} aria-label={`OS por técnico por dia, ${nome}`} /> <small className="muted">{cap[eq] ? "valor seu" : "estimado pelo histórico"}</small></label>
            <p className={r.pede > r.da ? "esc-aviso-vermelho" : "muted"}>
              Na semana, a demanda pede {r.pede} dias de técnico; {r.pessoas} {r.pessoas === 1 ? "técnico" : "técnicos"} em {regras.diasTrabalhoSemana}x{7 - regras.diasTrabalhoSemana} dão {r.da}.
              {r.pede > r.da ? ` Faltam cerca de ${Math.ceil((r.pede - r.da) / regras.diasTrabalhoSemana)} ${Math.ceil((r.pede - r.da) / regras.diasTrabalhoSemana) === 1 ? "técnico" : "técnicos"}: nenhuma troca de folga resolve isso sozinha.` : " Dá para cobrir; o furo, se houver, é de distribuição das folgas."}
            </p>
            <table className="esc-cobertura" aria-label={`Demanda de ${nome}`}>
              <thead><tr><th />{DIA_DA_SEMANA_SEG_DOM.map((dia, k) => <th key={dia}>{DIAS_SEMANA_CURTO[k]}</th>)}</tr></thead>
              <tbody>
                <tr><th scope="row">OS por dia (média · pico)</th>{r.demanda.map((x) => <td key={x.dia}>{x.media.toLocaleString("pt-BR")} <small>pico {x.max}</small></td>)}</tr>
                <tr><th scope="row">Técnicos que pede</th>{r.demanda.map((x) => <td key={x.dia}>{x.necessarios}</td>)}</tr>
                <tr><th scope="row">Escalados (menor número)</th>{r.furos.map((x) => <td key={x.dia}>{r.planejado ? x.escalados : "—"}</td>)}</tr>
                <tr><th scope="row">Falta</th>{r.furos.map((x) => <td key={x.dia} className={clsx(r.planejado && x.furo > 0 && "esc-falta")}>{r.planejado ? (x.furo > 0 ? `−${x.furo}` : "ok") : "—"}</td>)}</tr>
              </tbody>
            </table>
          </div>
        );
      })}
      {maior ? <p className="esc-aviso-vermelho">O maior furo é {NOMES_DIA[maior.dia]}: faltam {maior.furo} em {maior.equipe}.</p> : <p className="muted">{res.some((r) => r.planejado) ? "Nenhum dia da semana fica abaixo da demanda média." : "Monte o mês para ver quantos técnicos faltam em cada dia."}</p>}
      <p className="muted">“Técnicos que pede” = média de OS do dia da semana ÷ OS que um técnico atende por dia. Quem tem folga, férias ou atestado já está fora da conta.</p>
      {aviso ? <p className="esc-aviso" role="status">{aviso}</p> : null}
      {editavel ? <Button size="sm" variant="soft" disabled={salvar.isPending} onClick={() => void aplicar(res)}>Usar como mínimo de cada dia da semana (técnicos de rua)</Button> : null}
    </section>
  );
}

/** Painel do administrador: por enquanto todos editam; aqui dá para restringir a algumas pessoas. */
function PainelPermissoes({ fechar }: { fechar: () => void }) {
  const q = usePermissoes(true);
  const salvar = useSalvarPermissoes();
  const [modo, setModo] = useState<"todos" | "lista" | null>(null);
  const [ids, setIds] = useState<Set<number> | null>(null);
  const [busca, setBusca] = useState("");
  const [erro, setErro] = useState("");
  const modoAtual = modo ?? q.data?.modo ?? "todos";
  const idsAtuais = ids ?? new Set(q.data?.ids ?? []);
  const lista = (q.data?.usuarios ?? []).filter((u) => `${u.nome} ${u.setor ?? ""}`.toLowerCase().includes(busca.toLowerCase()));
  const alternar = (id: number) => { const n = new Set(idsAtuais); if (n.has(id)) n.delete(id); else n.add(id); setIds(n); };
  return (
    <div className="esc-modal-fundo" role="dialog" aria-label="Permissões da escala" onMouseDown={(e) => { if (e.target === e.currentTarget) fechar(); }}>
      <div className="esc-modal">
        <button type="button" className="esc-fechar" aria-label="Fechar" onClick={fechar}><X size={16} /></button>
        <h3><ShieldCheck size={16} /> Quem pode editar a escala</h3>
        <p className="muted">Todos sempre podem ver. Administradores sempre podem editar.</p>
        {q.isPending ? <Skeleton lines={4} /> : q.isError ? <p className="rmapa-aviso">{errorMessage(q.error)}</p> : (
          <>
            <label className="esc-radio"><input type="radio" name="modo" checked={modoAtual === "todos"} onChange={() => setModo("todos")} /> <span><strong>Todos podem editar</strong> (como está hoje)</span></label>
            <label className="esc-radio"><input type="radio" name="modo" checked={modoAtual === "lista"} onChange={() => setModo("lista")} /> <span><strong>Só as pessoas escolhidas</strong> (e administradores)</span></label>
            {modoAtual === "lista" ? (
              <>
                <input placeholder="Buscar pessoa ou setor" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar pessoa" />
                <div className="esc-usuarios">
                  {lista.map((u) => (
                    <label key={u.id}><input type="checkbox" checked={idsAtuais.has(u.id)} onChange={() => alternar(u.id)} /> {u.nome}{u.setor ? <small className="muted"> · {u.setor}</small> : null}</label>
                  ))}
                </div>
                <p className="muted">{idsAtuais.size} {idsAtuais.size === 1 ? "pessoa escolhida" : "pessoas escolhidas"}.</p>
              </>
            ) : null}
          </>
        )}
        {erro ? <p className="rmapa-aviso">{erro}</p> : null}
        <div className="esc-acoes">
          <Button variant="ghost" size="sm" onClick={fechar}>Cancelar</Button>
          <Button size="sm" disabled={salvar.isPending || q.isPending} onClick={async () => { try { await salvar.mutateAsync({ modo: modoAtual, ids: [...idsAtuais] }); fechar(); } catch (e) { setErro(errorMessage(e)); } }}>Salvar</Button>
        </div>
      </div>
    </div>
  );
}

type Sugerido = { nome: string; equipe: "manutencao" | "instalacao" };
const NOME_EQUIPE = { manutencao: "Técnicos (manutenção)", instalacao: "Técnicos instalação" } as const;

function PainelPessoas({ pessoas, fechar, sugeridos }: { pessoas: Pessoa[]; fechar: () => void; sugeridos: Sugerido[] }) {
  const adicionar = useAdicionarPessoa(), editar = useEditarPessoa(), remover = useRemoverPessoa();
  const [nome, setNome] = useState("");
  const [grupo, setGrupo] = useState<Grupo>("noc");
  const [equipe, setEquipe] = useState<"manutencao" | "instalacao">("manutencao");
  const [entrada, setEntrada] = useState("08:00");
  const [saida, setSaida] = useState("17:00");
  const [erro, setErro] = useState("");
  const tentar = async (f: () => Promise<unknown>) => { setErro(""); try { await f(); } catch (e) { setErro(errorMessage(e)); } };
  const jaTem = new Set(pessoas.map((p) => p.nome.toLowerCase()));
  const novos = sugeridos.filter((n) => !jaTem.has(n.nome.toLowerCase()));
  const importar = (lista: Sugerido[]) => tentar(async () => { for (const n of lista) await adicionar.mutateAsync({ nome: n.nome, grupo: "rua", entrada: "08:00", saida: "17:00", equipe: n.equipe }); });
  return (
    <div className="esc-modal-fundo" role="dialog" aria-label="Pessoas da escala" onMouseDown={(e) => { if (e.target === e.currentTarget) fechar(); }}>
      <div className="esc-modal">
        <button type="button" className="esc-fechar" aria-label="Fechar" onClick={fechar}><X size={16} /></button>
        <h3>Pessoas da escala</h3>
        <p className="muted">O horário padrão vale para todos os dias; dá para mudar o horário de um dia específico clicando na célula.</p>
        {GRUPOS.map(([g, titulo]) => (
          <section key={g}>
            <h4>{titulo}</h4>
            {pessoas.filter((p) => p.grupo === g).map((p) => <LinhaPessoa key={p.id} p={p} salvar={(v) => tentar(() => editar.mutateAsync({ ...v, padrao: p.padrao ?? null, id: p.id }))} remover={() => tentar(() => remover.mutateAsync(p.id))} />)}
            {!pessoas.some((p) => p.grupo === g) ? <p className="muted">Ninguém ainda.</p> : null}
          </section>
        ))}
        <section>
          <h4><UserPlus size={14} /> Adicionar</h4>
          {novos.length ? (
            <div className="esc-sugeridos">
              {(["manutencao", "instalacao"] as const).map((eq) => {
                const lista = novos.filter((n) => n.equipe === eq);
                if (!lista.length) return null;
                return (
                  <div key={eq} className="esc-sugeridos-linha">
                    <span className="muted">{eq === "manutencao" ? "Agenda Manutenção" : "Agenda Instalação"}:</span>
                    {lista.map((n) => <button key={n.nome} type="button" className="esc-chip" onClick={() => { setNome(n.nome); setGrupo("rua"); setEquipe(n.equipe); setEntrada("08:00"); setSaida("17:00"); }}>{n.nome}</button>)}
                    <Button size="sm" variant="soft" disabled={adicionar.isPending} onClick={() => void importar(lista)}>Adicionar todos ({lista.length})</Button>
                  </div>
                );
              })}
            </div>
          ) : null}
          <div className="esc-form">
            <input placeholder="Nome" value={nome} maxLength={80} onChange={(e) => setNome(e.target.value)} aria-label="Nome" />
            <select value={grupo} onChange={(e) => setGrupo(e.target.value as Grupo)} aria-label="Grupo"><option value="noc">NOC</option><option value="rua">Técnico de rua</option></select>
            {grupo === "rua" ? <select value={equipe} onChange={(e) => setEquipe(e.target.value as "manutencao" | "instalacao")} aria-label="Equipe"><option value="manutencao">Manutenção</option><option value="instalacao">Instalação</option></select> : null}
            <input type="time" value={entrada} onChange={(e) => setEntrada(e.target.value)} aria-label="Entrada" />
            <input type="time" value={saida} onChange={(e) => setSaida(e.target.value)} aria-label="Saída" />
            <Button size="sm" disabled={nome.trim().length < 2 || adicionar.isPending} onClick={() => tentar(async () => { await adicionar.mutateAsync({ nome, grupo, entrada, saida, equipe: grupo === "rua" ? equipe : null }); setNome(""); })}>Adicionar</Button>
          </div>
        </section>
        {erro ? <p className="rmapa-aviso">{erro}</p> : null}
      </div>
    </div>
  );
}

function LinhaPessoa({ p, salvar, remover }: { p: Pessoa; salvar: (v: { nome: string; grupo: Grupo; entrada: string; saida: string; equipe: "manutencao" | "instalacao" | null }) => void; remover: () => void }) {
  const [nome, setNome] = useState(p.nome), [grupo, setGrupo] = useState(p.grupo), [entrada, setEntrada] = useState(p.entrada), [saida, setSaida] = useState(p.saida);
  const [equipe, setEquipe] = useState(p.equipe ?? "manutencao");
  const mudou = nome !== p.nome || grupo !== p.grupo || (grupo === "rua" && equipe !== (p.equipe ?? "manutencao")) || entrada !== p.entrada || saida !== p.saida;
  return (
    <div className="esc-form">
      <input value={nome} onChange={(e) => setNome(e.target.value)} aria-label={`Nome de ${p.nome}`} />
      <select value={grupo} onChange={(e) => setGrupo(e.target.value as Grupo)} aria-label="Grupo"><option value="noc">NOC</option><option value="rua">Técnico de rua</option></select>
      {grupo === "rua" ? <select value={equipe} onChange={(e) => setEquipe(e.target.value as "manutencao" | "instalacao")} aria-label="Equipe"><option value="manutencao">Manutenção</option><option value="instalacao">Instalação</option></select> : null}
      <input type="time" value={entrada} onChange={(e) => setEntrada(e.target.value)} aria-label="Entrada" />
      <input type="time" value={saida} onChange={(e) => setSaida(e.target.value)} aria-label="Saída" />
      <Button size="sm" variant={mudou ? "default" : "ghost"} disabled={!mudou} onClick={() => salvar({ nome, grupo, entrada, saida, equipe: grupo === "rua" ? equipe : null })}>Salvar</Button>
      <Button size="sm" variant="ghost" aria-label={`Remover ${p.nome}`} onClick={() => { if (window.confirm(`Tirar ${p.nome} da escala? O histórico dos dias fica guardado.`)) remover(); }}><X size={14} /></Button>
    </div>
  );
}

/** Modelo da semana: marca, para cada pessoa, os dias de folga que se repetem (com rodízio de 1 a 4 semanas). */
function PainelModelo({ pessoas, regras, categoria, fechar }: { pessoas: Pessoa[]; regras: Regras; categoria: Grupo; fechar: () => void }) {
  const editar = useEditarPessoa();
  const ps = pessoas.filter((p) => p.grupo === categoria);
  const inicio = inicioDaSemana(today());
  const [modelos, setModelos] = useState<Map<number, Padrao | null>>(() => new Map(ps.map((p) => [p.id, p.padrao ? { inicio, semanas: alinharPadrao(p.padrao, inicio) } : null])));
  const [rodizio, setRodizio] = useState(() => Math.max(1, ...ps.map((p) => p.padrao?.semanas.length ?? 1)));
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const atual = (p: Pessoa): Padrao => {
    const m = modelos.get(p.id);
    const semanas = Array.from({ length: rodizio }, (_, i) => m?.semanas[i % Math.max(1, m.semanas.length)] ?? []);
    return { inicio, semanas };
  };
  const alternar = (p: Pessoa, semana: number, dia: number) => {
    const m = atual(p);
    const set = new Set(m.semanas[semana]);
    if (set.has(dia)) set.delete(dia); else set.add(dia);
    if (set.size > 6) return;
    const semanas = m.semanas.map((x, i) => (i === semana ? [...set].sort((a, b) => a - b) : x));
    setModelos(new Map(modelos).set(p.id, { ...m, semanas }));
  };
  const sugerirTudo = () => {
    const r = sugerirModelo(ps.map((p) => ({ ...p, padrao: null })), categoria, regras, inicio, rodizio);
    setModelos(new Map(ps.map((p) => [p.id, r.get(p.id) ?? null])));
  };
  // Conta exatamente o que está na tabela: quem não está com F naquele dia da semana, em cada semana do rodízio.
  const trabalhando = Array.from({ length: rodizio }, (_, i) => DIA_DA_SEMANA_SEG_DOM.map((dia) => ({
    dia, n: ps.filter((p) => !atual(p).semanas[i].includes(dia)).length, exigido: minimoNoDiaSemana(regras, categoria, dia),
  })));
  const abaixo = trabalhando.some((sem) => sem.some((c) => c.n < c.exigido));
  const salvar = async () => {
    setErro(""); setSalvando(true);
    try {
      for (const p of ps) {
        const novo = modelos.get(p.id) ? atual(p) : null;
        const antes = p.padrao ? { inicio, semanas: alinharPadrao(p.padrao, inicio) } : null;
        if (JSON.stringify(novo) === JSON.stringify(antes)) continue;
        await editar.mutateAsync({ id: p.id, nome: p.nome, grupo: p.grupo, entrada: p.entrada, saida: p.saida, equipe: p.equipe ?? null, padrao: novo });
      }
      fechar();
    } catch (e) { setErro(errorMessage(e)); } finally { setSalvando(false); }
  };
  return (
    <div className="esc-modal-fundo" role="dialog" aria-label="Modelo da semana" onMouseDown={(e) => { if (e.target === e.currentTarget) fechar(); }}>
      <div className="esc-modal esc-modal--larga">
        <button type="button" className="esc-fechar" aria-label="Fechar" onClick={fechar}><X size={16} /></button>
        <h3>Modelo da semana · {categoria === "noc" ? "NOC" : "Técnicos de rua"}</h3>
        <p className="muted">Marque os dias de <strong>folga</strong> de cada pessoa. “Montar o mês” repete esse modelo semana a semana. Com rodízio, a folga muda a cada semana (ex.: quem folgou na segunda trabalha no sábado).</p>
        <div className="esc-form">
          <label>Rodízio de <select value={rodizio} onChange={(e) => setRodizio(Number(e.target.value))}>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n} {n === 1 ? "semana (igual toda semana)" : "semanas"}</option>)}</select></label>
          <Button size="sm" variant="soft" onClick={sugerirTudo} disabled={!ps.length}><Sparkles size={13} /> Sugerir modelo</Button>
        </div>
        {!ps.length ? <p className="muted">Ninguém neste grupo ainda. Cadastre em Pessoas.</p> : (
          <table className="esc-modelo">
            <thead><tr><th>Pessoa</th>{rodizio > 1 ? <th>Semana</th> : null}{DIAS_SEMANA_CURTO.map((d) => <th key={d}>{d}</th>)}</tr></thead>
            <tbody>
              {ps.map((p) => atual(p).semanas.map((sem, i) => (
                <tr key={`${p.id}-${i}`}>
                  {i === 0 ? <th scope="row" rowSpan={rodizio}>{p.nome}</th> : null}
                  {rodizio > 1 ? <td className="muted">{i + 1}ª{i === 0 ? " (esta)" : i === 1 ? " (próxima)" : ""}</td> : null}
                  {DIA_DA_SEMANA_SEG_DOM.map((dia) => {
                    const folga = sem.includes(dia);
                    return <td key={dia}><button type="button" aria-pressed={folga} aria-label={`${p.nome}, ${DIAS_SEMANA_CURTO[DIA_DA_SEMANA_SEG_DOM.indexOf(dia)]}${i ? `, semana ${i + 1}` : ""}: ${folga ? "folga" : "trabalha"}`} className={clsx("esc-mod-cel", folga ? "esc-folga" : "esc-trabalho")} onClick={() => alternar(p, i, dia)}>{folga ? "F" : "T"}</button></td>;
                  })}
                </tr>
              )))}
              {trabalhando.map((sem, i) => (
                <tr key={`t${i}`} className="esc-total">
                  {i === 0 ? <th scope="row" rowSpan={rodizio}>Trabalhando</th> : null}
                  {rodizio > 1 ? <td className="muted">{i + 1}ª</td> : null}
                  {sem.map((c) => <td key={c.dia} className={clsx(c.n < c.exigido && "esc-falta")} title={`Mínimo ${c.exigido}`}>{c.n}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {abaixo ? <p className="esc-aviso-vermelho">Há dia da semana abaixo do mínimo (em vermelho). Ajuste as folgas ou o mínimo em Regras.</p> : null}
        {erro ? <p className="rmapa-aviso">{erro}</p> : null}
        <div className="esc-acoes">
          <Button variant="ghost" size="sm" onClick={fechar}>Cancelar</Button>
          <Button size="sm" disabled={salvando || !ps.length} onClick={() => void salvar()}>Salvar modelo</Button>
        </div>
      </div>
    </div>
  );
}

function PainelRegras({ regras, fechar }: { regras: Regras; fechar: () => void }) {
  const salvar = useSalvarRegras();
  const [r, setR] = useState<Regras>(regras);
  const [erro, setErro] = useState("");
  const num = (v: string) => Math.max(0, Math.floor(Number(v) || 0));
  const minimo = (g: Grupo, k: "util" | "sab" | "dom", v: string) => setR({ ...r, [g]: { ...r[g], minimo: { ...r[g].minimo, [k]: num(v) } } } as Regras);
  const campos = (g: Grupo) => (["util", "sab", "dom"] as const).map((k) => (
    <label key={k}>{k === "util" ? "Seg a sex" : k === "sab" ? "Sábado" : "Domingo"} <input type="number" min={0} max={50} value={r[g].minimo[k]} onChange={(e) => minimo(g, k, e.target.value)} /></label>
  ));
  return (
    <div className="esc-modal-fundo" role="dialog" aria-label="Regras da escala" onMouseDown={(e) => { if (e.target === e.currentTarget) fechar(); }}>
      <div className="esc-modal">
        <button type="button" className="esc-fechar" aria-label="Fechar" onClick={fechar}><X size={16} /></button>
        <h3>Regras da escala</h3>
        <p className="muted">É com estas regras que o sistema monta o mês, avisa quando algo não fecha e sugere trocas. Confirme os limites legais com a contabilidade.</p>
        <section>
          <h4>Jornada</h4>
          <div className="esc-form">
            <label>Dias de trabalho por semana <input type="number" min={1} max={7} value={r.diasTrabalhoSemana} onChange={(e) => setR({ ...r, diasTrabalhoSemana: num(e.target.value) })} /></label>
            <label>Máximo de dias seguidos <input type="number" min={1} max={14} value={r.maxDiasSeguidos} onChange={(e) => setR({ ...r, maxDiasSeguidos: num(e.target.value) })} /></label>
            <label>Horas de um dia de trabalho <input type="number" min={1} max={12} value={Math.round(r.jornadaMin / 60)} onChange={(e) => setR({ ...r, jornadaMin: Math.min(12, Math.max(1, num(e.target.value))) * 60 })} /></label>
          </div>
          <p className="muted">5 dias de trabalho = escala 5x2 (duas folgas por semana).</p>
        </section>
        <section>
          <h4>NOC: mínimo de pessoas por dia</h4>
          <div className="esc-form">{campos("noc")}</div>
          <label className="esc-radio"><input type="checkbox" checked={!!r.conferirHorarios} onChange={(e) => setR({ ...r, conferirHorarios: e.target.checked })} /> <span>Conferir também os horários (alguém no NOC o dia todo)</span></label>
          {r.conferirHorarios ? (
            <div className="esc-form">
              <label>Alguém no NOC das <input type="time" value={r.noc.inicio} onChange={(e) => setR({ ...r, noc: { ...r.noc, inicio: e.target.value } })} /></label>
              <label>até <input type="time" value={r.noc.fim} onChange={(e) => setR({ ...r, noc: { ...r.noc, fim: e.target.value } })} /></label>
            </div>
          ) : <p className="muted">Desligado: a escala se guia pelos dias da semana. Ligue se quiser avisos de horário descoberto.</p>}
          <p className="muted">Mínimo 0 num tipo de dia significa que o NOC não funciona nele.</p>
        </section>
        <section>
          <h4>Técnicos de rua: mínimo por dia</h4>
          <div className="esc-form">{campos("rua")}</div>
          <h5>Mínimo por dia da semana <small className="muted">(vazio = usa o de cima)</small></h5>
          <div className="esc-form">
            {DIA_DA_SEMANA_SEG_DOM.map((dow, k) => (
              <label key={dow}>{DIAS_SEMANA_CURTO[k]} <input type="number" min={0} max={50} value={r.rua.porDia?.[dow] ?? ""} placeholder="—" onChange={(e) => {
                const v = e.target.value === "" ? null : num(e.target.value);
                const porDia = Array.from({ length: 7 }, (_, i) => (i === dow ? v : r.rua.porDia?.[i] ?? null));
                setR({ ...r, rua: { ...r.rua, porDia: porDia.some((x) => x !== null) ? porDia : undefined } });
              }} /></label>
            ))}
            {r.rua.porDia ? <Button size="sm" variant="ghost" onClick={() => setR({ ...r, rua: { ...r.rua, porDia: undefined } })}>Limpar</Button> : null}
          </div>
          <p className="muted">Preenchido pelo botão “Usar como mínimo” do painel Demanda e furos, ou à mão.</p>
        </section>
        {erro ? <p className="rmapa-aviso">{erro}</p> : null}
        <div className="esc-acoes">
          <Button variant="ghost" size="sm" onClick={fechar}>Cancelar</Button>
          <Button size="sm" disabled={salvar.isPending} onClick={async () => { try { await salvar.mutateAsync(r); fechar(); } catch (e) { setErro(errorMessage(e)); } }}>Salvar regras</Button>
        </div>
      </div>
    </div>
  );
}

function QuemFolga({ pessoas, grade, base }: { pessoas: Pessoa[]; grade: Grade; base: string }) {
  const bloco = (data: string, rotulo: string) => (
    <div className="esc-folga-bloco">
      <strong>{rotulo}</strong>
      {GRUPOS.map(([g, nome]) => {
        const lista = quemFolga(pessoas.filter((p) => p.grupo === g), grade, data);
        if (!pessoas.some((p) => p.grupo === g)) return null;
        return <span key={g} className="esc-folga-grupo"><em>{nome}:</em> {lista.length ? lista.map((x) => <b key={x.pessoa.id} className={`esc-nome esc-${x.tipo}`}>{x.pessoa.nome.split(" ")[0]}{x.tipo !== "folga" ? ` (${x.tipo === "ferias" ? "férias" : "atestado"})` : ""}</b>) : <span className="muted">ninguém</span>}</span>;
      })}
    </div>
  );
  return (
    <div className="esc-folgas" data-tour="esc-folgas">
      <CalendarCheck size={16} />
      {bloco(base, "Folga hoje")}
      {bloco(somarDias(base, 1), "Amanhã")}
    </div>
  );
}

export default function Escalas({ active }: { active: boolean }) {
  const [mes, setMes] = useState(mesAtual());
  const q = useEscala(mes, active);
  const salvarDias = useSalvarDias();
  const [celula, setCelula] = useState<{ pessoa: Pessoa; data: string } | null>(null);
  const [pessoasAberto, setPessoasAberto] = useState(false);
  const [regrasAberto, setRegrasAberto] = useState(false);
  const [permissoesAberto, setPermissoesAberto] = useState(false);
  const [modeloAberto, setModeloAberto] = useState(false);
  const [categoria, setCategoria] = useState<Grupo>("noc");
  const apagarExtra = useApagarExtra();
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [todasSugestoes, setTodasSugestoes] = useState(false);
  const feed = useAgendaFeed("agenda", [today()], active && pessoasAberto);
  const instalacao = useInstallationFeed([today()], active && pessoasAberto);

  const d = q.data;
  const pessoas = useMemo(() => d?.pessoas ?? [], [d?.pessoas]);
  const regras = d?.regras;
  const grade = useMemo(() => montarGrade(d?.dias ?? []), [d?.dias]);
  const dias = useMemo(() => diasDoMes(mes), [mes]);
  const editavel = !!d?.podeEditar;
  const hoje = today();

  const extras = useMemo(() => d?.extras ?? [], [d?.extras]);
  const extraPorCelula = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of extras) m.set(`${e.pessoaId}|${e.data}`, (m.get(`${e.pessoaId}|${e.data}`) ?? 0) + e.minutos);
    return m;
  }, [extras]);
  const analise = useMemo(() => {
    if (!regras || !pessoas.length) return null;
    const lista = gradeParaLista(grade);
    return {
      extras: resumoDasExtras(pessoas, extras, d?.banco ?? [], regras, mes),
      comentariosExtras: comentariosDeExtras(pessoas, extras, d?.banco ?? [], regras, mes),
      alertas: problemas(pessoas, grade, regras, mes),
      sugestoes: sugerir(pessoas, lista, regras, mes),
      comentarios: comentarios(pessoas, grade, regras, mes),
      resumo: resumoDasPessoas(pessoas, grade, mes),
    };
  }, [pessoas, grade, regras, mes, extras, d?.banco]);

  const tecnicosDaAgenda = useMemo<Sugerido[]>(() => {
    const manut = [...new Set(feed.items.map((o) => String(o.tecnico || "").trim()).filter(Boolean))];
    const inst = [...new Set(instalacao.technicians.map((t) => String(t.nome || "").trim()).filter(Boolean))];
    const jaManut = new Set(manut.map((n) => n.toLowerCase()));
    return [
      ...manut.sort((a, b) => a.localeCompare(b, "pt-BR")).map((nome) => ({ nome, equipe: "manutencao" as const })),
      ...inst.filter((n) => !jaManut.has(n.toLowerCase())).sort((a, b) => a.localeCompare(b, "pt-BR")).map((nome) => ({ nome, equipe: "instalacao" as const })),
    ];
  }, [feed.items, instalacao.technicians]);
  const doGrupo = useMemo(() => new Map(pessoas.map((p) => [p.id, p.grupo])), [pessoas]);
  const deAgora = (id?: number) => id === undefined || doGrupo.get(id) === categoria;
  const cobertura = useMemo(() => (regras && pessoas.some((p) => p.grupo === categoria) ? coberturaDaGrade(pessoas, grade, categoria, regras, mes) : []), [pessoas, grade, regras, mes, categoria]);
  const sugestoesDaCategoria = (analise?.sugestoes ?? []).filter((x) => deAgora(x.mudancas[0]?.pessoaId));
  const alertasDaCategoria = (analise?.alertas ?? []).filter((a) => (a.grupo ? a.grupo === categoria : deAgora(a.pessoaId)));

  const gravar = async (itens: ItemDia[], ok?: string) => {
    setErro("");
    try { await salvarDias.mutateAsync(itens); setAviso(ok ?? ""); setCelula(null); } catch (e) { setErro(errorMessage(e)); }
  };
  const montar = () => {
    if (!regras) return;
    const novos = gerarEscala(pessoas, d?.dias ?? [], regras, mes);
    if (!novos.length) { setAviso("Todos os dias do mês já estão marcados."); return; }
    void gravar(novos, `Mês montado: ${novos.length} dias preenchidos. Ajuste o que quiser clicando nas células.`);
  };
  /** Marca como trabalho todos os dias em branco do mês, só da categoria aberta; depois é só ir encaixando as folgas. */
  const preencherTrabalho = () => {
    const ps = pessoas.filter((p) => p.grupo === categoria);
    const itens: ItemDia[] = ps.flatMap((p) => dias.filter((d) => !grade.get(p.id)?.has(d)).map((d) => ({ pessoaId: p.id, data: d, tipo: "trabalho" as const })));
    const nome = categoria === "noc" ? "NOC" : "Técnicos de rua";
    if (!itens.length) { setAviso(`${nome}: todos os dias de ${tituloMes(mes)} já estão marcados.`); return; }
    if (!window.confirm(`Marcar ${itens.length} dias em branco de ${tituloMes(mes)} como trabalho (${nome})? O que já está marcado não muda.`)) return;
    void gravar(itens, `${nome}: ${itens.length} dias marcados como trabalho. Agora é só clicar nos dias para encaixar as folgas.`);
  };
  const limparMes = () => {
    const alvo = (d?.dias ?? []).filter((x) => x.data.startsWith(mes) && (x.tipo === "trabalho" || x.tipo === "folga"));
    if (!alvo.length) return;
    if (!window.confirm(`Limpar ${alvo.length} marcações de trabalho e folga de ${tituloMes(mes)}? Férias e atestados ficam.`)) return;
    void gravar(alvo.map((x) => ({ pessoaId: x.pessoaId, data: x.data, tipo: "limpar" as const })), "Mês limpo.");
  };
  const aceitar = (s: Sugestao) => void gravar(s.mudancas, "Sugestão aplicada.");

  if (q.isPending) return <div className="esc" aria-busy="true"><Skeleton lines={1} /><Skeleton lines={8} /></div>;
  if (q.isError || !d || !regras) return <EmptyState icon={AlertTriangle} tone="warn" title="Não foi possível abrir as escalas" action={<Button onClick={() => q.refetch()}>Tentar de novo</Button>}>{errorMessage(q.error)}</EmptyState>;

  return (
    <div className="esc">
      <div className="esc-barra">
        <div className="esc-mes">
          <Button variant="ghost" size="icon-sm" aria-label="Mês anterior" onClick={() => setMes(somarMes(mes, -1))}><ChevronLeft size={16} /></Button>
          <strong>{tituloMes(mes)}</strong>
          <Button variant="ghost" size="icon-sm" aria-label="Próximo mês" onClick={() => setMes(somarMes(mes, 1))}><ChevronRight size={16} /></Button>
          {mes !== mesAtual() ? <Button variant="ghost" size="sm" onClick={() => setMes(mesAtual())}>Este mês</Button> : null}
        </div>
        {editavel ? (
          <div className="esc-botoes">
            <Button size="sm" data-tour="esc-montar" onClick={montar} disabled={!pessoas.length || salvarDias.isPending}><Wand2 size={14} /> Montar o mês</Button>
            <Button size="sm" variant="ghost" onClick={preencherTrabalho} disabled={!pessoas.some((p) => p.grupo === categoria) || salvarDias.isPending} title="Marca os dias em branco da categoria aberta como trabalho"><Briefcase size={14} /> Preencher com trabalho</Button>
            <Button size="sm" variant="ghost" onClick={limparMes} disabled={!pessoas.length}><Eraser size={14} /> Limpar mês</Button>
            <Button size="sm" variant="ghost" onClick={() => setModeloAberto(true)} disabled={!pessoas.some((p) => p.grupo === categoria)}><CalendarCheck size={14} /> Modelo da semana</Button>
            <Button size="sm" variant="ghost" onClick={() => setPessoasAberto(true)}><Users size={14} /> Pessoas</Button>
            <Button size="sm" variant="ghost" onClick={() => setRegrasAberto(true)}><Settings2 size={14} /> Regras</Button>
            {d.admin ? <Button size="sm" variant="ghost" onClick={() => setPermissoesAberto(true)}><ShieldCheck size={14} /> Permissões</Button> : null}
          </div>
        ) : <Badge tone="neutral">Só visualização</Badge>}
        {!editavel && d.admin ? <Button size="sm" variant="ghost" onClick={() => setPermissoesAberto(true)}><ShieldCheck size={14} /> Permissões</Button> : null}
      </div>
      {erro ? <p className="rmapa-aviso">{erro}</p> : null}
      {aviso ? <p className="esc-aviso" role="status">{aviso}</p> : null}

      {!pessoas.length ? (
        <EmptyState icon={Users} title="Nenhuma pessoa na escala">
          {editavel ? <>Comece em <strong>Pessoas</strong>: coloque o NOC (cada um com o seu horário de entrada) e os técnicos de rua. Depois use <strong>Montar o mês</strong>.</> : "Quem monta a escala ainda não cadastrou ninguém."}
        </EmptyState>
      ) : (
        <>
          <QuemFolga pessoas={pessoas} grade={grade} base={hoje} />
          <div className="esc-categorias" role="tablist" aria-label="Categoria">
            {GRUPOS.map(([g, nome]) => <button key={g} type="button" role="tab" aria-selected={categoria === g} className={clsx("esc-categoria", categoria === g && "ativa")} onClick={() => setCategoria(g)}>{nome} <small>{pessoas.filter((p) => p.grupo === g).length}</small></button>)}
          </div>
          <div className="esc-rolagem">
            <table className="esc-grade" data-tour="esc-grade">
              <thead>
                <tr>
                  <th className="esc-nome-col">Pessoa</th>
                  {dias.map((dia) => {
                    const t = tipoDoDia(dia), f = feriadoEm(dia);
                    return (
                      <th key={dia} className={clsx("esc-dia", t !== "util" && "esc-fds", t === "sab" && "esc-sab", t === "dom" && "esc-dom", f && "esc-feriado", dia === hoje && "esc-hoje")}
                        title={f ? `${f.nome}${f.facultativo ? " (ponto facultativo)" : " (feriado nacional)"}` : t === "sab" ? "Sábado" : t === "dom" ? "Domingo" : undefined}>
                        <em className="esc-dia-tag">{f ? (f.facultativo ? "FAC" : "FER") : t === "sab" ? "SÁB" : t === "dom" ? "DOM" : ""}</em>
                        <span>{dia.slice(8)}</span><small>{LETRA[diaDaSemana(dia)]}</small>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {GRUPOS.filter(([g]) => g === categoria).map(([g]) => {
                  const ps = pessoas.filter((p) => p.grupo === g);
                  if (!ps.length) return <tr key={g}><td colSpan={dias.length + 1} className="muted">Ninguém em {g === "noc" ? "NOC" : "Técnicos de rua"} ainda. Cadastre em Pessoas.</td></tr>;
                  const secoes: Array<[string, Pessoa[]]> = g === "noc" ? [["NOC", ps]] : [
                    [NOME_EQUIPE.manutencao, ps.filter((p) => p.equipe !== "instalacao")],
                    [NOME_EQUIPE.instalacao, ps.filter((p) => p.equipe === "instalacao")],
                  ];
                  return (
                    <GrupoLinhas key={g} secoes={secoes} grupo={g} todas={pessoas} grade={grade} extraPorCelula={extraPorCelula} dias={dias} regras={regras} hoje={hoje} editavel={editavel} aoClicar={(pessoa, data) => setCelula({ pessoa, data })} />
                  );
                })}
              </tbody>
            </table>
          </div>
          {cobertura.some((c) => c.max > 0) ? (
            <table className="esc-cobertura" aria-label="Cobertura por dia da semana">
              <caption>Quantos trabalham em cada dia da semana em {tituloMes(mes)} (menor–maior)</caption>
              <thead><tr>{DIA_DA_SEMANA_SEG_DOM.map((dia, i) => <th key={dia}>{DIAS_SEMANA_CURTO[i]}</th>)}</tr></thead>
              <tbody><tr>{cobertura.map((c) => <td key={c.dia} className={clsx(c.min < c.exigido && "esc-falta")} title={`Mínimo ${c.exigido}`}>{c.min === c.max ? c.min : `${c.min}–${c.max}`} <small>mín. {c.exigido}</small></td>)}</tr></tbody>
            </table>
          ) : null}
          <div className="esc-legenda">
            <span className="esc-trabalho"><b>8h</b> trabalho (hora de entrada)</span>
            <span className="esc-folga"><b>F</b> folga</span>
            <span className="esc-ferias"><b>Fé</b> férias</span>
            <span className="esc-atestado"><b>At</b> atestado</span>
            <span className="esc-banco"><b>Bh</b> folga de banco de horas</span>
            <span><em className="esc-extra">+2h</em> hora extra</span>
            <span><i className="esc-ponto" /> horário diferente do padrão</span>
            <span><b className="esc-leg-fds">SÁB/DOM</b> fim de semana</span>
            <span><b className="esc-leg-feriado">FER</b> feriado nacional · <b className="esc-leg-feriado">FAC</b> ponto facultativo</span>
          </div>

          {analise ? (
            <div className="esc-analise" data-tour="esc-analise">
              <section className="esc-card">
                <h4><Lightbulb size={15} /> Sugestões</h4>
                {sugestoesDaCategoria.length > 1 && editavel ? (
                  <Button size="sm" variant="soft" disabled={salvarDias.isPending} onClick={() => void gravar(sugestoesDaCategoria.flatMap((x) => x.mudancas), `${sugestoesDaCategoria.length} sugestões aplicadas.`)}>
                    <Sparkles size={13} /> Aplicar todas ({sugestoesDaCategoria.length})
                  </Button>
                ) : null}
                {sugestoesDaCategoria.length ? (todasSugestoes ? sugestoesDaCategoria : sugestoesDaCategoria.slice(0, 4)).map((s) => (
                  <div key={s.id} className="esc-sug">
                    <strong>{s.titulo}</strong>
                    <ul>{s.porque.map((t) => <li key={t}>{t}</li>)}</ul>
                    {editavel ? <Button size="sm" variant="soft" disabled={salvarDias.isPending} onClick={() => aceitar(s)}><Sparkles size={13} /> Aplicar</Button> : null}
                  </div>
                )) : <p className="muted">Nenhuma troca a sugerir neste mês.</p>}
                {sugestoesDaCategoria.length > 4 ? <Button size="sm" variant="ghost" onClick={() => setTodasSugestoes((v) => !v)}>{todasSugestoes ? "Mostrar menos" : `Ver as outras ${sugestoesDaCategoria.length - 4}`}</Button> : null}
              </section>
              <section className="esc-card">
                <h4><CheckCircle2 size={15} /> Comentários</h4>
                {[...analise.comentarios, ...analise.comentariosExtras].filter((c) => c.texto.startsWith("NOC") ? categoria === "noc" : c.texto.startsWith("Rua") ? categoria === "rua" : true).map((c, i) => <p key={i} className={`esc-coment esc-coment--${c.tom}`}>{c.texto}</p>)}
                {alertasDaCategoria.length ? (
                  <>
                    <h5>Alertas ({alertasDaCategoria.length})</h5>
                    <ul className="esc-alertas">{alertasDaCategoria.slice(0, 12).map((a) => <li key={a.chave}>{a.texto}</li>)}</ul>
                    {alertasDaCategoria.length > 12 ? <p className="muted">E mais {alertasDaCategoria.length - 12}.</p> : null}
                  </>
                ) : null}
              </section>
              {categoria === "rua" ? <PainelDemanda pessoas={pessoas} grade={grade} regras={regras} mes={mes} editavel={editavel} /> : null}
              <section className="esc-card esc-card--larga">
                <h4><Clock size={15} /> Horas extras de {tituloMes(mes)}</h4>
                {extras.filter((e) => e.data.startsWith(mes)).length ? (
                  <table className="esc-resumo">
                    <thead><tr><th>Quando</th><th>Pessoa</th><th>Tempo</th><th>Destino</th><th>Motivo</th><th>Lançado por</th>{editavel ? <th /> : null}</tr></thead>
                    <tbody>
                      {extras.filter((e) => e.data.startsWith(mes)).map((e) => (
                        <tr key={e.id}>
                          <td>{nomeDoDia(e.data)}</td><td>{pessoas.find((p) => p.id === e.pessoaId)?.nome ?? "—"}</td><td>{formatarMin(e.minutos)}</td>
                          <td>{e.destino === "banco" ? "Banco de horas" : "A pagar"}</td><td>{e.motivo ?? "—"}</td><td>{e.lancadoPor ?? "—"}</td>
                          {editavel ? <td><Button size="icon-sm" variant="ghost" aria-label="Apagar hora extra" onClick={() => void apagarExtra.mutateAsync(e.id)}><Trash2 size={13} /></Button></td> : null}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : <p className="muted">Nenhuma hora extra lançada neste mês. Clique no dia da pessoa e use “Hora extra neste dia”.</p>}
              </section>
              <section className="esc-card esc-card--larga">
                <h4>Resumo do mês</h4>
                <table className="esc-resumo">
                  <thead><tr><th>Pessoa</th><th>Trabalho</th><th>Folgas</th><th>Férias</th><th>Sábados</th><th>Domingos</th><th>Extras</th><th>Banco de horas</th></tr></thead>
                  <tbody>{analise.resumo.filter((r) => r.pessoa.grupo === categoria).map((r) => <tr key={r.pessoa.id}><td>{r.pessoa.nome} <small className="muted">{r.pessoa.grupo === "noc" ? "NOC" : "rua"}</small></td><td>{r.trabalho}</td><td>{r.folgas}</td><td>{r.ferias + r.atestados}</td><td>{r.sabados}</td><td>{r.domingos}</td>{(() => { const x = analise.extras.find((e) => e.pessoaId === r.pessoa.id); return <><td title={x ? `A pagar ${formatarMin(x.pagarMin)} · banco ${formatarMin(x.bancoMin)}` : ""}>{x && x.totalMin ? formatarMin(x.totalMin) : "—"}</td><td className={x && x.saldoBancoMin < 0 ? "esc-neg" : ""}>{x && (x.saldoBancoMin || x.bancoMin) ? formatarMin(x.saldoBancoMin) : "—"}</td></>; })()}</tr>)}</tbody>
                </table>
              </section>
            </div>
          ) : null}
        </>
      )}

      {celula ? <EditorCelula pessoa={celula.pessoa} data={celula.data} atual={grade.get(celula.pessoa.id)?.get(celula.data)} extras={extras.filter((e) => e.pessoaId === celula.pessoa.id && e.data === celula.data)} fechar={() => setCelula(null)} salvar={(i) => void gravar(i)} ocupado={salvarDias.isPending} /> : null}
      {modeloAberto ? <PainelModelo pessoas={pessoas} regras={regras} categoria={categoria} fechar={() => setModeloAberto(false)} /> : null}
      {pessoasAberto ? <PainelPessoas pessoas={pessoas} sugeridos={tecnicosDaAgenda} fechar={() => setPessoasAberto(false)} /> : null}
      {regrasAberto ? <PainelRegras regras={regras} fechar={() => setRegrasAberto(false)} /> : null}
      {permissoesAberto ? <PainelPermissoes fechar={() => setPermissoesAberto(false)} /> : null}
    </div>
  );
}

function GrupoLinhas({ secoes, grupo, todas, grade, extraPorCelula, dias, regras, hoje, editavel, aoClicar }: {
  secoes: Array<[string, Pessoa[]]>; grupo: Grupo; todas: Pessoa[]; grade: Grade; extraPorCelula: Map<string, number>; dias: string[]; regras: Regras; hoje: string; editavel: boolean; aoClicar: (p: Pessoa, data: string) => void;
}) {
  return (
    <>
      {secoes.map(([titulo, pessoas]) => (
        <Fragment key={titulo}>
          <tr className="esc-grupo"><th colSpan={dias.length + 1}>{titulo}</th></tr>
          {pessoas.length ? pessoas.map((p) => (
            <tr key={p.id}>
              <th className="esc-nome-col" scope="row">{p.nome}<small>{p.entrada}–{p.saida}</small></th>
              {dias.map((dia) => <Celula key={dia} dia={grade.get(p.id)?.get(dia)} pessoa={p} editavel={editavel} hoje={dia === hoje} marca={feriadoEm(dia) ? "feriado" : tipoDoDia(dia) !== "util" ? "fds" : undefined} extraMin={extraPorCelula.get(`${p.id}|${dia}`) ?? 0} aoClicar={() => aoClicar(p, dia)} />)}
            </tr>
          )) : <tr><td colSpan={dias.length + 1} className="muted esc-vazio-secao">Ninguém aqui ainda.</td></tr>}
        </Fragment>
      ))}
      <tr className="esc-total">
        <th className="esc-nome-col" scope="row">Escalados</th>
        {dias.map((dia) => {
          const planejado = todas.some((p) => grade.get(p.id)?.has(dia));
          const n = escalados(todas, grade, grupo, dia).length;
          const min = regras[grupo].minimo[tipoDoDia(dia)];
          return <td key={dia} className={clsx(planejado && n < min && "esc-falta")} title={planejado ? `Mínimo ${min}` : ""}>{planejado ? n : ""}</td>;
        })}
      </tr>
    </>
  );
}
