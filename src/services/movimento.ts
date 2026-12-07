// Tokens de movimento do Workspace: um ritmo só para todas as telas (espelha --dur-* e --ease-* do tokens.css).
export const DUR = { rapida: 0.12, media: 0.18, lenta: 0.32, numero: 0.6 } as const;
export const EASE_OUT = [0.16, 1, 0.3, 1] as const;
export const MOLA = { type: "spring", stiffness: 520, damping: 32, mass: 0.7 } as const;
/** Entrada/saída da troca de módulos: fade + deslize curto. */
export const PAGINA = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0, transition: { duration: DUR.media, ease: EASE_OUT } },
  exit: { opacity: 0, transition: { duration: 0.09 } },
} as const;
/** Quantos itens de uma lista entram em cascata, e o intervalo entre eles (ms). Igual ao CSS .cascata. */
export const CASCATA_MAX = 12;
export const CASCATA_PASSO_MS = 25;
