// Leitura das planilhas do painel de Retiradas e Cancelamentos (porte do import-core.js original).
import type * as XLSXType from "xlsx";

export type Tipo = "retirada" | "cancelamento";
export interface Historico { at: string; by: string; text: string }
export interface Ordem {
  id: string; sheetId: string; type: Tipo; status: string; note: string;
  contract: string; client: string; pop: string;
  data: Record<string, string>; history: Historico[];
}
export interface Planilha { id: string; name: string; tab: string; type: Tipo; at: string }
export interface Estado { orders: Ordem[]; sheets: Planilha[] }
export interface LinhaLida { data: Record<string, string>; contract: string; client: string; pop: string }
export interface Lida { rows: LinhaLida[]; headers: string[]; headerRow: number; ignored: number }

export const STATUS: Record<Tipo, string[]> = {
  retirada: ["Pendente", "Enviado para campo", "Equipamento retirado", "Não retirado", "Concluído"],
  cancelamento: ["Pendente", "Enviado para campo", "Contrato cancelado", "Revertido", "Concluído"],
};

export const norm = (v: unknown) => String(v ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const CHAVES_CONTRATO = ["contrato", "numerocontrato", "numerodocontrato", "ncontrato", "nodocontrato", "codcontrato", "codigocontrato", "iddocontrato", "idcontrato"];
const campo = (row: Record<string, string>, keys: string[]) => {
  const k = Object.keys(row).find((x) => keys.includes(norm(x)));
  return k === undefined ? "" : String(row[k] ?? "").trim();
};

export function lerAba(XLSX: typeof XLSXType, sheet: XLSXType.WorkSheet): Lida {
  const matriz = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: "", raw: false, blankrows: true });
  const cab = matriz.findIndex((row) => row.some((v) => CHAVES_CONTRATO.includes(norm(v))));
  if (cab < 0) throw new Error("Esta aba não contém uma coluna de contrato. Escolha a aba de detalhamento com as ordens.");
  const usados = new Set<string>();
  const headers = matriz[cab].map((v, i) => {
    let k = String(v).trim() || `Coluna ${i + 1}`;
    while (usados.has(k)) k += " (outra)";
    usados.add(k);
    return k;
  });
  const rows: LinhaLida[] = [];
  let ignored = 0;
  for (const valores of matriz.slice(cab + 1)) {
    if (!valores.some((v) => String(v).trim())) continue;
    const data = Object.fromEntries(headers.map((h, i) => [h, String(valores[i] ?? "").trim()]));
    const contract = campo(data, CHAVES_CONTRATO);
    if (!contract || CHAVES_CONTRATO.includes(norm(contract)) || /^(total|subtotal)\b/i.test(contract)) { ignored++; continue; }
    rows.push({
      data, contract,
      client: campo(data, ["cliente", "nomedocliente", "nome", "razaosocial", "assinante"]),
      pop: campo(data, ["pop", "pontodepresenca", "provedor", "operadora", "empresa"]),
    });
  }
  return { rows, headers, headerRow: cab + 1, ignored };
}

export function abaComOrdens(XLSX: typeof XLSXType, wb: XLSXType.WorkBook) {
  return wb.SheetNames.find((n) => { try { return lerAba(XLSX, wb.Sheets[n]).rows.length > 0; } catch { return false; } }) || wb.SheetNames[0];
}

export function prepararImportacao(lida: Lida, existentes: Ordem[], type: Tipo, sheetId: string, novoId: () => string, at: string) {
  const ja = new Set(existentes.filter((o) => o.type === type).map((o) => o.contract).filter(Boolean));
  let skipped = 0;
  const orders: Ordem[] = [];
  for (const r of lida.rows) {
    if (ja.has(r.contract)) { skipped++; continue; }
    orders.push({ ...r, id: novoId(), sheetId, type, status: "Pendente", note: "", history: [{ at, by: "Importação", text: "Ordem importada como Pendente" }] });
  }
  return { orders, skipped };
}
