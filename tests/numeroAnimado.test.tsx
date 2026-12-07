// @vitest-environment node
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { NumeroAnimado } from "../src/components/motion/NumeroAnimado";
import { SeloPop } from "../src/components/motion/SeloPop";

describe("componentes de movimento", () => {
  it("número sem valor mostra o texto de reserva", () => {
    expect(renderToStaticMarkup(<p><NumeroAnimado valor={null} /></p>)).toBe("<p>—</p>");
    expect(renderToStaticMarkup(<p><NumeroAnimado valor={undefined} vazio="n/d" /></p>)).toBe("<p>n/d</p>");
  });
  it("número com valor renderiza um elemento animável", () => {
    expect(renderToStaticMarkup(<p><NumeroAnimado valor={1234} /></p>)).toContain("<span");
  });
  it("selo mostra o conteúdo e a classe", () => {
    const html = renderToStaticMarkup(<SeloPop valor={3} className="nav-badge">3</SeloPop>);
    expect(html).toContain("nav-badge");
    expect(html).toContain(">3<");
  });
});
