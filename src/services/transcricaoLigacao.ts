import { api } from "./api";

export interface RascunhoChamado { assunto: string; descricao: string; proximoPasso: string }
export const textoDoRascunho = (r: RascunhoChamado) => [r.assunto && `Assunto: ${r.assunto}`, r.descricao && `Descrição: ${r.descricao}`, r.proximoPasso && `Próximo passo: ${r.proximoPasso}`].filter(Boolean).join("\n");

/** Transcrição de uma ligação do próprio atendente (o servidor transcreve depois da chamada e apaga o áudio). */
export interface TranscricaoLigacao {
  id: number; numero: string; direcao: "in" | "out"; inicioMs: number; duracaoSeg: number;
  status: "fila" | "transcrevendo" | "pronta" | "erro" | "sem_fala"; resumo: string | null; motivo: string | null; rascunho?: RascunhoChamado | null;
  falas: { quem: "atendente" | "cliente"; ini: number; texto: string }[];
}

export async function buscarTranscricoes(numero: string): Promise<TranscricaoLigacao[]> {
  const r = await api.get<{ transcricoes: TranscricaoLigacao[] }>("/phone/transcricoes", { params: { numero } });
  return r.data.transcricoes;
}

/** Texto curto para a nota interna da conversa: resumo e motivo sugerido (a conversa inteira fica na ficha do cliente). */
export function notaDaTranscricao(t: Pick<TranscricaoLigacao, "resumo" | "motivo" | "rascunho">): string {
  const rascunho = t.rascunho ? `\n\nRascunho do chamado (confira antes de abrir):\n${textoDoRascunho(t.rascunho)}` : "";
  return `Resumo da ligação (transcrição automática): ${t.resumo ?? "sem resumo"}${t.motivo ? `\nMotivo sugerido: ${t.motivo}` : ""}${rascunho}`;
}
