import { useRef } from "react";
import { motion } from "framer-motion";
import { MOLA } from "../../services/movimento";

/** Selo de contagem: dá um "pop" quando o número muda (e não na primeira aparição). */
export function SeloPop({ children, valor, className }: { children: React.ReactNode; valor: number | string; className?: string }) {
  const antes = useRef(valor);
  const mudou = antes.current !== valor;
  antes.current = valor;
  return (
    <motion.b
      key={String(valor)}
      className={className}
      initial={mudou ? { scale: 1.55 } : false}
      animate={{ scale: 1 }}
      transition={MOLA}
    >
      {children}
    </motion.b>
  );
}
