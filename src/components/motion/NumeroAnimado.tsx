import { useEffect } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { DUR, EASE_OUT } from "../../services/movimento";

const inteiro = (n: number) => Math.round(n).toLocaleString("pt-BR");

/**
 * Mostra um número que sobe (ou desce) até o novo valor em 600 ms. Se o valor não for número
 * (carregando, indisponível) mostra o texto de reserva. Com movimento reduzido, troca direto.
 */
export function NumeroAnimado({
  valor,
  formato = inteiro,
  vazio = "—",
}: {
  valor: number | null | undefined;
  formato?: (n: number) => string;
  vazio?: string;
}) {
  const reduzido = useReducedMotion();
  const mv = useMotionValue(0);
  const texto = useTransform(mv, formato);
  const ok = typeof valor === "number" && Number.isFinite(valor);
  useEffect(() => {
    if (!ok) return;
    if (reduzido) { mv.set(valor as number); return; }
    const c = animate(mv, valor as number, { duration: DUR.numero, ease: EASE_OUT });
    return () => c.stop();
  }, [valor, ok, reduzido, mv]);
  return ok ? <motion.span>{texto}</motion.span> : <>{vazio}</>;
}
