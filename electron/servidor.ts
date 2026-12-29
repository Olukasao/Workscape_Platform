import { ambienteTeste } from "./ambiente";
// Servidor principal e servidor reserva (cópia do chat, da agenda e do Escritório, ligada só quando o principal cai).
// Endereços fixos de propósito: o app nunca troca para um endereço recebido da rede.
export const SERVIDOR_PRINCIPAL = "192.168.1.133";
export const SERVIDOR_RESERVA = "192.168.1.134";
export const ARG_RESERVA = "--servidor-reserva";
// A escolha vale para a execução inteira: para trocar, o app reabre com (ou sem) o argumento. A interface também importa
// este arquivo, por isso a checagem de `process`. O app de testes nunca usa o reserva.
export const emReserva =
  !ambienteTeste && typeof process !== "undefined" && Array.isArray(process.argv) && process.argv.includes(ARG_RESERVA);
export const servidorAtivo = emReserva ? SERVIDOR_RESERVA : SERVIDOR_PRINCIPAL;

const CAMPOS = [["chat", "http:", "8600"], ["agenda", "https:", "8500"]] as const;
/** Troca, na configuração salva, somente as origens corporativas conhecidas (principal ou reserva) pelo servidor pedido. */
export function configParaServidor<T>(input: T, servidor: string): T {
  if (!input || typeof input !== "object" || Array.isArray(input)) return input;
  const c = { ...input } as Record<string, unknown>;
  for (const [campo, protocolo, porta] of CAMPOS)
    for (const host of [SERVIDOR_PRINCIPAL, SERVIDOR_RESERVA])
      if (typeof c[campo] === "string" && (c[campo] as string).replace(/\/+$/, "") === `${protocolo}//${host}:${porta}`)
        c[campo] = `${protocolo}//${servidor}:${porta}`;
  return c as T;
}
/** Argumentos para reabrir o app no servidor pedido, preservando os demais. */
export const argumentosPara = (argv: string[], reserva: boolean) =>
  [...argv.slice(1).filter((a) => a !== ARG_RESERVA), ...(reserva ? [ARG_RESERVA] : [])];
