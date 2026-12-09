import { execFile, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

// AcessaNet Microsip Audio Agent: app à parte que toca os efeitos sonoros remotos mesmo com o Workspace fechado.
// O instalador do Workspace instala o agente em silêncio, e instalação silenciosa não abre o app; e se ele cair,
// só voltaria no próximo login do Windows. Então o Workspace confere de tempos em tempos e abre o agente se não estiver rodando.
const EXE = "AcessaNet Microsip Audio Agent.exe";
const CONFERIR_A_CADA_MS = 10 * 60 * 1000;

function candidatos(): string[] {
  const local = process.env.LOCALAPPDATA || "";
  if (!local) return [];
  // Instalação por usuário do electron-builder (one-click): pasta pelo nome interno do pacote.
  return [path.join(local, "Programs", "acessanet-microsip-audio-agent", EXE), path.join(local, "Programs", "AcessaNet Microsip Audio Agent", EXE)];
}

function agenteRodando(): Promise<boolean> {
  return new Promise((resolve) => {
    execFile("tasklist", ["/FI", `IMAGENAME eq ${EXE}`, "/FO", "CSV", "/NH"], { windowsHide: true, timeout: 8000 }, (_e, saida) =>
      resolve(String(saida ?? "").toLowerCase().includes(EXE.toLowerCase())),
    );
  });
}

async function conferir() {
  const exe = candidatos().find((c) => existsSync(c));
  if (!exe || (await agenteRodando())) return;
  try {
    spawn(exe, [], { detached: true, stdio: "ignore", windowsHide: true }).unref();
  } catch {
    /* sem o agente, o Workspace segue normal */
  }
}

export function iniciarVigiaDoAudioAgent() {
  if (process.platform !== "win32") return;
  setTimeout(() => void conferir(), 15_000).unref?.();
  setInterval(() => void conferir(), CONFERIR_A_CADA_MS).unref?.();
}
