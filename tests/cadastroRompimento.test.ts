import { describe, expect, it } from "vitest";
import { filtrarPendentes, planilhaPendentes, type Pendente } from "../src/modules/rede/semOnu";
import { textoParaTecnico } from "../src/modules/rede/rompimentoTexto";
import type { CaixaPon } from "../src/services/redeOlt";

const p = (contrato: string, extra: Partial<Pendente> = {}): Pendente => ({ contrato, nome: "José Lima", chamado: false, certeza: "alta", provas: ["nome", "rua"], outras: 0, onu: { serie: "HWTC1", olt: "OLT-A", slot: "4", pon: "8", status: "Online", apelido: "CTO#X" }, ...extra });

describe("contratos sem ONU", () => {
  it("filtra por situação, OLT e busca sem acento", () => {
    const l = [p("1", { chamado: true }), p("2", { certeza: "nenhuma", onu: null, nome: "Ana" }), p("3")];
    expect(filtrarPendentes(l, "chamados", "", "").map((x) => x.contrato)).toEqual(["1"]);
    expect(filtrarPendentes(l, "nenhuma", "", "").map((x) => x.contrato)).toEqual(["2"]);
    expect(filtrarPendentes(l, "todos", "OLT-A", "jose").map((x) => x.contrato)).toEqual(["1", "3"]);
  });
  it("planilha: BOM, ponto e vírgula, sem fórmula e slot/PON que o Excel não troca por data", () => {
    const t = planilhaPendentes([p("1", { nome: '=1+1 "x"' })]);
    expect(t.startsWith("\uFEFF\"Contrato\";")).toBe(true);
    expect(t).toContain(`"'=1+1 ""x"""`);
    expect(t).toContain('"PON 4/8"');
  });
});

it("texto do técnico separa as caixas e avisa que o local é estimado", () => {
  const c = (caixa: number, estado: CaixaPon["estado"], pos: [number, number] | null): CaixaPon => ({ caixa, estado, fora: estado === "fora" ? 4 : 0, semEnergia: 0, online: estado === "fora" ? 0 : 5, local: "R IPE 10", distancia: 9000, pos, casas: 1 });
  const t = textoParaTecnico("OLT-A", "6/6", { configurada: true, leitura: { tipo: "ramal", texto: "Comece por CTO 05." }, caixas: [c(5, "fora", [-23.1, -46.2]), c(7, "funcionando", null)] });
  expect(t.split("\n")).toEqual(["OLT-A · PON 6/6", "Comece por CTO 05.", "Caixas fora:", "- CTO 05 (R IPE 10): 4 fora, 0 no ar https://maps.google.com/?q=-23.1,-46.2", "Funcionando:", "- CTO 07 (R IPE 10): 0 fora, 5 no ar", "Local das caixas estimado pelas casas dos clientes."]);
});
