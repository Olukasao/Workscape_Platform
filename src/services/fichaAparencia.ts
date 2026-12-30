import { useCallback, useState } from "react";
import { COR_PADRAO, FUNDOS, type FundoEscuro } from "./aparencia";

/** Personalização da ficha do cliente (cada pessoa no seu computador). */
export type LetraFicha = "normal" | "grande" | "maior";
export interface FichaAparencia {
  cor: string;
  fundo: FundoEscuro;
  /** Quanto o fundo cobre o que está atrás da janela, de 60 a 100 (100 = sem transparência). */
  vidro: number;
  letra: LetraFicha;
  ocultos: string[];
}
export const BLOCOS_FICHA = [
  { id: "conexao", nome: "Conexão" },
  { id: "roteador", nome: "Roteador" },
  { id: "financeiro", nome: "Financeiro" },
  { id: "historico", nome: "Histórico do contato" },
  { id: "endereco", nome: "Endereço" },
  { id: "visita", nome: "Visita agendada" },
  { id: "avaliacoes", nome: "Avaliações" },
  { id: "chamados", nome: "Chamados" },
  { id: "contatos", nome: "Contatos" },
  { id: "observacoes", nome: "Observações do cadastro" },
] as const;
export type BlocoFicha = (typeof BLOCOS_FICHA)[number]["id"];
export const LETRAS: { id: LetraFicha; nome: string; zoom: number }[] = [
  { id: "normal", nome: "Normal", zoom: 1 },
  { id: "grande", nome: "Grande", zoom: 1.1 },
  { id: "maior", nome: "Maior", zoom: 1.22 },
];
export const PADRAO_FICHA: FichaAparencia = { cor: COR_PADRAO, fundo: "marinho", vidro: 88, letra: "normal", ocultos: [] };

const CHAVE = "acessa:ficha-aparencia";
const HEX = /^#[0-9a-f]{6}$/i;
const VIDRO: Record<FundoEscuro, [number, number, number]> = { marinho: [12, 21, 52], grafite: [26, 28, 33], preto: [6, 6, 8] };

/** Aceita só o que a tela sabe usar: valor estranho (versão antiga, arquivo mexido) volta ao padrão, campo a campo. */
export function validarAparencia(v: unknown): FichaAparencia {
  const a = (v && typeof v === "object" ? v : {}) as Partial<Record<keyof FichaAparencia, unknown>>;
  const vidro = typeof a.vidro === "number" && Number.isFinite(a.vidro) ? Math.round(Math.min(100, Math.max(60, a.vidro))) : PADRAO_FICHA.vidro;
  return {
    cor: typeof a.cor === "string" && HEX.test(a.cor) ? a.cor.toLowerCase() : PADRAO_FICHA.cor,
    fundo: FUNDOS.some((f) => f.id === a.fundo) ? (a.fundo as FundoEscuro) : PADRAO_FICHA.fundo,
    vidro,
    letra: LETRAS.some((l) => l.id === a.letra) ? (a.letra as LetraFicha) : PADRAO_FICHA.letra,
    ocultos: Array.isArray(a.ocultos) ? BLOCOS_FICHA.map((b) => b.id as string).filter((id) => (a.ocultos as unknown[]).includes(id)) : [],
  };
}

type Rgb = [number, number, number];
const rgbDe = (hex: string): Rgb => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const hexDe = (c: Rgb) => `#${c.map((x) => Math.round(x).toString(16).padStart(2, "0")).join("")}`;
const misturar = (a: Rgb, b: Rgb, t: number): Rgb => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as Rgb;
const luz = (c: Rgb) => { const [r, g, b] = c.map((x) => { const s = x / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contraste = (a: string, b: string) => { const x = luz(rgbDe(a)), y = luz(rgbDe(b)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** Aproxima a cor de `alvo` até o contraste com `contra` bastar. */
function ajustar(cor: string, alvo: Rgb, contra: string, minimo: number) {
  for (let t = 0; t <= 1; t += 0.05) { const c = hexDe(misturar(rgbDe(cor), alvo, t)); if (contraste(c, contra) >= minimo) return c; }
  return hexDe(alvo);
}

/** Variáveis de CSS da janela. Só devolve o que saiu do padrão; qualquer cor escolhida é ajustada para continuar legível. */
export function variaveisFicha(a: FichaAparencia): Record<string, string> {
  const v: Record<string, string> = {};
  const fundo = hexDe(VIDRO[a.fundo]);
  if (a.cor !== PADRAO_FICHA.cor) {
    const forte = ajustar(a.cor, [0, 0, 0], "#ffffff", 4.5); // leva letra branca por cima (botões)
    v["--fc-forte"] = forte;
    v["--fc-forte-2"] = forte;
    v["--fc-azul"] = ajustar(a.cor, [255, 255, 255], fundo, 4.5); // vira letra e ícone sobre o fundo escuro
    v["--fc-ciano"] = ajustar(hexDe(misturar(rgbDe(a.cor), [255, 255, 255], 0.3)), [255, 255, 255], fundo, 7);
  }
  if (a.fundo !== PADRAO_FICHA.fundo) { v["--fc-vidro"] = VIDRO[a.fundo].join(" "); v["--fc-fundo"] = fundo; }
  if (a.vidro !== PADRAO_FICHA.vidro) v["--fc-vidro-alfa"] = `${a.vidro}%`;
  const zoom = LETRAS.find((l) => l.id === a.letra)?.zoom ?? 1;
  if (zoom !== 1) v["--fc-zoom"] = String(zoom);
  return v;
}

export function useFichaAparencia() {
  const [aparencia, setAparencia] = useState<FichaAparencia>(() => {
    try { return validarAparencia(JSON.parse(localStorage.getItem(CHAVE) || "null")); } catch { return PADRAO_FICHA; }
  });
  const mudar = useCallback((parte: Partial<FichaAparencia>) => setAparencia((atual) => {
    const nova = validarAparencia({ ...atual, ...parte });
    try { localStorage.setItem(CHAVE, JSON.stringify(nova)); } catch { /* sem armazenamento: vale só nesta janela */ }
    return nova;
  }), []);
  return { aparencia, mudar };
}
