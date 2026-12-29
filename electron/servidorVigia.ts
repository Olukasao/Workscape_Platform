export interface Leitura { principal: boolean; reserva: boolean }
export const INTERVALO_MS = 15_000;
export const FALHAS_PARA_RESERVA = 4; // ~1 min sem o principal
export const ACERTOS_PARA_VOLTAR = 8; // ~2 min de principal estável
const ACERTOS_SE_RESERVA_CAIU = 2;
/**
 * Decide quando trocar de servidor. Só vai para o reserva se o principal falhar várias vezes seguidas E o reserva
 * responder; só volta quando o principal estiver estável (ou logo, se o reserva já tiver sido desligado).
 */
export function criarDecisor(emReserva: boolean) {
  let falhas = 0;
  let acertos = 0;
  return ({ principal, reserva }: Leitura): "principal" | "reserva" | null => {
    if (principal) { acertos++; falhas = 0; } else { falhas++; acertos = 0; }
    if (!emReserva) return falhas >= FALHAS_PARA_RESERVA && reserva ? "reserva" : null;
    return acertos >= (reserva ? ACERTOS_PARA_VOLTAR : ACERTOS_SE_RESERVA_CAIU) ? "principal" : null;
  };
}
/** Consulta os dois servidores em série de intervalos fixos e pede a troca; adia enquanto houver ligação ou envio. */
export function iniciarVigiaDoServidor(o: {
  emReserva: boolean;
  responde: (servidor: "principal" | "reserva") => Promise<boolean>;
  ocupado: () => boolean;
  trocar: (para: "principal" | "reserva") => void;
}) {
  const decidir = criarDecisor(o.emReserva);
  let parado = false;
  let consultando = false;
  const rodar = async () => {
    if (parado || consultando) return;
    consultando = true;
    try {
      const [principal, reserva] = await Promise.all([o.responde("principal"), o.responde("reserva")]);
      const para = decidir({ principal, reserva });
      if (para && !parado && !o.ocupado()) { parado = true; clearInterval(timer); o.trocar(para); }
    } finally { consultando = false; }
  };
  const timer = setInterval(() => void rodar(), INTERVALO_MS);
  return () => { parado = true; clearInterval(timer); };
}
