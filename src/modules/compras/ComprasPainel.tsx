import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { AlertCircle, PackageSearch, Search, ShoppingCart } from "lucide-react";
import { EmptyState, PageHeader } from "../../components/ui/primitives";
import { api } from "../../services/api";
import { atrasado, data, DECISAO, dinheiro, msgErro, type Pedido, type Permissoes } from "./comum";
import { Selo, ehUrgente } from "./partes";
import DetalhePedido from "./Detalhe";
import "./compras.css";

type Aba = "decidir" | "comprar" | "entrega" | "ajustes" | "encerradas" | "todas";
const ABAS: { id: Aba; rotulo: string; status: string[] | null; ajuda: string }[] = [
  { id: "decidir", rotulo: "Para decidir", status: ["aguardando_almoxarifado", "em_analise", "em_cotacao", "aguardando_aprovacao"], ajuda: "Pedidos novos ou em análise que esperam uma resposta." },
  { id: "comprar", rotulo: "Para comprar", status: ["aprovada_para_compra"], ajuda: "Aprovados, esperando a compra." },
  { id: "entrega", rotulo: "Em entrega", status: ["compra_realizada", "recebida_parcialmente"], ajuda: "Comprados, esperando chegar." },
  { id: "ajustes", rotulo: "Aguardando ajustes", status: ["aguardando_informacoes"], ajuda: "Devolvidos ao solicitante." },
  { id: "encerradas", rotulo: "Encerradas", status: ["concluida", "rejeitada", "cancelada"], ajuda: "Concluídas, reprovadas ou canceladas." },
  { id: "todas", rotulo: "Todas", status: null, ajuda: "Tudo, menos rascunhos." },
];

