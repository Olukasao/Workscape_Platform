// "Avisar de novo": a notificação de uma mensagem reaparece, com som mais alto, para quem a recebeu.
// Só o NOC (e o Lucas): quem decide é o servidor (/api/reaviso/pode), que confere de novo ao enviar e limita o excesso.
import { useQuery } from "@tanstack/react-query";
import { api } from "./api";

export function usePodeReavisar() {
  const { data } = useQuery({
    queryKey: ["reaviso-pode"],
    queryFn: async () => Boolean((await api.get<{ pode?: boolean }>("/reaviso/pode")).data?.pode),
    staleTime: 10 * 60_000,
    retry: 1,
  });
  return data === true;
}

let contexto: AudioContext | null = null;
/** Três toques duplos, bem mais altos que o som normal de mensagem (ondas quadradas + compressor, ganho máximo). */
export async function tocarSomAlto() {
  try {
    contexto ??= (window as any).__chatAudioContext || new AudioContext();
    const ctx = contexto!;
    if (ctx.state === "suspended") await ctx.resume();
    const saida = ctx.createDynamicsCompressor();
    const ganho = ctx.createGain();
    ganho.gain.value = 1;
    saida.connect(ganho).connect(ctx.destination);
    const t0 = ctx.currentTime + 0.02;
    for (let r = 0; r < 3; r++) {
      [880, 1175].forEach((f, i) => {
        const ini = t0 + r * 0.55 + i * 0.16;
        const osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(f, ini);
        g.gain.setValueAtTime(0.001, ini);
        g.gain.exponentialRampToValueAtTime(0.9, ini + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, ini + 0.15);
        osc.connect(g).connect(saida);
        osc.start(ini);
        osc.stop(ini + 0.17);
      });
    }
  } catch { /* sem áudio: a notificação ainda aparece */ }
}
