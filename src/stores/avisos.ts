import { create } from "zustand";

/** Urgência do aviso: define o movimento (suave, atenção com balanço, crítico fixo pulsando) e o tempo na tela. */
export type NivelAviso = "info" | "atencao" | "critico";

export type Aviso = {
  id: string;
  titulo: string;
  texto?: string;
  detalhe?: string;
  nivel?: NivelAviso;
  /** Tempo na tela em ms. 0 = fica até alguém dispensar. Padrão: info 7 s, atenção 12 s, crítico fixo. */
  duracaoMs?: number;
  /** Número em destaque ao lado do título (sobe contando). */
  numero?: number;
  /** De onde entra: do lado (padrão) ou caindo de cima com mola. */
  entrada?: "lado" | "cima";
  /** Um brilho passa uma vez pelo cartão ao entrar. */
  brilho?: boolean;
  aoClicar?: () => void;
  acao?: { rotulo: string; aoClicar: () => void };
  /** Chamado quando o aviso sai da tela (dispensado, expirou ou clicado). */
  aoSair?: () => void;
};

export const MAX_VISIVEIS = 3;
export const duracaoPadrao = (n: NivelAviso = "info") => (n === "info" ? 7000 : n === "atencao" ? 12000 : 0);

type Estado = {
  fila: Aviso[];
  mostrar: (a: Aviso) => void;
  dispensar: (id: string) => void;
  limpar: () => void;
};

export const useAvisos = create<Estado>((set, get) => ({
  fila: [],
  // Mesmo id = atualiza o aviso que já está na tela (sem duplicar).
  mostrar: (a) =>
    set((s) => (s.fila.some((x) => x.id === a.id) ? { fila: s.fila.map((x) => (x.id === a.id ? { ...x, ...a } : x)) } : { fila: [...s.fila, a].slice(-30) })),
  dispensar: (id) => {
    const alvo = get().fila.find((x) => x.id === id);
    if (!alvo) return;
    set((s) => ({ fila: s.fila.filter((x) => x.id !== id) }));
    try { alvo.aoSair?.(); } catch { /* o aviso já saiu */ }
  },
  limpar: () => set({ fila: [] }),
}));

/** Atalho para quem não é componente React. */
export const mostrarAviso = (a: Aviso) => useAvisos.getState().mostrar(a);
export const dispensarAviso = (id: string) => useAvisos.getState().dispensar(id);
