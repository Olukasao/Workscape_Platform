import { api } from "../../services/api";

export type Aprovacao = { id: number; decision: "aprovado" | "rejeitado" | "ajustes"; justification: string; approver: { id: number; nome: string | null } | null; decided_at: string };
export type Item = {
  id: number; description: string; category_name?: string; brand?: string; model?: string; unit: string;
  requested_quantity: number; approved_quantity: number; purchased_quantity: number; received_quantity: number; pending_quantity: number;
  purchase_reason?: string; requester_notes?: string; reference_url?: string; item_status: string;
  unit_price?: number | null; estimated_unit_price?: number | null;
  quotes?: Cotacao[];
};
export type Cotacao = { id: number; supplier_name: string; quantity: number; unit_price: number | null; total_price: number | null; delivery_days: number | null; status: string; notes?: string };
export type Comentario = { id: number; message: string; is_important: boolean; user: { id: number; nome: string | null }; created_at: string };
export type Historico = { id: number; action: string; user: { nome: string | null } | null; created_at: string; new_value?: Record<string, unknown> | null };
export type Pedido = {
  id: number; code: string | null; status: string; request_type: string; priority: string; needed_at: string | null;
  justification?: string; notes?: string; created_at: string; updated_at: string; submitted_at: string | null; cancellation_reason?: string;
  item_name?: string; summary?: string; requested_quantity?: number | null; unit?: string; items_count: number; comments_count: number;
  last_decision: "aprovado" | "rejeitado" | "ajustes" | null; last_decision_note?: string; last_decision_by?: string | null; last_decision_at?: string | null;
  requester?: { id: number; nome: string | null; department_name?: string | null };
  department?: { name: string | null } | null;
  assigned_user?: { id: number; nome: string | null } | null;
  estimated_total?: number | null; actual_total?: number | null;
};
export type Detalhe = {
  request: Pedido; items: Item[]; approvals: Aprovacao[]; comments: Comentario[]; history: Historico[];
  orders?: { id: number; supplier_name: string; order_number: string; expected_delivery_at: string | null; total_price: number | null }[];
  permissions?: Record<string, boolean>;
};
export type Permissoes = { can_access?: boolean; can_requester_access?: boolean; can_panel_access?: boolean; permissions?: Record<string, boolean> };

export const msgErro = (e: unknown, padrao = "Não foi possível concluir. Tente de novo.") =>
  (e as { response?: { data?: { error?: string } } })?.response?.data?.error || padrao;

export const STATUS: Record<string, string> = {
  rascunho: "Rascunho", aguardando_almoxarifado: "Enviada", em_analise: "Em análise", aguardando_informacoes: "Aguardando ajustes",
  em_cotacao: "Em cotação", aguardando_aprovacao: "Aguardando aprovação", aprovada_para_compra: "Aprovada",
  compra_realizada: "Comprada", recebida_parcialmente: "Entrega parcial", concluida: "Concluída", rejeitada: "Reprovada", cancelada: "Cancelada",
};

/** Situação de cada item do pedido (valores do servidor). */
export const STATUS_ITEM: Record<string, string> = {
  pendente: "Pendente", em_analise: "Em análise", aguardando_informacoes: "Aguardando ajustes", em_cotacao: "Em cotação",
  aguardando_aprovacao: "Aguardando aprovação", aprovado: "Aprovado", comprado: "Comprado", recebido_parcialmente: "Entrega parcial",
  recebido: "Recebido", disponivel_estoque: "Tem no estoque", rejeitado: "Reprovado", cancelado: "Cancelado",
};

/** Tom visual de cada status (cores do Workspace). */
export const TOM: Record<string, string> = {
  rascunho: "neutro", aguardando_almoxarifado: "info", em_analise: "info", aguardando_informacoes: "aviso", em_cotacao: "info",
  aguardando_aprovacao: "aviso", aprovada_para_compra: "ok", compra_realizada: "ok", recebida_parcialmente: "aviso",
  concluida: "ok", rejeitada: "perigo", cancelada: "neutro",
};

export const ETAPAS = [
  { chave: "enviada", rotulo: "Enviada", status: ["aguardando_almoxarifado"] },
  { chave: "analise", rotulo: "Em análise", status: ["em_analise", "aguardando_informacoes", "em_cotacao"] },
  { chave: "decisao", rotulo: "Decisão", status: ["aguardando_aprovacao", "aprovada_para_compra"] },
  { chave: "compra", rotulo: "Comprada", status: ["compra_realizada", "recebida_parcialmente"] },
  { chave: "fim", rotulo: "Entregue", status: ["concluida"] },
];
export const etapaAtual = (status: string) => ETAPAS.findIndex((e) => e.status.includes(status));

export const DECISAO = {
  aprovado: { rotulo: "Aprovada", tom: "ok", verbo: "Aprovar" },
  rejeitado: { rotulo: "Reprovada", tom: "perigo", verbo: "Reprovar" },
  ajustes: { rotulo: "Pede ajustes", tom: "aviso", verbo: "Pedir ajustes" },
} as const;

export const CONDICAO: Record<string, string> = { correto: "Tudo certo", incorreto: "Item errado", danificado: "Danificado", quantidade_incompleta: "Quantidade incompleta" };

export const data = (v?: string | null) => (v ? new Date(v).toLocaleDateString("pt-BR", { timeZone: "UTC" }) : "—");
export const dataHora = (v?: string | null) => (v ? new Date(v).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—");
export const qtd = (n?: number | null) => (n === null || n === undefined ? "—" : Number(n).toLocaleString("pt-BR", { maximumFractionDigits: 3 }));
export const dinheiro = (n?: number | null) => (n === null || n === undefined ? "—" : n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }));
export const atrasado = (p: Pedido) => !!p.needed_at && !["concluida", "rejeitada", "cancelada", "rascunho"].includes(p.status) && new Date(p.needed_at).getTime() < Date.now() - 86400000;
export const iniciais = (nome?: string | null) => String(nome || "?").trim().split(/\s+/).slice(0, 2).map((x) => x[0]).join("").toUpperCase();

/** Reduz a foto no app (JPEG de até 1280 px) para o envio à IA ser rápido e leve. */
export const fotoParaJpeg = (arquivo: File) => new Promise<{ tipo: string; dados: string }>((resolve, reject) => {
  const url = URL.createObjectURL(arquivo);
  const img = new Image();
  img.onload = () => {
    const escala = Math.min(1, 1280 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * escala);
    c.height = Math.round(img.height * escala);
    c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    resolve({ tipo: "image/jpeg", dados: c.toDataURL("image/jpeg", 0.82).split(",")[1] });
  };
  img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Não consegui abrir essa foto.")); };
  img.src = url;
});

export type RascunhoIa = { items: { description: string; category_name: string; requested_quantity: number; unit: string; brand: string; model: string; purchase_reason: string }[]; urgent: boolean; justification: string };
export async function pedirRascunhoIa(texto: string, foto: File | null): Promise<RascunhoIa> {
  const image = foto ? await fotoParaJpeg(foto) : undefined;
  return (await api.post<RascunhoIa>("/purchase-requests/ai-draft", { text: texto, image }, { timeout: 60000 })).data;
}

export const minhasOpcoes = async () => (await api.get("/purchase-requests/my/options")).data as { units: string[]; categories: { id: number; name: string }[]; departments: { id: number; name: string }[]; request_types: string[]; upload_limit_mb: number };
