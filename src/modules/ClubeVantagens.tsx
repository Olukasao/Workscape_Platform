import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, CheckCircle2, Gift, RefreshCw, Target, Ticket, UserPlus, Users, Wallet } from "lucide-react";
import { EmptyState, PageHeader, Panel, Segmented, Skeleton } from "../components/ui/primitives";
import { Button } from "../components/ui/button";
import { errorMessage } from "../services/api";
import { useConfirmarIndicacao, usePainelClube, useSorteios, type PainelClube } from "./clube/api";
import AdminClube, { contarEntregasPendentes, type AbaAdminClube } from "./clube/AdminClube";
import "./marketing/marketing.css";
import "./clube/clube.css";

const num = (n: number) => new Intl.NumberFormat("pt-BR").format(n);
const FUSO = "America/Sao_Paulo";
const dataHora = (iso: string) => new Date(iso).toLocaleString("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const lucky = (n: number) => { const s = String(n).padStart(6, "0"); return `${s.slice(0, 3)}.${s.slice(3)}`; };

function Kpi({ icone: Icone, valor, titulo, apoio }: { icone: typeof Users; valor: string; titulo: string; apoio?: string }) {
  return <div className="mk-kpi"><span className="ic"><Icone size={17} /></span><b>{valor}</b><small>{titulo}</small>{apoio && <em>{apoio}</em>}</div>;
}

function Missoes({ missoes }: { missoes: PainelClube["missoes"] }) {
  const max = Math.max(1, ...missoes.map((m) => m.feitas));
  const ordem = [...missoes].sort((a, b) => b.feitas - a.feitas);
  return (
    <ul className="mk-barras">
      {ordem.map((m) => (
        <li key={m.key}>
          <span title={m.titulo}>{m.titulo}</span>
          <div><i style={{ width: `${(m.feitas / max) * 100}%` }} /></div>
          <b>{num(m.feitas)}{m.pendentes ? <small className="clb-ws-pend"> +{num(m.pendentes)} abertas</small> : null}</b>
        </li>
      ))}
    </ul>
  );
}

/** Um pedido de contratação com código de indicação: a equipe informa o contrato novo e confirma com um clique. */
function PedidoIndicado({ p }: { p: PainelClube["indicacoes"]["pendentes"][number] }) {
  const [contrato, setContrato] = useState("");
  const confirmar = useConfirmarIndicacao();
  const ok = /^\d{1,12}$/.test(contrato);
  return (
    <li className="clb-ws-pedido">
      <div className="clb-ws-pedido-info">
        <b>{p.nome}</b>
        <small>Pedido {p.protocolo} · {p.cidade} · {dataHora(p.criadoEm)} · código {p.codigo}</small>
      </div>
      {confirmar.isSuccess ? (
        <span className="clb-ws-ok"><CheckCircle2 size={15} /> Confirmada: {confirmar.data.numeros.map(lucky).join(", ")}</span>
      ) : (
        <form className="clb-ws-confirmar" onSubmit={(e) => { e.preventDefault(); if (ok) confirmar.mutate({ protocolo: p.protocolo, contrato }); }}>
          <input inputMode="numeric" placeholder="Contrato novo" aria-label={`Contrato novo de ${p.nome}`} value={contrato} onChange={(e) => setContrato(e.target.value.replace(/\D/g, "").slice(0, 12))} />
          <Button type="submit" size="sm" disabled={!ok || confirmar.isPending}>{confirmar.isPending ? "Confirmando…" : "Confirmar e dar 5 números"}</Button>
        </form>
      )}
      {confirmar.isError && <p className="clb-ws-erro" role="alert">{errorMessage(confirmar.error)}</p>}
    </li>
  );
}

type Aba = "resumo" | AbaAdminClube;

export default function ClubeVantagens() {
  const [aba, setAba] = useState<Aba>("resumo");
  const qc = useQueryClient();
  const sorteios = useSorteios();
  const pendentes = contarEntregasPendentes(sorteios.data?.campaigns);
  const abas = [["resumo", "Resumo"], ["sorteios", "Sorteios"], ["premios", "Prêmios"], ["ganhadores", pendentes ? `Ganhadores (${pendentes} a entregar)` : "Ganhadores"]] as const;
  return (
    <div className="mk-site clb-ws">
      <PageHeader
        icon={Gift}
        title="Clube de Vantagens"
        description="Teste: participantes, números da sorte, missões, indicações, sorteios, prêmios e ganhadores do Clube do site."
        actions={<Button variant="outline" size="sm" onClick={() => { void qc.invalidateQueries({ queryKey: ["clube-painel"] }); void qc.invalidateQueries({ queryKey: ["clube-sorteios"] }); }} disabled={sorteios.isFetching}><RefreshCw size={14} className={sorteios.isFetching ? "girando" : ""} /> Atualizar</Button>}
      />
      <Segmented<Aba> value={aba} options={abas} onChange={setAba} label="Seções do Clube" />
      {aba === "resumo" ? <Resumo /> : <AdminClube aba={aba} />}
    </div>
  );
}

function Resumo() {
  const q = usePainelClube();
  const d = q.data;
  return (
    <>

      {q.isLoading && <Skeleton lines={8} />}
      {q.isError && <EmptyState icon={Gift} title="Não foi possível carregar o Clube" tone="crit">{errorMessage(q.error)}</EmptyState>}

      {d && (
        <>
          <div className="mk-kpis">
            <Kpi icone={Users} valor={num(d.participantes)} titulo="Clientes participando" apoio="com pelo menos 1 número válido" />
            <Kpi icone={Ticket} valor={num(d.numeros.total)} titulo="Números da sorte" apoio={`${num(d.numeros.pagamentoEmDia)} por pagar em dia · ${num(d.numeros.missoes)} por missões`} />
            <Kpi icone={Target} valor={num(d.missoes.reduce((n, m) => n + m.feitas, 0))} titulo="Missões concluídas" />
            <Kpi icone={Wallet} valor={num(d.quitaram.length)} titulo="Quitaram a dívida pela missão" apoio="Conta em dia" />
          </div>

          <Panel title={`Indicações para confirmar (${d.indicacoes.pendentes.length})`} icon={UserPlus}>
            {d.indicacoes.pendentes.length ? (
              <>
                <p className="mudo clb-ws-dica">Pedidos feitos pelo link de um cliente. Depois da instalação, informe o número do contrato novo: o sistema confere no SGP (precisa ter a 1ª fatura) e dá 5 números a quem indicou.</p>
                <ul className="clb-ws-lista">{d.indicacoes.pendentes.map((p) => <PedidoIndicado key={p.protocolo} p={p} />)}</ul>
              </>
            ) : (
              <p className="mudo">Nenhum pedido com código de indicação esperando confirmação.</p>
            )}
            {d.indicacoes.confirmadas.length > 0 && (
              <details className="clb-ws-det">
                <summary>Já confirmadas ({d.indicacoes.confirmadas.length})</summary>
                <ul className="clb-ws-lista">
                  {d.indicacoes.confirmadas.map((c) => (
                    <li key={`${c.contrato}-${c.confirmadaEm}`}><BadgeCheck size={14} /> Contrato {c.contrato}{c.pedido ? ` · pedido ${c.pedido}` : ""} · código {c.codigo ?? "—"} · {c.numeros} números · {dataHora(c.confirmadaEm)}</li>
                  ))}
                </ul>
              </details>
            )}
          </Panel>

          <div className="mk-duas">
            <Panel title="Missões mais feitas" icon={Target}>
              <Missoes missoes={d.missoes} />
            </Panel>
            <Panel title="Quem quitou a dívida pela missão" icon={Wallet}>
              {d.quitaram.length ? (
                <ul className="clb-ws-lista">
                  {d.quitaram.map((x, i) => <li key={i}><b>{x.nome ?? "Cliente"}</b> <small>{x.cpf ?? ""}{x.contrato ? ` · contrato ${x.contrato}` : ""} · {dataHora(x.em)}</small></li>)}
                </ul>
              ) : (
                <p className="mudo">Ninguém concluiu a missão Conta em dia ainda.</p>
              )}
            </Panel>
          </div>

          <Panel title="Últimas missões (30 dias)" icon={CheckCircle2}>
            {d.ultimasMissoes.length ? (
              <ul className="clb-ws-lista">{d.ultimasMissoes.map((x, i) => <li key={i}><b>{x.nome ?? "Cliente"}</b> <small>{x.missao} · {dataHora(x.em)}</small></li>)}</ul>
            ) : (
              <p className="mudo">Nenhuma missão concluída nos últimos 30 dias.</p>
            )}
          </Panel>
          <p className="mudo">Atualizado em {dataHora(d.geradoEm)}. Os números vêm do PremiaClub (sem nome nem CPF); os nomes vêm do registro da Central do Assinante.</p>
        </>
      )}
    </>
  );
}
