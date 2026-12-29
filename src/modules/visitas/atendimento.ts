// Decide se um chamado precisa de visita ou se dá para resolver por telefone, juntando o motivo do SGP com a ONU (OLT Cloud).
// Na dúvida fica como visita. A pessoa pode trocar à mão, e a escolha dela sempre vence.
import type { EstabilidadeResposta } from "../../services/redeOlt";

export interface Onu {
  estado: "online" | "sem_energia" | "sem_sinal";
  sinal: "ok" | "fraco" | "critico" | "sem_leitura";
  rxOnu: number | null;
  rxOlt: number | null;
  quedas24h: number;
  quedas7d: number;
}
export type Atendimento = "visita" | "telefone";
export interface Decisao { tipo: Atendimento; motivo: string; manual: boolean }

const PIOR = ["sem_leitura", "ok", "fraco", "critico"];
/** Junta os equipamentos do contrato: basta um online para não chamar de offline; de sinal e quedas vale o pior. null = não está na OLT Cloud. */
export function resumirOnu(r: EstabilidadeResposta | undefined): Onu | null {
  const todos = r?.encontrado ? r.equipamentos ?? [] : [];
  if (!todos.length) return null;
  const online = todos.filter((e) => /^online$/i.test(e.status.trim()));
  const usados = online.length ? online : todos;
  const pior = usados.reduce((a, b) => (PIOR.indexOf(b.sinal) > PIOR.indexOf(a.sinal) ? b : a));
  return {
    estado: online.length ? "online" : todos.some((e) => /power|energia/i.test(e.status)) ? "sem_energia" : "sem_sinal",
    sinal: pior.sinal, rxOnu: pior.rxOnu, rxOlt: pior.rxOlt,
    quedas24h: Math.max(...usados.map((e) => e.quedas24h)), quedas7d: Math.max(...usados.map((e) => e.quedas7d)),
  };
}

const norm = (v?: string) => (v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const CONFIGURACAO = /\b(troca|trocar|mudar|mudanca|alterar|alteracao|redefinir|esqueceu)\b.{0,20}\b(senha|nome d[ao] (rede|wi-?\s?fi))|\bsenha d[oae] wi-?\s?fi|\b5\s?g\b.{0,20}\bnao (conecta|aparece)/;
// Qualquer sinal de problema físico ou de conexão mantém a visita, mesmo que o texto também fale de senha.
const PRESENCIAL = /sem (conexao|internet|sinal)|nao (esta )?funciona|lentid|queda|atenua|\blos\b|luz(es)? |\bcabo\b|\bponto\b|fibra|visita|tecnico|equipamento|rompid|comodo/;
export const MUITAS_QUEDAS_7D = 5;

export function decidirAtendimento(motivo: string | undefined, onu: Onu | null, manual?: Atendimento): Decisao {
  if (manual) return { tipo: manual, motivo: "Escolhido pela equipe neste computador", manual: true };
  const m = norm(motivo), visita = (texto: string): Decisao => ({ tipo: "visita", motivo: texto, manual: false });
  const configuracao = CONFIGURACAO.test(m) && !PRESENCIAL.test(m), dizOnline = /^(cliente )?online[.!]?$/.test(m);
  if (!configuracao && !dizOnline) return visita("");
  if (onu && onu.estado !== "online") return visita(`O motivo parece simples, mas a ONU está ${onu.estado === "sem_energia" ? "sem energia" : "sem sinal"}`);
  // Senha e nome do Wi-Fi se resolvem à distância mesmo com sinal ruim; o cartão mostra o sinal para a pessoa avaliar.
  if (configuracao) return { tipo: "telefone", motivo: "Configuração de Wi-Fi, dá para fazer à distância", manual: false };
  if (onu?.sinal === "critico") return visita("O motivo diz Online, mas o sinal está crítico");
  if (onu && onu.quedas7d >= MUITAS_QUEDAS_7D) return visita(`O motivo diz Online, mas foram ${onu.quedas7d} quedas em 7 dias`);
  return { tipo: "telefone", motivo: onu ? "A ONU confirma que o cliente está online" : "O motivo diz Online, sem ONU para conferir", manual: false };
}

const db = (n: number) => n.toFixed(1).replace(".", ",").replace("-", "−");
/** Textos curtos da ONU para o cartão. Offline não mostra sinal: a leitura é de antes da queda. */
export function textosOnu(o: Onu): { estado: string; sinal: string; quedas: string } {
  const leitura = [o.rxOnu !== null ? `${db(o.rxOnu)} dBm` : "", o.rxOlt !== null && o.rxOlt < 0 ? `na OLT ${db(o.rxOlt)}` : ""].filter(Boolean).join(", ");
  const nome = { ok: "Sinal bom", fraco: "Sinal fraco", critico: "Sinal crítico", sem_leitura: "Sinal sem leitura" }[o.sinal];
  const n = (q: number) => `${q} queda${q === 1 ? "" : "s"}`;
  return {
    estado: { online: "Online", sem_energia: "Offline, sem energia", sem_sinal: "Offline, sem sinal de fibra" }[o.estado],
    sinal: o.estado !== "online" ? "" : leitura && o.sinal !== "sem_leitura" ? `${nome} (${leitura})` : nome,
    quedas: o.quedas7d ? (o.quedas24h ? `${n(o.quedas24h)} em 24 h, ${o.quedas7d} em 7 dias` : `${n(o.quedas7d)} em 7 dias`) : "Sem quedas em 7 dias",
  };
}
