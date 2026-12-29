import type { CaixaPon, Rompimento } from "../../services/redeOlt";

export const nomeCaixa = (n: number) => `CTO ${String(n).padStart(2, "0")}`;

/** Texto para mandar ao técnico. Puro. */
export function textoParaTecnico(olt: string, slotPon: string, r: Rompimento): string {
  const linha = (c: CaixaPon) => `- ${nomeCaixa(c.caixa)}${c.local ? ` (${c.local})` : ""}: ${c.fora} fora, ${c.online} no ar${c.pos ? ` https://maps.google.com/?q=${c.pos[0]},${c.pos[1]}` : ""}`;
  const bloco = (titulo: string, estado: CaixaPon["estado"]) => {
    const l = (r.caixas ?? []).filter((c) => c.estado === estado);
    return l.length ? [`${titulo}:`, ...l.map(linha)] : [];
  };
  return [`${olt} · PON ${slotPon}`, r.leitura?.texto ?? "", ...bloco("Caixas fora", "fora"), ...bloco("Parte fora", "parte"), ...bloco("Funcionando", "funcionando"), "Local das caixas estimado pelas casas dos clientes."].filter(Boolean).join("\n");
}
