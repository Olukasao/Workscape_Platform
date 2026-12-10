import { Fragment, type ReactNode } from "react";
import { Check } from "lucide-react";

/*
 * Desenha o texto da anotação. O formato é texto com marcações leves:
 *   **negrito**  _itálico_  ==destaque==  "- " lista  "1. " lista numerada
 *   "[ ] " checklist  links http(s)  @[Nome](u:ID) menção  OS#123 vínculo com OS
 * Tudo vira elemento React: nunca há HTML vindo do servidor, então não há o que injetar.
 */

const INLINE = /(\*\*[^*\n]+\*\*|==[^=\n]+==|(?<![\w/])_[^_\n]+_(?![\w])|@\[[^\]\n]{1,80}\]\(u:\d{1,9}\)|https?:\/\/[^\s<>"')\]]+|\bOS ?#?\d{1,12}\b)/g;

export function inline(texto: string, onOS?: (os: string) => void, chave = ""): ReactNode[] {
  const partes = texto.split(INLINE);
  return partes.map((p, i) => {
    const k = `${chave}-${i}`;
    if (!p) return null;
    if (i % 2 === 0) return <Fragment key={k}>{p}</Fragment>;
    if (p.startsWith("**")) return <strong key={k}>{inline(p.slice(2, -2), onOS, k)}</strong>;
    if (p.startsWith("==")) return <mark key={k} className="cal-mark">{inline(p.slice(2, -2), onOS, k)}</mark>;
    if (p.startsWith("_")) return <em key={k}>{inline(p.slice(1, -1), onOS, k)}</em>;
    if (p.startsWith("@[")) {
      const nome = p.slice(2, p.indexOf("]("));
      return <span key={k} className="cal-mencao">@{nome}</span>;
    }
    if (/^https?:\/\//.test(p)) {
      let url: URL | null = null;
      try { url = new URL(p); } catch { /* inválido: fica como texto */ }
      if (!url || !/^https?:$/.test(url.protocol)) return <Fragment key={k}>{p}</Fragment>;
      return (
        <a key={k} href={url.href} target="_blank" rel="noopener noreferrer nofollow" className="cal-link">
          {url.host}{url.pathname.length > 1 ? url.pathname.slice(0, 24) + (url.pathname.length > 24 ? "…" : "") : ""}
        </a>
      );
    }
    const os = p.replace(/\D/g, "");
    return onOS ? (
      <button key={k} type="button" className="cal-os" onClick={() => onOS(os)} title="Abrir esta OS na agenda">OS {os}</button>
    ) : <span key={k} className="cal-os">OS {os}</span>;
  });
}

type Props = {
  texto: string;
  checks?: number[];
  onCheck?: (item: number) => void;
  onOS?: (os: string) => void;
  /** Resumo de uma linha (para "Notas do dia"). */
  curto?: boolean;
};

export default function TextoNota({ texto, checks = [], onCheck, onOS, curto = false }: Props) {
  if (curto) {
    const plano = texto.replace(/@\[([^\]]+)\]\(u:\d+\)/g, "@$1").replace(/\*\*|==|\[ \] /g, "").split("\n").find((l) => l.trim()) || "";
    return <>{inline(plano.replace(/^[-\d.\s]+/, ""), undefined, "c")}</>;
  }
  const blocos: ReactNode[] = [];
  let lista: { tipo: "ul" | "ol"; itens: ReactNode[] } | null = null;
  let item = 0;
  const fechar = () => {
    if (!lista) return;
    blocos.push(lista.tipo === "ul" ? <ul key={`l${blocos.length}`}>{lista.itens}</ul> : <ol key={`l${blocos.length}`}>{lista.itens}</ol>);
    lista = null;
  };
  texto.split("\n").forEach((linha, n) => {
    const chk = /^\s*\[ \]\s(.*)$/.exec(linha);
    if (chk) {
      fechar();
      const idx = item++;
      const feito = checks.includes(idx);
      blocos.push(
        <label key={`c${n}`} className={`cal-check${feito ? " is-feito" : ""}`}>
          <button
            type="button"
            role="checkbox"
            aria-checked={feito}
            className="cal-check-box"
            disabled={!onCheck}
            onClick={() => onCheck?.(idx)}
          >
            {feito ? <Check size={12} strokeWidth={3} /> : null}
          </button>
          <span>{inline(chk[1], onOS, `c${n}`)}</span>
        </label>,
      );
      return;
    }
    const ul = /^\s*[-•]\s(.*)$/.exec(linha);
    const ol = /^\s*\d{1,3}[.)]\s(.*)$/.exec(linha);
    if (ul || ol) {
      const tipo = ul ? "ul" : "ol";
      if (lista && lista.tipo !== tipo) fechar();
      lista ??= { tipo, itens: [] };
      lista.itens.push(<li key={`i${n}`}>{inline((ul || ol)![1], onOS, `i${n}`)}</li>);
      return;
    }
    fechar();
    blocos.push(linha.trim() ? <p key={`p${n}`}>{inline(linha, onOS, `p${n}`)}</p> : <p key={`p${n}`} className="cal-vazio" aria-hidden="true" />);
  });
  fechar();
  return <div className="cal-texto">{blocos}</div>;
}
