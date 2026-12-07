import { motion } from "framer-motion";
import { DUR, EASE_OUT } from "../../services/movimento";

/** Círculo com um check cujo traço é desenhado na hora em que aparece (pathLength). */
export function CheckDesenhado({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <motion.circle cx="12" cy="12" r="9.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: DUR.lenta * 1.4, ease: EASE_OUT }} />
      <motion.path d="m7.5 12.5 3 3 6-6.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: DUR.lenta, ease: EASE_OUT, delay: 0.3 }} />
    </svg>
  );
}