export default function ComprasPainel() {
  const navigate = useNavigate();
  const [aba, setAba] = useState<Aba>("decidir");
  const [busca, setBusca] = useState("");
  const [setor, setSetor] = useState("");
  const [aberta, setAberta] = useState<number | null>(null);
  const [msg, setMsg] = useState("");

  const perm = useQuery({ queryKey: ["compras", "perm"], queryFn: async () => (await api.get<Permissoes>("/purchase-permissions/me")).data, staleTime: 60000 });
  const lista = useQuery({
    queryKey: ["compras", "painel"],
    queryFn: async () => (await api.get<{ requests: Pedido[] }>("/purchase-requests", { params: { limit: 200 } })).data.requests,
    refetchInterval: 20000,
    enabled: perm.data ? !!perm.data.can_panel_access : true,
  });
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(""), 4000); return () => clearTimeout(t); }, [msg]);

  const pedidos = useMemo(() => (lista.data || []).filter((p) => p.status !== "rascunho"), [lista.data]);
  const setores = useMemo(() => [...new Set(pedidos.map((p) => p.department?.name || p.requester?.department_name).filter(Boolean) as string[])].sort(), [pedidos]);
  const contagem = useMemo(() => Object.fromEntries(ABAS.map((a) => [a.id, pedidos.filter((p) => !a.status || a.status.includes(p.status)).length])) as Record<Aba, number>, [pedidos]);
  const atual = ABAS.find((a) => a.id === aba) || ABAS[0];
  const visiveis = useMemo(() => {
    const b = busca.trim().toLowerCase();
    return pedidos
      .filter((p) => !atual.status || atual.status.includes(p.status))
      .filter((p) => !setor || (p.department?.name || p.requester?.department_name) === setor)
      .filter((p) => !b || [p.code, p.summary, p.item_name, p.requester?.nome].some((t) => String(t || "").toLowerCase().includes(b)))
      .sort((a, b2) => Number(ehUrgente(b2)) - Number(ehUrgente(a)) || +new Date(a.submitted_at || a.created_at) - +new Date(b2.submitted_at || b2.created_at));
  }, [pedidos, atual, busca, setor]);
  const atrasadas = pedidos.filter(atrasado).length;
  const urgentes = pedidos.filter((p) => ehUrgente(p) && !["concluida", "rejeitada", "cancelada"].includes(p.status)).length;
  const verValores = !!perm.data?.permissions?.["purchase_financial.view"];

  if (perm.data && !perm.data.can_panel_access) {
    return (
      <div className="cp-page">
        <EmptyState icon={PackageSearch} title="Sem acesso ao painel" action={<button type="button" className="btn btn--outline" onClick={() => navigate("/solicitacoes")}>Ir para minhas solicitações</button>}>
          Seu perfil não inclui o painel do almoxarifado. Peça acesso ao administrador.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="cp-page">
      <PageHeader
        icon={PackageSearch}
        title="Painel de compras"
        description="Decida, cote, compre e receba. Quem pediu é avisado a cada passo."
        actions={<button type="button" className="btn btn--outline" onClick={() => navigate("/solicitacoes")}><ShoppingCart size={16} /> Minhas solicitações</button>}
      />

      {lista.isError ? <div className="cp-erro"><AlertCircle size={16} />{msgErro(lista.error, "Não foi possível carregar os pedidos.")}</div> : null}

      <div className="cp-stats">
        <button type="button" className={`cp-stat${aba === "decidir" ? " on" : ""}`} style={{ ["--cor" as string]: "var(--warn)" }} onClick={() => setAba("decidir")}><strong>{contagem.decidir}</strong><span>Esperando decisão</span></button>
        <button type="button" className={`cp-stat${aba === "comprar" ? " on" : ""}`} style={{ ["--cor" as string]: "var(--ok)" }} onClick={() => setAba("comprar")}><strong>{contagem.comprar}</strong><span>Aprovados p/ comprar</span></button>
        <button type="button" className={`cp-stat${aba === "entrega" ? " on" : ""}`} style={{ ["--cor" as string]: "var(--info)" }} onClick={() => setAba("entrega")}><strong>{contagem.entrega}</strong><span>Em entrega</span></button>
        <div className="cp-stat" style={{ ["--cor" as string]: "var(--danger)", cursor: "default" }}><strong>{urgentes}</strong><span>Urgentes abertos</span></div>
        <div className="cp-stat" style={{ ["--cor" as string]: "var(--danger)", cursor: "default" }}><strong>{atrasadas}</strong><span>Atrasados</span></div>
      </div>

      <div className="cp-abas" role="tablist">
        {ABAS.map((a) => (
          <button key={a.id} type="button" role="tab" aria-selected={aba === a.id} className={`cp-aba${aba === a.id ? " on" : ""}`} onClick={() => setAba(a.id)}>
            {a.rotulo} <b>{contagem[a.id]}</b>
          </button>
        ))}
      </div>
      <small style={{ color: "var(--ink-3)", marginTop: -8 }}>{atual.ajuda}</small>

      <div className="cp-filtros">
        <label style={{ position: "relative", flex: 1, display: "flex", minWidth: 220 }}>
          <Search size={15} style={{ position: "absolute", left: 10, top: 11, color: "var(--ink-3)" }} />
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por código, item ou solicitante" style={{ paddingLeft: 32, width: "100%" }} />
        </label>
        <select value={setor} onChange={(e) => setSetor(e.target.value)} aria-label="Filtrar por setor">
          <option value="">Todos os setores</option>
          {setores.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="cp-rolagem" style={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: "var(--r-lg)" }}>
        <table className="cp-tabela">
          <thead><tr><th>Pedido</th><th>Solicitante</th><th>Setor</th><th>Precisa até</th><th>Situação</th><th>Decisão</th><th>Responsável</th>{verValores ? <th className="cp-num">Estimado</th> : null}</tr></thead>
          <tbody>
            {lista.isPending ? <tr><td colSpan={8}>Carregando…</td></tr> : null}
            {!lista.isPending && !visiveis.length ? <tr><td colSpan={8} style={{ textAlign: "center", padding: 32, color: "var(--ink-3)" }}>Nada por aqui.</td></tr> : null}
            {visiveis.map((p) => (
              <tr key={p.id} className="cp-linha" onClick={() => setAberta(p.id)}>
                <td><b>{p.summary || p.item_name || "—"}</b><small>{p.code} · {p.items_count} item(ns)</small></td>
                <td>{p.requester?.nome || "—"}</td>
                <td>{p.department?.name || p.requester?.department_name || "—"}</td>
                <td className={atrasado(p) ? "cp-atraso" : ""}>{data(p.needed_at)}{atrasado(p) ? " ⚠" : ""}</td>
                <td><Selo status={p.status} urgente={ehUrgente(p)} /></td>
                <td>{p.last_decision ? <span className={`cp-selo ${DECISAO[p.last_decision].tom}`}>{DECISAO[p.last_decision].rotulo}</span> : <span style={{ color: "var(--ink-4)" }}>—</span>}</td>
                <td>{p.assigned_user?.nome || <span style={{ color: "var(--ink-4)" }}>—</span>}</td>
                {verValores ? <td className="cp-num">{dinheiro(p.estimated_total)}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {aberta ? <DetalhePedido id={aberta} modo="painel" onFechar={() => setAberta(null)} onMsg={setMsg} /> : null}
      {msg ? <div className="cp-msg" role="status">{msg}</div> : null}
    </div>
  );
}
