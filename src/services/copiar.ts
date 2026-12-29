/** Copia texto e diz se deu certo: primeiro pelo app (funciona mesmo com a janela sem foco), depois pelo navegador. */
export async function copiarTexto(texto: string): Promise<boolean> {
  try { if ((await window.desktop?.copyText?.(texto)) === true) return true; } catch { /* tenta pelo navegador */ }
  try { await navigator.clipboard.writeText(texto); return true; } catch { return false; }
}
