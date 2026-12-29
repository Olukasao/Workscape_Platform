// Decide se um chamado precisa de visita ou se dá para resolver por telefone, juntando o motivo do SGP com a ONU (OLT Cloud).
// Na dúvida fica como visita. A pessoa pode trocar à mão, e a escolha dela sempre vence.
import type { EstabilidadeResposta, IncidenteRede, PonComProblema, QuedaMassa } from "../../services/redeOlt";

export interface Onu {
  estado: "online" | "sem_energia" | "sem_sinal";
  sinal: "ok" | "fraco" | "critico" | "sem_leitura";
  rxOnu: number | null;
  rxOlt: number | null;
  quedas24h: number;
  quedas7d: number;
}
export type Atendimento = "visita" | "telefone";
/** "rede" = o problema é na PON ou na região: técnico na casa não resolve. */
export interface Decisao { tipo: Atendimento | "rede"; motivo: string; manual: boolean }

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

export interface ProblemaRede { tipo: "fora" | "erros"; texto: string }
const quando = (iso: string | null | undefined) => {
  const d = new Date(iso || "");
  return Number.isNaN(d.getTime()) || d.getFullYear() < 2000 ? "" : ` desde ${d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(",", "")}`;
};
/** O cliente está fora por causa da rede? Só vale "fora" se a ONU dele também está offline: se está online, a queda não é a dele. */
export function problemaNaRede(r: EstabilidadeResposta | undefined, contrato: string, f: { pons?: PonComProblema[]; incidentes?: IncidenteRede[]; quedas?: QuedaMassa[] }): ProblemaRede | null {
  const todos = r?.encontrado ? r.equipamentos ?? [] : [];
  if (!todos.length) return null;
  const naPon = (olt: string, slot: string, pon: string) => todos.some((e) => e.olt === olt && e.slot === slot && e.pon === pon);
  if (!todos.some((e) => /^online$/i.test(e.status.trim()))) {
    const incidente = f.incidentes?.find((i) => { const [slot, pon] = (i.slotPon || "").split("/").map((x) => x.trim()); return i.tipo.startsWith("pon_") && !!pon && naPon(i.olt, slot, pon); });
    if (incidente) return { tipo: "fora", texto: `PON ${incidente.slotPon} de ${incidente.olt} ${incidente.tipo === "pon_no_power" ? "sem energia" : "fora do ar"}${quando(incidente.inicio)}` };
    const fora = f.pons?.find((p) => p.tipo === "fora" && naPon(p.olt, p.slot, p.pon));
    if (fora) return { tipo: "fora", texto: `PON ${fora.slot}/${fora.pon} de ${fora.olt} fora do ar${quando(fora.desde)}` };
    const queda = f.quedas?.find((q) => q.pontos.some((p) => p[3] === contrato));
    if (queda) return { tipo: "fora", texto: `Queda em massa em ${queda.nome}${quando(queda.inicio)}, ${queda.afetados} clientes fora` };
  }
  const erros = f.pons?.find((p) => p.tipo === "erros" && naPon(p.olt, p.slot, p.pon));
  return erros ? { tipo: "erros", texto: `A PON ${erros.slot}/${erros.pon} está com muitos erros${quando(erros.desde)}: pode ser da rede, não da casa` } : null;
}

const norm = (v?: string) => (v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const CONFIGURACAO = /\b(troca|trocar|mudar|mudanca|alterar|alteracao|redefinir|esqueceu)\b.{0,20}\b(senha|nome d[ao] (rede|wi-?\s?fi))|\bsenha d[oae] wi-?\s?fi|\b5\s?g\b.{0,20}\bnao (conecta|aparece)/;
// Qualquer sinal de problema físico ou de conexão mantém a visita, mesmo que o texto também fale de senha.
const PRESENCIAL = /sem (conexao|internet|sinal)|nao (esta )?funciona|lentid|queda|atenua|\blos\b|luz(es)? |\bcabo\b|\bponto\b|fibra|visita|tecnico|equipamento|rompid|comodo/;
export const MUITAS_QUEDAS_7D = 5;

export function decidirAtendimento(motivo: string | undefined, onu: Onu | null, manual?: Atendimento, rede?: ProblemaRede | null): Decisao {
  if (manual) return { tipo: manual, motivo: "Escolhido pela equipe neste computador", manual: true };
  if (rede?.tipo === "fora") return { tipo: "rede", motivo: rede.texto, manual: false };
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
