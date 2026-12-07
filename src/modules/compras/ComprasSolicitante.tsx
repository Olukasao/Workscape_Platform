import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, ClipboardList, HelpCircle, Package, PackageSearch, Plus, Search, ShoppingCart, ThumbsDown, ThumbsUp } from "lucide-react";
import { PageHeader } from "../../components/ui/primitives";
import { api } from "../../services/api";
import { atrasado, data, DECISAO, msgErro, qtd, type Pedido, type Permissoes, type RascunhoIa } from "./comum";
import { CaixaIa, LinhaDoTempo, Selo, ehUrgente } from "./partes";
import DetalhePedido from "./Detalhe";
import NovaSolicitacao from "./NovaSolicitacao";
import "./compras.css";

const ANDAMENTO = ["aguardando_almoxarifado", "em_analise", "em_cotacao", "aguardando_aprovacao", "aprovada_para_compra", "compra_realizada", "recebida_parcialmente"];
type Filtro = "todas" | "andamento" | "aprovadas" | "atencao" | "concluidas" | "rascunhos";
const FILTROS: { id: Filtro; rotulo: string; cor: string; ok: (p: Pedido) => boolean }[] = [
  { id: "todas", rotulo: "Todas", cor: "var(--primary)", ok: () => true },
  { id: "andamento", rotulo: "Em andamento", cor: "var(--info)", ok: (p) => ANDAMENTO.includes(p.status) },
  { id: "aprovadas", rotulo: "Aprovadas", cor: "var(--ok)", ok: (p) => p.last_decision === "aprovado" },
  { id: "atencao", rotulo: "Reprovadas ou com ajustes", cor: "var(--danger)", ok: (p) => p.last_decision === "rejeitado" || p.last_decision === "ajustes" || ["rejeitada", "aguardando_informacoes"].includes(p.status) },
  { id: "concluidas", rotulo: "Concluídas", cor: "var(--ok)", ok: (p) => p.status === "concluida" },
  { id: "rascunhos", rotulo: "Rascunhos", cor: "var(--ink-3)", ok: (p) => p.status === "rascunho" },
];

