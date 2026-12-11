import { Fragment, useMemo, useState } from "react";
import { AlertTriangle, CalendarClock, ChevronDown, ChevronRight, Copy, Download, FileWarning, RefreshCw, Search, Wallet } from "lucide-react";
import { EmptyState, PageHeader, Panel, Segmented, Skeleton } from "../components/ui/primitives";
import { Button } from "../components/ui/button";
import { errorMessage } from "../services/api";
import { useAtualizarInadimplencia, useInadimplencia, type ClienteAberto } from "./cobranca/api";
import "./marketing/marketing.css";
import "./cobranca/cobranca.css";

const FUSO = "America/Sao_Paulo";
const num = (n: number) => new Intl.NumberFormat("pt-BR").format(n);
const reais = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dia = (iso: string) => { const [a, m, d] = iso.split("-"); return `${d}/${m}/${a.slice(2)}`; };
const dataHora = (iso: string) => new Date(iso).toLocaleString("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

type Grupo = "atraso" | "ambos" | "aVencer";
const GRUPOS = [["atraso", "Em atraso"], ["ambos", "Em atraso e com fatura a vencer"], ["aVencer", "Só fatura em aberto (a vencer)"]] as const;
type Faixa = "todas" | "1-15" | "16-30" | "31-60" | "61-90" | "91+";
const FAIXAS: Array<[Faixa, string, number, number]> = [["todas", "Todos", 1, 1e9], ["1-15", "1 a 15 dias", 1, 15], ["16-30", "16 a 30", 16, 30], ["31-60", "31 a 60", 31, 60], ["61-90", "61 a 90", 61, 90], ["91+", "Mais de 90", 91, 1e9]];
const POR_VEZ = 100;

const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

async function copiar(texto: string) {
  try { await navigator.clipboard.writeText(texto); return true; } catch {
    const t = document.createElement("textarea"); t.value = texto; document.body.appendChild(t); t.select();
    const ok = document.execCommand("copy"); t.remove(); return ok;
  }
}

function baixarCsv(lista: ClienteAberto[], grupo: Grupo) {
  const linhas = [["Contrato", "Cliente", "CPF/CNPJ", "Dias de atraso", "Faturas vencidas", "Valor vencido", "Faturas a vencer", "Valor a vencer", "Próximo vencimento", "Link de pagamento"]];
  for (const c of lista) {
    const link = (c.faturas.find((f) => f.vencida && f.link) ?? c.faturas.find((f) => f.link))?.link ?? "";
    linhas.push([c.contrato, c.nome, c.documento, String(c.diasAtraso), String(c.qtdVencidas), c.totalVencido.toFixed(2).replace(".", ","), String(c.qtdAVencer), c.totalAVencer.toFixed(2).replace(".", ","), c.proximoVencimento ? dia(c.proximoVencimento) : "", link]);
  }
  // ";" e BOM: o Excel em português abre direto com acentos e colunas certas
  const csv = "﻿" + linhas.map((l) => l.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = `clientes-${grupo === "aVencer" ? "fatura-em-aberto" : "em-atraso"}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function LinhaCliente({ c, grupo }: { c: ClienteAberto; grupo: Grupo }) {
  const [aberto, setAberto] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const alvo = c.faturas.find((f) => f.vencida && f.link) ?? c.faturas.find((f) => f.link);
  const nivel = c.diasAtraso > 60 ? "crit" : c.diasAtraso > 15 ? "warn" : c.emAtraso ? "leve" : "ok";
  return (
    <Fragment>
      <tr className={aberto ? "aberta" : undefined}>
        <td>
          <button type="button" className="cob-expandir" aria-expanded={aberto} aria-label={`Faturas de ${c.nome}`} onClick={() => setAberto((v) => !v)}>
            {aberto ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
          </button>
        </td>
        <td className="cob-nome"><b>{c.nome}</b><small>Contrato {c.contrato}{c.documento ? ` · ${c.documento}` : ""}</small></td>
        {grupo !== "aVencer" && <td><span className={`cob-dias cob-dias--${nivel}`}>{c.diasAtraso} {c.diasAtraso === 1 ? "dia" : "dias"}</span></td>}
        {grupo !== "aVencer" && <td className="num">{c.qtdVencidas} · <b>{reais(c.totalVencido)}</b></td>}
        <td className="num">{c.qtdAVencer ? <>{c.qtdAVencer} · {reais(c.totalAVencer)}</> : <span className="mudo">—</span>}</td>
        <td className="num">{c.proximoVencimento ? dia(c.proximoVencimento) : <span className="mudo">—</span>}</td>
        <td className="cob-acoes">
          {alvo?.link ? (
            <Button variant="ghost" size="sm" title="Copiar o link de pagamento para mandar ao cliente" onClick={async () => { if (await copiar(alvo.link!)) { setCopiado(true); setTimeout(() => setCopiado(false), 1800); } }}>
              <Copy size={13} /> {copiado ? "Copiado!" : "Link de pagamento"}
            </Button>
          ) : null}
        </td>
      </tr>
      {aberto && (
        <tr className="cob-faturas">
          <td />
          <td colSpan={grupo === "aVencer" ? 4 : 6}>
            <ul>
              {c.faturas.map((f) => (
                <li key={String(f.id)} className={f.vencida ? "vencida" : undefined}>
                  <span>Vence {dia(f.vencimento)}</span>
                  <b>{reais(f.vencida ? f.valorCorrigido : f.valor)}</b>
                  <small>{f.vencida ? `${f.diasAtraso} dias de atraso${f.valorCorrigido !== f.valor ? ` · original ${reais(f.valor)}` : ""}` : "a vencer"}</small>
                  {f.link && <a href={f.link} target="_blank" rel="noreferrer">Abrir boleto/PIX</a>}
                </li>
              ))}
            </ul>
          </td>
        </tr>
      )}
    </Fragment>
  );
}

export default function ClientesAtraso() {
  const q = useInadimplencia();
  const atualizar = useAtualizarInadimplencia();
  const [grupo, setGrupo] = useState<Grupo>("atraso");
  const [faixa, setFaixa] = useState<Faixa>("todas");
  const [busca, setBusca] = useState("");
  const [mostrar, setMostrar] = useState(POR_VEZ);

  const r = q.data;
  const d = r?.dados;

  const lista = useMemo(() => {
    if (!d) return [];
    const [, , min, max] = FAIXAS.find((f) => f[0] === faixa)!;
    const termo = semAcento(busca.trim());
    const digitos = busca.replace(/\D/g, "");
    return d.clientes.filter((c) => {
      if (grupo === "atraso" && !c.emAtraso) return false;
      if (grupo === "ambos" && !(c.emAtraso && c.comFaturaAVencer)) return false;
      if (grupo === "aVencer" && (c.emAtraso || !c.comFaturaAVencer)) return false;
      if (grupo !== "aVencer" && faixa !== "todas" && (c.diasAtraso < min || c.diasAtraso > max)) return false;
      if (termo && !semAcento(c.nome).includes(termo) && !(digitos && c.contrato.includes(digitos))) return false;
      return true;
    });
  }, [d, grupo, faixa, busca]);

  const somaLista = lista.reduce((s, c) => s + (grupo === "aVencer" ? c.totalAVencer : c.totalVencido), 0);
  const progresso = r?.atualizando?.total ? Math.min(100, Math.round((r.atualizando.lidas / r.atualizando.total) * 100)) : 0;

  return (
    <div className="mk-site cob">
      <PageHeader
        icon={FileWarning}
        title="Clientes em atraso"
        description="Faturas em aberto no SGP: quem está em atraso e quem tem fatura a vencer."
        actions={
          <Button variant="outline" size="sm" onClick={() => atualizar.mutate()} disabled={!!r?.atualizando || atualizar.isPending}>
            <RefreshCw size={14} className={r?.atualizando ? "girando" : ""} /> {r?.atualizando ? "Atualizando…" : "Atualizar agora"}
          </Button>
        }
      />

      {q.isLoading && <Skeleton lines={8} />}
      {q.isError && <EmptyState icon={FileWarning} title="Não foi possível carregar" tone="crit">{errorMessage(q.error)}</EmptyState>}
      {atualizar.isError && <p className="cob-erro" role="alert">{errorMessage(atualizar.error)}</p>}
      {r?.erro && <p className="cob-erro" role="alert"><AlertTriangle size={14} /> A última leitura do SGP falhou: {r.erro}{d ? " Mostrando a lista anterior." : ""}</p>}

      {r?.atualizando && (
        <div className="cob-progresso" role="status">
          <div><b>Lendo as faturas no SGP…</b> <span>{r.atualizando.total ? `${num(r.atualizando.lidas)} de ${num(r.atualizando.total)}` : "começando"}</span></div>
          <div className="cob-barra"><i style={{ width: `${progresso}%` }} /></div>
          <small>{d ? "Enquanto isso, a lista abaixo é a da leitura anterior." : "A primeira leitura leva alguns minutos. Pode sair desta tela: ela continua sozinha."}</small>
        </div>
      )}

      {d && (
        <>
          <div className="mk-kpis">
            <button type="button" className={`mk-kpi cob-kpi${grupo === "atraso" ? " ativo" : ""}`} onClick={() => { setGrupo("atraso"); setMostrar(POR_VEZ); }}>
              <span className="ic cob-ic-crit"><AlertTriangle size={17} /></span><b>{num(d.totais.emAtraso)}</b><small>Clientes em atraso</small><em>{reais(d.totais.valorVencido)} vencidos</em>
            </button>
            <button type="button" className={`mk-kpi cob-kpi${grupo === "ambos" ? " ativo" : ""}`} onClick={() => { setGrupo("ambos"); setMostrar(POR_VEZ); }}>
              <span className="ic cob-ic-warn"><Wallet size={17} /></span><b>{num(d.totais.emAtrasoEAVencer)}</b><small>Em atraso e com fatura a vencer</small><em>acumulando faturas</em>
            </button>
            <button type="button" className={`mk-kpi cob-kpi${grupo === "aVencer" ? " ativo" : ""}`} onClick={() => { setGrupo("aVencer"); setMostrar(POR_VEZ); }}>
              <span className="ic"><CalendarClock size={17} /></span><b>{num(d.totais.soAVencer)}</b><small>Só com fatura em aberto</small><em>em dia, vencendo até {dia(d.periodo.ate)}</em>
            </button>
          </div>

          <Panel
            title={`${GRUPOS.find((g) => g[0] === grupo)![1]} (${num(lista.length)})`}
            icon={grupo === "aVencer" ? CalendarClock : AlertTriangle}
            actions={<Button variant="ghost" size="sm" onClick={() => baixarCsv(lista, grupo)} disabled={!lista.length}><Download size={13} /> Baixar planilha</Button>}
          >
            <div className="cob-filtros">
              <Segmented label="Grupo" value={grupo} options={GRUPOS} onChange={(g) => { setGrupo(g); setMostrar(POR_VEZ); }} />
              {grupo !== "aVencer" && <Segmented label="Dias de atraso" value={faixa} options={FAIXAS.map(([id, t]) => [id, t] as const)} onChange={(f) => { setFaixa(f); setMostrar(POR_VEZ); }} />}
              <label className="cob-busca">
                <Search size={14} />
                <input placeholder="Buscar nome ou contrato" value={busca} onChange={(e) => { setBusca(e.target.value); setMostrar(POR_VEZ); }} />
              </label>
              <span className="cob-soma">{grupo === "aVencer" ? "A vencer" : "Vencido"}: <b>{reais(somaLista)}</b></span>
            </div>

            {lista.length ? (
              <div className="cob-tabela-wrap">
                <table className="cob-tabela">
                  <thead>
                    <tr>
                      <th aria-label="Abrir" />
                      <th>Cliente</th>
                      {grupo !== "aVencer" && <th>Atraso</th>}
                      {grupo !== "aVencer" && <th className="num">Vencidas</th>}
                      <th className="num">A vencer</th>
                      <th className="num">Próx. venc.</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>{lista.slice(0, mostrar).map((c) => <LinhaCliente key={c.contrato} c={c} grupo={grupo} />)}</tbody>
                </table>
                {lista.length > mostrar && (
                  <div className="cob-mais"><Button variant="outline" size="sm" onClick={() => setMostrar((m) => m + POR_VEZ * 2)}>Mostrar mais ({num(lista.length - mostrar)} restantes)</Button></div>
                )}
              </div>
            ) : (
              <p className="mudo">Nenhum cliente com esses filtros.</p>
            )}
          </Panel>
          <p className="mudo">
            Leitura de {dataHora(d.geradoEm)} ({num(d.faturasLidas)} faturas com vencimento de {dia(d.periodo.de)} a {dia(d.periodo.ate)}). Atualiza sozinha a cada hora.
            Atraso é contado desde a fatura vencida mais antiga; o valor vencido já inclui juros e multa calculados pelo SGP.
          </p>
        </>
      )}
    </div>
  );
}
