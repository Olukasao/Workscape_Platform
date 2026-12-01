import { execFile } from "node:child_process";

// O MicroSIP e o Workscape Phone usam o mesmo ramal. A central costuma manter um registro por ramal: quem registra por último
// "rouba" as chamadas, e o outro programa fica sem tocar. Aqui só detectamos o MicroSIP aberto neste computador (Windows).

function executar(comando: string, args: string[], limiteMs = 8000): Promise<string> {
  return new Promise((resolve) => {
    execFile(comando, args, { windowsHide: true, timeout: limiteMs }, (_erro, saida) => resolve(String(saida ?? "")));
  });
}

/** O MicroSIP está rodando neste computador (inclusive escondido ao lado do relógio)? */
export async function microsipAberto(): Promise<boolean> {
  if (process.platform !== "win32") return false;
  const saida = await executar("tasklist", ["/FI", "IMAGENAME eq microsip.exe", "/FO", "CSV", "/NH"]);
  return /"microsip\.exe"/i.test(saida);
}

/** Fecha só o processo microsip.exe do próprio usuário. Devolve se ele deixou de estar aberto. */
export async function fecharMicrosip(): Promise<boolean> {
  if (process.platform !== "win32") return false;
  await executar("taskkill", ["/IM", "microsip.exe", "/F"]);
  return !(await microsipAberto());
}