export default function ComprasSolicitante() {
  const navigate = useNavigate();
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [busca, setBusca] = useState("");
  const [aberta, setAberta] = useState<number | null>(null);
  const [novo, setNovo] = useState<{ ia: RascunhoIa | null } | null>(null);
  const [msg, setMsg] = useState("");

  const perm = useQuery({ queryKey: ["compras", "perm"], queryFn: async () => (await api.get<Permissoes>("/purchase-permissions/me")).data, staleTime: 60000 });
  const lista = useQuery({
    queryKey: ["compras", "minhas"],
    queryFn: async () => (await api.get<{ requests: Pedido[]; total: number }>("/purchase-requests/my", { params: { limit: 80 } })).data,
    refetchInterval: 30000,
  });
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(""), 4000); return () => clearTimeout(t); }, [msg]);

  const pedidos = lista.data?.requests || [];
  const contagem = useMemo(() => Object.fromEntries(FILTROS.map((f) => [f.id, pedidos.filter(f.ok).length])) as Record<Filtro, number>, [pedidos]);
  const visiveis = useMemo(() => {
    const f = FILTROS.find((x) => x.id === filtro) || FILTROS[0];
    const b = busca.trim().toLowerCase();
    return pedidos.filter(f.ok).filter((p) => !b || [p.code, p.summary, p.item_name].some((t) => String(t || "").toLowerCase().includes(b)));
  }, [pedidos, filtro, busca]);
  const novidades = pedidos.filter((p) => p.last_decision && !["concluida", "cancelada"].includes(p.status) && p.last_decision_at && Date.now() - new Date(p.last_decision_at).getTime() < 7 * 86400000);
  const podeCriar = perm.data?.permissions?.["purchase_request.create"] !== false;

  return (
    <div className="cp-page">
      <PageHeader
        icon={ShoppingCart}
        title="Compras"
        description="Peça materiais e acompanhe cada etapa, da aprovação à entrega."
        actions={
          <div className="cp-btn-row">
            {perm.data?.can_panel_access ? <button type="button" className="btn btn--outline" onClick={() => navigate("/solicitacoes-compras")}><PackageSearch size={16} /> Painel do almoxarifado</button> : null}
            {podeCriar ? <button type="button" className="btn btn--primary" onClick={() => setNovo({ ia: null })}><Plus size={16} /> Nova solicitação</button> : null}
          </div>
        }
      />

      {lista.isError ? <div className="cp-erro"><AlertCircle size={16} />{msgErro(lista.error, "Não foi possível carregar suas solicitações.")}</div> : null}

      {podeCriar ? <CaixaIa onResultado={(ia) => setNovo({ ia })} onManual={() => setNovo({ ia: null })} /> : null}

      {novidades.length ? (
        <section className="cp-sec">
          <h3>Respostas recentes</h3>
          <div className="cp-lista">
            {novidades.slice(0, 3).map((p) => {
              const v = DECISAO[p.last_decision!];
              const Icone = p.last_decision === "aprovado" ? ThumbsUp : p.last_decision === "rejeitado" ? ThumbsDown : HelpCircle;
              return (
                <button key={p.id} type="button" className={`cp-veredito ${v.tom}`} style={{ textAlign: "left", cursor: "pointer", font: "inherit", color: "var(--ink)" }} onClick={() => setAberta(p.id)}>
                  <span className="cp-veredito-icone"><Icone size={22} /></span>
                  <span>
                    <strong>{p.code || "Solicitação"} — {v.rotulo}</strong>
                    <small>{p.last_decision_by ? `por ${p.last_decision_by}` : ""}{p.last_decision_note ? ` · “${p.last_decision_note.slice(0, 90)}”` : ""}</small>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      <div className="cp-stats">
        {FILTROS.map((f) => (
          <button key={f.id} type="button" className={`cp-stat${filtro === f.id ? " on" : ""}`} style={{ ["--cor" as string]: f.cor }} onClick={() => setFiltro(f.id)}>
            <strong>{contagem[f.id] ?? 0}</strong><span>{f.rotulo}</span>
          </button>
        ))}
      </div>

      <div className="cp-filtros">
        <label style={{ position: "relative", flex: 1, display: "flex", minWidth: 220 }}>
          <Search size={15} style={{ position: "absolute", left: 10, top: 11, color: "var(--ink-3)" }} />
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por código ou item" style={{ paddingLeft: 32, width: "100%" }} />
        </label>
      </div>

      <div className="cp-lista">
        {lista.isPending ? <div className="cp-vazio">Carregando…</div> : null}
        {!lista.isPending && !visiveis.length ? (
          <div className="cp-vazio">
            <Package size={34} />
            <strong>{pedidos.length ? "Nenhuma solicitação neste filtro." : "Você ainda não fez nenhuma solicitação."}</strong>
            {!pedidos.length && podeCriar ? <span>Descreva o que precisa na caixa acima ou crie uma solicitação.</span> : null}
          </div>
        ) : null}
        {visiveis.map((p) => (
          <button key={p.id} type="button" className="cp-card" onClick={() => setAberta(p.id)}>
            <span className="cp-card-titulo">
              <strong>{p.summary || p.item_name || "Solicitação sem descrição"}</strong>
              <small>{p.code || "Rascunho"} · {p.items_count} item(ns){p.requested_quantity != null && p.items_count === 1 ? ` · ${qtd(p.requested_quantity)} ${p.unit || ""}` : ""} · precisa até {data(p.needed_at)}{atrasado(p) ? " (atrasada)" : ""}</small>
            </span>
            <span className="cp-card-meio">
              <span style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <Selo status={p.status} urgente={ehUrgente(p)} />
                {p.last_decision ? <span className={`cp-selo ${DECISAO[p.last_decision].tom}`}>{p.last_decision === "aprovado" ? <CheckCircle2 size={13} /> : null}{DECISAO[p.last_decision].rotulo}</span> : null}
              </span>
              <LinhaDoTempo status={p.status} />
            </span>
            <ClipboardList size={18} color="var(--ink-4)" />
          </button>
        ))}
      </div>

      {aberta ? <DetalhePedido id={aberta} modo="solicitante" onFechar={() => setAberta(null)} onMsg={setMsg} /> : null}
      {novo ? <NovaSolicitacao rascunhoIa={novo.ia} onFechar={() => setNovo(null)} onCriada={(m, id) => { setNovo(null); setMsg(m); if (id) setAberta(id); }} /> : null}
      {msg ? <div className="cp-msg" role="status">{msg}</div> : null}
    </div>
  );
}
