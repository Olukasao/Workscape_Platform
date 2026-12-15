import { describe, expect, it } from "vitest";
import { feriadoEm, feriadosDoAno, pascoa } from "../src/modules/agenda/escalas/feriados";

describe("feriados nacionais", () => {
  it("Páscoa em anos conhecidos", () => {
    expect(pascoa(2024)).toBe("2024-03-31");
    expect(pascoa(2025)).toBe("2025-04-20");
    expect(pascoa(2026)).toBe("2026-04-05");
    expect(pascoa(2027)).toBe("2027-03-28");
  });
  it("móveis de 2026 e fixos", () => {
    expect(feriadoEm("2026-02-16")?.nome).toBe("Carnaval");
    expect(feriadoEm("2026-04-03")?.nome).toBe("Sexta-feira Santa");
    expect(feriadoEm("2026-06-04")?.nome).toBe("Corpus Christi");
    expect(feriadoEm("2026-12-25")?.nome).toBe("Natal");
    expect(feriadoEm("2026-11-20")?.nome).toBe("Dia da Consciência Negra");
    expect(feriadoEm("2026-12-24")).toBeUndefined();
    expect(feriadosDoAno(2027).size).toBe(13);
  });
});
