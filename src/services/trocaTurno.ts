// Texto da troca de turno, pronto para colar no grupo. Sem nome nem telefone de cliente: só contrato e bairro. Puro.
import type { Massivos } from "./massivos";
import type { PonAberta } from "./quedasAbertas";

export interface DadosTurno {
  agora: number;
  /** null em qualquer parte = não deu para ler (ou a pessoa não tem acesso): o texto diz isso em vez de fingir que está tudo bem. */
  massivos: Massivos | null;
  semChamado: { regiao: string; pons: PonAberta[] }[];
  pons: PonAberta[] | null;
  quedas: { nome: string; inicio: string; afetados: number }[] | null;
  pops: { pop: string; temperatura: number; normal: number; nivel: "alerta" | "critico" | null }[] | null;
  atrasos: { tecnico: string; hora: string; chegada: string; atrasoMin: number }[] | null;
  chamados: { contrato?: string | null; fila: string; minutosAberto?: number | null; tempoAbertoLabel?: string; endereco: { bairro?: string }; tecnicoResponsavelNome?: string | null }[] | null;
}
const FALTOU = "não foi possível ler agora";
const quando = (v: string | number) => new Date(v).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(",", "");
const clientes = (n: number | null) => (n === null ? "" : `, ${n} ${n === 1 ? "cliente" : "clientes"}`);
const secao = (titulo: string, resumo: string, linhas: string[] = []) => [`${titulo}: ${resumo}`, ...linhas.map((l) => `- ${l}`)].join("\n");

export function montarResumoTurno(d: DadosTurno): string {
  const { massivos: m, pons, quedas, pops, atrasos, chamados } = d;
  const quentes = pops?.filter((p) => p.nivel) ?? [];
  const antigos = [...(chamados ?? [])].filter((c) => c.minutosAberto != null).sort((a, b) => b.minutosAberto! - a.minutosAberto!).slice(0, 5);
  return [
    `TROCA DE TURNO - ${quando(d.agora)}`,
    secao("MASSIVOS ABERTOS", !m ? FALTOU : m.total ? `${m.total} (${m.regioes.map((r) => `${r.nome} ${r.total}`).join(", ")})` : "nenhum",
      d.semChamado.map((x) => `${x.regiao}: PON ${x.pons.map((p) => p.slotPon).join(", ")} fora e nenhum massivo aberto no SGP`)),
    secao("PONs FORA", !pons ? FALTOU : pons.length ? String(pons.length) : "nenhuma",
      (pons ?? []).map((p) => `${p.regiao} ${p.slotPon}, ${p.energia ? "sem energia " : ""}desde ${quando(p.desde)}${clientes(p.clientes)}`)),
    secao("QUEDAS EM MASSA", !quedas ? FALTOU : quedas.length ? String(quedas.length) : "nenhuma",
      (quedas ?? []).map((q) => `${q.nome}, desde ${quando(q.inicio)}${clientes(q.afetados)}`)),
    secao("TEMPERATURA DOS POPs", !pops?.length ? FALTOU : quentes.length ? "ATENÇÃO" : "normal",
      (quentes.length ? quentes : pops ?? []).map((p) => `${p.pop}: ${p.temperatura} °C${p.nivel ? ` (normal ${p.normal} °C)${p.nivel === "critico" ? ", crítico" : ""}` : ""}`)),
    secao("VISITAS EM RISCO DE ATRASO", !atrasos ? FALTOU : atrasos.length ? String(atrasos.length) : "nenhuma",
      (atrasos ?? []).map((a) => `${a.tecnico}: visita das ${a.hora}, chega por volta das ${a.chegada} (${a.atrasoMin} min depois)`)),
    secao("CHAMADOS OFFLINE E ATENUAÇÃO", !chamados ? FALTOU : chamados.length ? `${chamados.length} abertos${antigos.length ? ". Mais antigos" : ""}` : "nenhum",
      antigos.map((c) => [`Contrato ${c.contrato || "não informado"}`, c.fila, c.endereco.bairro, c.tempoAbertoLabel, c.tecnicoResponsavelNome && `com ${c.tecnicoResponsavelNome}`].filter(Boolean).join(", "))),
  ].join("\n\n");
}
