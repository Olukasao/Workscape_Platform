// Parte usada também pela interface (sem módulos do Node).
/** Dados guardados valem 7 dias desde a última resposta do servidor. */
export const VALIDADE_OFFLINE_MS = 7 * 86_400_000;
/** Id da pessoa dentro do token do Chat (só lê; a conferência de verdade é do servidor). */
export function usuarioDoToken(token: string | null | undefined): number | null {
  try {
    const corpo = String(token ?? "").split(".")[1];
    const bin = atob(corpo.replace(/-/g, "+").replace(/_/g, "/"));
    const id = Number(JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))))?.id);
    return Number.isInteger(id) && id > 0 ? id : null;
  } catch { return null; }
}
