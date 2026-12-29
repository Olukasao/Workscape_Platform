import { useMemo, useState } from "react";
import { Activity, Clipboard, Download, RefreshCw, Search, ShieldAlert } from "lucide-react";
import { clsx } from "clsx";
import { Button } from "../../components/ui/button";
import { Badge, EmptyState, Segmented, Skeleton, type Tone } from "../../components/ui/primitives";
import { errorMessage } from "../../services/api";
import { copiarTexto } from "../../services/copiar";
import { useContratosSemOnu } from "../../services/contratosSemOnu";
import { CERTEZA, filtrarPendentes, planilhaPendentes, type FiltroPendentes, type Pendente } from "./semOnu";

const TOM: Record<Pendente["certeza"], Tone> = { alta: "ok", conferir: "warn", nenhuma: "neutral" };
const milhar = (n = 0) => n.toLocaleString("pt-BR");
const hora = (iso?: string | null) => (iso ? new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "");

function baixar(lista: Pendente[]) {
  const url = URL.createObjectURL(new Blob([planilhaPendentes(lista)], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `contratos-sem-onu-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Contratos que a OLT Cloud não liga a nenhuma ONU, com a ONU que deve ser a deles. A correção é feita na OLT Cloud. */
export default function ContratosSemOnu() {
  const q = useContratosSemOnu();
  const [escolhido, setEscolhido] = useState<FiltroPendentes | null>(null);
  const [olt, setOlt] = useState("");
  const [busca, setBusca] = useState("");
  const [limite, setLimite] = useState(50);
  const [copiada, setCopiada] = useState("");
  const pendentes = useMemo(() => q.data?.pendentes ?? [], [q.data]);
  // Começa pelos chamados abertos: são os que mais ganham com a correção.
  const filtro: FiltroPendentes = escolhido ?? (pendentes.some((p) => p.chamado) ? "chamados" : "todos");
  const lista = useMemo(() => filtrarPendentes(pendentes, filtro, olt, busca), [pendentes, filtro, olt, busca]);
  if (q.isPending) return <div className="rede-lista"><Skeleton className="h-28" /><Skeleton className="h-28" /></div>;
  if (q.isError) return <EmptyState icon={ShieldAlert} tone="warn" title="Não foi possível carregar a lista" action={<Button onClick={() => void q.refetch()}>Tentar de novo</Button>}>{errorMessage(q.error)}</EmptyState>;
  const d = q.data;
  if (!d.configurada) return <EmptyState icon={ShieldAlert} tone="warn" title="OLT Cloud ainda não configurada">O servidor do Chat precisa das credenciais da OLT Cloud.</EmptyState>;
  const semContrato = (d.porOlt ?? []).reduce((s, o) => s + o.semContrato, 0), conta = (f: FiltroPendentes) => milhar(filtrarPendentes(pendentes, f, "", "").length);
  const copiar = async (p: Pendente) => { if (p.onu && await copiarTexto(p.onu.serie)) { setCopiada(p.contrato); setTimeout(() => setCopiada(""), 2000); } };
  return (
    <section className="rede-analise" aria-label="Contratos sem ONU">
      <p className="muted rede-nota">
        {milhar(semContrato)} ONUs estão sem contrato na OLT Cloud. Aqui está a ONU que deve ser de cada cliente, achada pelo nome e pelo endereço no apelido.
        Confira e preencha o contrato na OLT Cloud; o cliente sai da lista na próxima leitura.
      </p>
      <div className="semonu-olts" aria-label="ONUs sem contrato por OLT">
        {(d.porOlt ?? []).filter((o) => o.semContrato).map((o) => (
          <button key={o.olt} type="button" aria-pressed={olt === o.olt} onClick={() => { setOlt(olt === o.olt ? "" : o.olt); setLimite(50); }}>
            <span>{o.olt}</span><strong>{milhar(o.semContrato)}</strong><small>de {milhar(o.total)} ONUs</small>
          </button>
        ))}
      </div>
      {d.semApelido ? <p className="semonu-aviso" role="status">O servidor está lendo os apelidos das ONUs. As sugestões aparecem em cerca de um minuto.</p> : null}
      {d.base?.lendo ? <p className="semonu-aviso" role="status">Lendo a base de clientes no SGP{d.base.lendo.total ? ` (${Math.round((d.base.lendo.lidas / d.base.lendo.total) * 100)}%)` : ""}. Leva uns 4 minutos; os chamados abertos já aparecem.</p> : null}
      {d.base?.erro && !d.base.lendo ? <p className="semonu-aviso" role="status">A última leitura da base no SGP falhou: {d.base.erro}</p> : null}
      {d.semChamados ? <p className="semonu-aviso" role="status">Não foi possível ler os chamados abertos na Agenda. A lista mostra só a base de clientes.</p> : null}
      <Segmented label="Quais contratos" value={filtro} onChange={(v) => { setEscolhido(v); setLimite(50); }}
        options={[["chamados", `Com chamado aberto (${conta("chamados")})`], ["alta", `Muito provável (${conta("alta")})`], ["conferir", `Conferir (${conta("conferir")})`], ["nenhuma", `Não encontrada (${conta("nenhuma")})`], ["todos", `Todos (${conta("todos")})`]] as const} />
      <div className="rede-analise-topo">
        <label className="semonu-busca"><Search size={14} aria-hidden="true" /><input type="search" placeholder="Contrato, nome, série ou rua" aria-label="Buscar contrato sem ONU" value={busca} onChange={(e) => { setBusca(e.target.value); setLimite(50); }} /></label>
        <span className="muted">{milhar(lista.length)} contrato{lista.length === 1 ? "" : "s"}{olt ? ` · ${olt}` : ""}</span>
        <Button variant="outline" size="sm" disabled={!lista.length} onClick={() => baixar(lista)}><Download size={15} /> Baixar planilha</Button>
        <Button variant="outline" size="sm" disabled={q.isFetching} onClick={() => void q.refetch()}><RefreshCw size={15} className={clsx(q.isFetching && "girando")} /> Atualizar</Button>
      </div>
      {!lista.length ? (
        <EmptyState icon={Activity} tone="ok" title="Nenhum contrato aqui">Nenhum contrato sem ONU com esses filtros.</EmptyState>
      ) : (
        <div className="panel semonu-tabela">
          <table className="rede-tabela">
            <thead><tr><th>Contrato</th><th>Cliente</th><th>ONU provável</th><th>Onde está</th><th>Certeza</th></tr></thead>
            <tbody>
              {lista.slice(0, limite).map((p) => (
                <tr key={p.contrato}>
                  <td>{p.contrato}{p.chamado && filtro !== "chamados" ? <><br /><Badge tone="info">Chamado</Badge></> : null}</td>
                  <td>{p.nome || "—"}</td>
                  <td>{p.onu ? <><button type="button" className="semonu-serie" title="Copiar série" onClick={() => void copiar(p)}>{p.onu.serie} <Clipboard size={13} aria-hidden="true" /></button>{copiada === p.contrato ? <span role="status"> Copiada</span> : null}<small className="semonu-apelido">{p.onu.apelido}</small></> : "—"}</td>
                  <td>{p.onu ? <>{p.onu.olt} · {p.onu.slot}/{p.onu.pon}<br /><span className="muted">{p.onu.status}</span></> : "—"}</td>
                  <td>
                    <Badge tone={TOM[p.certeza]}>{CERTEZA[p.certeza]}</Badge>
                    <small className="semonu-apelido">{p.onu ? `Bate: ${p.provas.join(", ")}` : "Nenhum apelido tem o nome completo"}{p.repetida ? ". Outro contrato aponta para a mesma ONU" : p.outras ? `. Há mais ${p.outras} ONU${p.outras === 1 ? "" : "s"} com esse nome` : ""}</small>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {lista.length > limite ? <Button variant="ghost" size="sm" onClick={() => setLimite((n) => n + 100)}>Mostrar mais ({milhar(lista.length - limite)})</Button> : null}
        </div>
      )}
      <p className="muted rede-nota">
        Muito provável: o endereço também bate, ou só uma ONU tem esse nome. No teste com contratos já ligados, acertou 98 de cada 100. Conferir: pode ser homônimo, outro ponto do mesmo cliente ou endereço diferente.
        {d.base?.lidaEm ? ` Base de clientes lida em ${hora(d.base.lidaEm)}, uma vez por dia.` : ""}{d.atualizadoEm ? ` ONUs lidas em ${hora(d.atualizadoEm)}.` : ""}
      </p>
    </section>
  );
}
