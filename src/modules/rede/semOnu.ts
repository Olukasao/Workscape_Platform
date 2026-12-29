// Lista de contratos sem ONU: filtros e planilha (sem estado, para teste).
export interface Pendente {
  contrato: string; nome: string; chamado: boolean; certeza: "alta" | "conferir" | "nenhuma"; provas: string[]; outras: number; repetida?: boolean;
  onu: { serie: string; olt: string; slot: string; pon: string; status: string; apelido: string } | null;
}
/** Planilha para corrigir na OLT Cloud: abre direto no Excel em português. Puro. */
export function planilhaPendentes(lista: Pendente[]): string {
  // Texto que começa com = + - @ viraria fórmula no Excel.
  const celula = (v: string | number) => { const t = String(v); return `"${(/^[=+\-@]/.test(t) ? `'${t}` : t).replace(/"/g, '""')}"`; };
  const linhas: Array<Array<string | number>> = [["Contrato", "Cliente", "Chamado aberto", "Certeza", "O que bate", "Série da ONU", "OLT", "PON", "Estado", "Apelido na OLT Cloud", "Outras ONUs possíveis"]];
  for (const p of lista) linhas.push([p.contrato, p.nome, p.chamado ? "sim" : "não", CERTEZA[p.certeza], p.provas.join(", "), p.onu?.serie ?? "", p.onu?.olt ?? "", p.onu ? `PON ${p.onu.slot}/${p.onu.pon}` : "", p.onu?.status ?? "", p.onu?.apelido ?? "", p.outras]);
  return "\uFEFF" + linhas.map((l) => l.map(celula).join(";")).join("\r\n");
}
export const CERTEZA = { alta: "Muito provável", conferir: "Conferir", nenhuma: "Não encontrada" } as const;
const plano = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export type FiltroPendentes = "chamados" | "alta" | "conferir" | "nenhuma" | "todos";
export function filtrarPendentes(lista: Pendente[], filtro: FiltroPendentes, olt: string, busca: string): Pendente[] {
  const t = plano(busca.trim());
  return lista.filter((p) => (filtro === "todos" || (filtro === "chamados" ? p.chamado : p.certeza === filtro)) && (!olt || p.onu?.olt === olt)
    && (!t || plano(`${p.contrato} ${p.nome} ${p.onu?.serie ?? ""} ${p.onu?.apelido ?? ""}`).includes(t)));
}
