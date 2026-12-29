import { readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
export { usuarioDoToken, VALIDADE_OFFLINE_MS } from "./cofreOffline.dados";

// Últimos dados recebidos do servidor, cifrados pelo Windows (safeStorage) na pasta do app. Servem só para o Workspace
// continuar abrindo quando o servidor está fora. Sair da conta apaga tudo.
export const NOMES_DA_TELA = ["perfil", "agenda", "consultas", "consultas-agenda"] as const;
export type NomeDoCofre = (typeof NOMES_DA_TELA)[number] | "ramal";
const LIMITE_BYTES = 20 * 1024 * 1024;

export interface CofreOpcoes {
  dir: string;
  disponivel: () => boolean;
  cifrar: (texto: string) => Buffer;
  decifrar: (dados: Buffer) => string;
}

export function criarCofre(o: CofreOpcoes) {
  const arquivo = (nome: NomeDoCofre) => path.join(o.dir, `offline-${nome}.enc`);
  // Uma operação por vez: uma gravação nunca atropela a limpeza feita ao sair da conta.
  let fila: Promise<unknown> = Promise.resolve();
  const emFila = <T>(acao: () => Promise<T>): Promise<T> => {
    const p = fila.then(acao, acao);
    fila = p.catch(() => undefined);
    return p;
  };
  return {
    ler: (nome: NomeDoCofre) => emFila(async (): Promise<unknown> => {
      if (!o.disponivel()) return null;
      try { return JSON.parse(o.decifrar(await readFile(arquivo(nome)))); } catch { return null; }
    }),
    gravar: (nome: NomeDoCofre, valor: unknown) => emFila(async () => {
      if (!o.disponivel()) return false;
      const texto = JSON.stringify(valor);
      if (typeof texto !== "string" || Buffer.byteLength(texto) > LIMITE_BYTES) return false;
      const temporario = `${arquivo(nome)}.tmp`;
      await writeFile(temporario, o.cifrar(texto), { mode: 0o600 });
      await rename(temporario, arquivo(nome));
      return true;
    }),
    apagar: (nome: NomeDoCofre) => emFila(() => rm(arquivo(nome), { force: true })),
    limpar: () => emFila(async () => {
      for (const f of await readdir(o.dir).catch(() => [] as string[]))
        if (/^offline-[a-z-]+\.enc(\.tmp)?$/.test(f)) await rm(path.join(o.dir, f), { force: true });
    }),
  };
}
