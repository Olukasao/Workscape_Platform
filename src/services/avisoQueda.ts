// Queda na rede vista pela ficha da ligação (o servidor do chat responde).
export interface AvisoQueda { cliente: "fora" | "online" | "desconhecido"; local: string; desde: string | null; clientes: number | null; causa: "energia" | "fibra" | "misto" }
/** Título e orientação do aviso. Só afirma que o cliente foi atingido quando a conexão dele está fora. Puro. */
export function textoAvisoQueda(a: AvisoQueda, agora = Date.now()): { titulo: string; texto: string } {
  const d = a.desde ? new Date(a.desde) : null, fuso = { timeZone: "America/Sao_Paulo" } as const;
  const dia = d?.toLocaleDateString("pt-BR", { ...fuso, day: "2-digit", month: "2-digit" });
  const hora = d?.toLocaleTimeString("pt-BR", { ...fuso, hour: "2-digit", minute: "2-digit" });
  const desde = !d ? "" : dia === new Date(agora).toLocaleDateString("pt-BR", { ...fuso, day: "2-digit", month: "2-digit" }) ? ` desde ${hora}` : ` desde ${dia} às ${hora}`;
  const causa = a.causa === "energia" ? " Provável falta de energia." : "";
  return {
    titulo: `Queda em ${a.local}${desde}${a.clientes ? `, ${a.clientes} clientes fora` : ""}.`,
    texto: a.cliente === "fora" ? `Este cliente está entre os afetados.${causa} Confira se já existe massivo antes de abrir outro chamado.`
      : a.cliente === "online" ? "A conexão deste cliente está online: o problema dele pode ser outro."
        : `Não deu para confirmar se este cliente foi atingido.${causa} Pergunte se ele está sem conexão.`,
  };
}
