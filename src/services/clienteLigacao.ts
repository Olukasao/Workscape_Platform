import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type { AvisoQueda } from "./avisoQueda";

export interface ChamadoResumo { protocolo: string; tipo: string; metodo: string; status: string; abertoEm: string; encerradoEm: string; assunto: string }
export interface Endereco { linha: string; complemento: string; bairro: string; cidade: string; uf: string; cep: string; referencia: string; coordenadas: { lat: number; lng: number } | null }
export interface Financeiro { emAberto: number; titulosAReceber: number; vencimentoDia: number | null; promessasMes: number; isento: boolean }
export interface HistoricoChamados { ultimos30Dias: number; abertos: number; tempoMedioDias: number | null; assuntoMaisComum: { tipo: string; vezes: number } | null; visitaAgendada: { data: string; protocolo: string; tipo: string } | null }
export interface Conexao { status: string; online: boolean; ultimaQueda: string | null; onlineDesde: string | null; sinalOnuDbm: number | null; sinalOltDbm: number | null; modelo: string; olt: string; porta: string; leituraEm: string | null }
/** Roteador como está no cadastro do SGP (sem senha do Wi-Fi nem login da conexão). */
export interface RoteadorCadastro { wifi24: string; wifi5: string; canal24: string; canal5: string; mac: string; conexao: string }
export interface ClienteLigacao {
  contrato: string; contratos?: string[]; nome: string; plano: string; cidade: string; situacao: string;
  /** Dados extras da ficha (podem faltar quando o SGP/OLT não responderam). */
  endereco?: Endereco; financeiro?: Financeiro; clienteDesde?: string; motivoStatus?: string; pop?: string; planoTv?: string; documento?: string;
  contatos?: { tipo: "telefone" | "email"; valor: string }[]; etiquetas?: string[]; anotacoes?: string[];
  historico?: HistoricoChamados | null; mediaAvaliacoes?: { media: number; total: number } | null; conexao?: Conexao | null;
  roteador?: RoteadorCadastro | null;
  chamados: ChamadoResumo[] | null; totalChamados: number | null;
  /** undefined = não deu para consultar; null = o cliente nunca avaliou. */
  ultimaAvaliacao?: { nota: number; comentario: string; respondidoEm: string; tecnico: string } | null;
}
export interface RespostaLigacao { valido: boolean; /** O número veio sem DDD: a pessoa precisa informar. */ semDdd?: boolean; /** Vários DDDs conhecidos para este número: a pessoa escolhe. */ candidatos?: { ddd: string; telefone: string }[]; telefone?: string; encontrado?: boolean; origem?: "vinculo" | "sgp" | "contrato"; cliente?: ClienteLigacao; outrosContratos?: string[] }

/** Quem é o cliente deste número, pelo SGP. Só consulta para número externo (ramal interno não tem cliente). */
export function useClienteLigacao(numero: string, externo: boolean, ddd = "") {
  const limpo = numero.replace(/\D/g, "");
  return useQuery({
    queryKey: ["cliente-ligacao", limpo, ddd],
    queryFn: async () => (await api.get<RespostaLigacao>("/clientes/ligacao", { params: { numero, ...(ddd ? { ddd } : {}) } })).data,
    enabled: externo && limpo.length >= 8,
    // Sempre busca de novo a cada ligação: um chamado aberto agora há pouco precisa aparecer na ficha.
    staleTime: 0,
    refetchOnMount: "always",
    retry: 1,
  });
}

export function useVincularCliente(numero: string, ddd = "") {
  const cliente = useQueryClient();
  const limpo = numero.replace(/\D/g, "");
  return useMutation({
    mutationFn: async (contrato: string) => (await api.put<RespostaLigacao>("/clientes/ligacao/vinculo", { numero: ddd ? `${ddd}${limpo}` : numero, contrato })).data,
    onSuccess: (dados) => cliente.setQueryData(["cliente-ligacao", limpo, ddd], dados),
  });
}

/** Há queda na rede atingindo este cliente ou perto dele? Renova enquanto a ficha está aberta. */
export function useAvisoQueda(contrato: string, bairro = "") {
  return useQuery({
    queryKey: ["cliente-queda", contrato, bairro],
    enabled: !!contrato, staleTime: 0, refetchInterval: 30_000, retry: 0,
    queryFn: async () => (await api.get<{ aviso: AvisoQueda | null }>(`/clientes/ligacao/queda/contrato/${encodeURIComponent(contrato)}`, { params: bairro ? { bairro } : {}, timeout: 15000 })).data.aviso,
  });
}
export const dataCurta = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
};

/** Ficha pelo contrato (aberta a pedido: botão "Ficha do cliente", mapa, atendimento). */
export function useFichaPorContrato(contrato: string) {
  const limpo = contrato.replace(/\D/g, "");
  return useQuery({
    queryKey: ["cliente-ficha", limpo],
    queryFn: async () => (await api.get<RespostaLigacao>(`/clientes/ligacao/contrato/${encodeURIComponent(limpo)}`)).data,
    enabled: limpo.length > 0,
    staleTime: 15_000,
    retry: 1,
  });
}

export interface ClienteEncontrado { contrato: string; nome: string; situacao: string; ativo: boolean; bairro: string; cidade: string; documento: string }
/** Busca da ficha: contrato, CPF/CNPJ ou telefone com DDD (o SGP não busca por nome). */
export async function buscarClientes(consulta: string) {
  return (await api.get<{ por: "contrato" | "cpfcnpj" | "telefone" | null; itens: ClienteEncontrado[] }>("/clientes/ligacao/busca", { params: { q: consulta } })).data;
}

/** Abre a janela da ficha do cliente (Windows). Sem contrato, abre com a busca (já preenchida com `busca`, se vier). Devolve false fora do app. */
export function abrirFichaCliente(contrato = "", busca = "") {
  const limpo = String(contrato).replace(/\D/g, "").slice(0, 20);
  const texto = String(busca).replace(/[^\d\s().\/+-]/g, "").slice(0, 40);
  if (!window.desktop?.fichaAbrir) return false;
  void window.desktop.fichaAbrir({ modo: "consulta", contrato: limpo, ...(texto ? { busca: texto } : {}) });
  return true;
}

/** Abre a ficha já no tutorial guiado (cliente de exemplo). Devolve false fora do app. */
export function abrirTutorialFicha() {
  if (!window.desktop?.fichaAbrir) return false;
  void window.desktop.fichaAbrir({ modo: "consulta", contrato: "", tutorial: true });
  return true;
}

/** Áreas de quem atende cliente: qualquer uma delas libera a ficha (mesma regra da busca no servidor). */
export const MODULOS_FICHA = ["chamados", "atendimento", "rede", "agenda", "cobranca", "contratacoes", "roteador"];

/** Contrato pedido no endereço da tela (`?ficha=3005`, usado pelos avisos); vazio quando não há ou não é válido. */
export const fichaDaRota = (search: string) => {
  const v = new URLSearchParams(search).get("ficha") ?? "";
  return /^\d{1,20}$/.test(v) ? v : "";
};

/** O que foi digitado parece contrato, CPF/CNPJ ou telefone? (para oferecer "Abrir ficha do cliente" na busca do Ctrl+K) */
export const pareceBuscaDeCliente = (t: string) => {
  const d = t.replace(/\D/g, "");
  return /^[\d\s().\/+-]+$/.test(t.trim()) && d.length >= 3 && d.length <= 14;
};
