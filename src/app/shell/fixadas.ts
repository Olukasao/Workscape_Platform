import { useState } from "react";

const chave = (usuario?: string | number) => `workspace:nav-fixadas:${usuario ?? ""}`;
export const lerFixadas = (usuario?: string | number): string[] => {
  try { const v = JSON.parse(localStorage.getItem(chave(usuario)) || "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string") : []; } catch { return []; }
};
export const alternarFixada = (fixadas: string[], path: string) => (fixadas.includes(path) ? fixadas.filter((p) => p !== path) : [...fixadas, path]);

/** Tira as abas fixadas dos grupos e devolve na ordem em que foram fixadas. Aba sem permissão não aparece, mas continua guardada. Puro. */
export function separarFixadas<E extends { path: string }>(grupos: { label: string; entries: E[] }[], fixadas: string[]): { fixas: E[]; grupos: { label: string; entries: E[] }[] } {
  const todas = new Map(grupos.flatMap((g) => g.entries.map((e) => [e.path, e] as const)));
  return {
    fixas: fixadas.flatMap((p) => todas.get(p) ?? []),
    grupos: grupos.map((g) => ({ ...g, entries: g.entries.filter((e) => !fixadas.includes(e.path)) })),
  };
}

/** Abas fixadas da pessoa, guardadas neste computador. */
export function useFixadas(usuario?: string | number) {
  const [estado, setEstado] = useState(() => ({ usuario, lista: lerFixadas(usuario) }));
  const lista = estado.usuario === usuario ? estado.lista : lerFixadas(usuario);
  const alternar = (path: string) => {
    const nova = alternarFixada(lista, path);
    setEstado({ usuario, lista: nova });
    try { localStorage.setItem(chave(usuario), JSON.stringify(nova)); } catch { /* sem armazenamento: vale só nesta sessão */ }
  };
  return { fixadas: lista, alternar };
}
