// @vitest-environment node
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
// @ts-expect-error módulo JS legado
import { useMensagemNova } from "../src/legacy/components/Chat/useMensagemNova.js";

function Prova({ ids, pronto }: { ids: number[]; pronto: boolean }) {
  const nova = useMensagemNova(ids.map((id) => ({ id })), "c1", pronto);
  return <p>{ids.map((id) => `${id}:${nova(id)}`).join(",")}</p>;
}

describe("useMensagemNova", () => {
  it("o que já estava na conversa ao carregar não anima", () => {
    expect(renderToStaticMarkup(<Prova ids={[1, 2]} pronto />)).toBe("<p>1:false,2:false</p>");
  });
  it("antes de terminar de carregar nada anima", () => {
    expect(renderToStaticMarkup(<Prova ids={[1]} pronto={false} />)).toBe("<p>1:false</p>");
  });
});
