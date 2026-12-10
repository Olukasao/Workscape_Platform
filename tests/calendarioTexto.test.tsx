// @vitest-environment node
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import TextoNota from "../src/modules/agenda/calendario/TextoNota";

const html = (texto: string, checks: number[] = []) => renderToStaticMarkup(<TextoNota texto={texto} checks={checks} onCheck={() => {}} onOS={() => {}} />);

describe("texto das anotações do calendário", () => {
  it("HTML e scripts aparecem como texto, nunca como elemento", () => {
    const r = html('<img src=x onerror="alert(1)"><script>alert(2)</script>');
    expect(r).not.toContain("<img");
    expect(r).not.toContain("<script");
    expect(r).toContain("&lt;script&gt;");
  });
  it("só links http(s) viram link; javascript: fica como texto", () => {
    expect(html("veja https://acessanet.com.br/x")).toContain('href="https://acessanet.com.br/x"');
    expect(html("javascript:alert(1)")).not.toContain("href");
    expect(html("https://x.com/a\"onmouseover=alert(1)")).not.toMatch(/\sonmouseover=/);
  });
  it("negrito, itálico, destaque, menção, OS e listas", () => {
    const r = html("**forte** _leve_ ==olho== @[Maria Souza](u:2) OS#4521\n- a\n- b\n1. um");
    expect(r).toContain("<strong>forte</strong>");
    expect(r).toContain("<em>leve</em>");
    expect(r).toContain('<mark class="cal-mark">olho</mark>');
    expect(r).toContain('<span class="cal-mencao">@Maria Souza</span>');
    expect(r).toContain(">OS 4521</button>");
    expect(r).toMatch(/<ul><li>a<\/li><li>b<\/li><\/ul><ol><li>um<\/li><\/ol>/);
  });
  it("checklist marca pelo índice vindo do servidor", () => {
    const r = html("[ ] trocar ONU\n[ ] ligar cliente", [1]);
    expect(r.match(/aria-checked="true"/g)?.length).toBe(1);
    expect(r).toContain("cal-check is-feito");
  });
  it("resumo de uma linha tira marcações", () => {
    const r = renderToStaticMarkup(<TextoNota texto={"**Fibra** rompida @[Lucas](u:1)\nsegunda linha"} curto />);
    expect(r).toBe("Fibra rompida @Lucas");
  });
});
