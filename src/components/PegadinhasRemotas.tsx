import { useEffect } from "react";
import { socket } from "../services/socket";
import { pararEfeitoPegadinha, tocarEfeitoPegadinha, type EfeitoPegadinha } from "../services/pegadinhas";
import { useSession } from "../stores/workspace";

/** Ouve as pegadinhas visuais enviadas pelo dono (Lucas) e desenha o efeito em qualquer tela do Workspace. */
export default function PegadinhasRemotas() {
  const token = useSession((s) => s.token);
  useEffect(() => {
    if (!token) return;
    const s = socket;
    const permitidos = new Set(["hack", "confetti", "preto", "tremor", "emoji"]);
    const aoReceber = (dados: { effect?: string } = {}) => {
      const efeito = String(dados.effect || "").trim().toLowerCase();
      if (!permitidos.has(efeito)) return;
      // trazerParaFrente=true: traz o Workspace pra frente e põe em tela cheia (o motor restaura ao parar).
      tocarEfeitoPegadinha(efeito as EfeitoPegadinha, true);
    };
    const aoParar = () => pararEfeitoPegadinha();
    s.on("play-prank-effect", aoReceber);
    s.on("stop-prank-effect", aoParar);
    return () => {
      s.off("play-prank-effect", aoReceber);
      s.off("stop-prank-effect", aoParar);
      pararEfeitoPegadinha();
    };
  }, [token]);
  return null;
}
