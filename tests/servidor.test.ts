import { describe, expect, it } from "vitest";
import { ARG_RESERVA, argumentosPara, configParaServidor, emReserva, SERVIDOR_PRINCIPAL as P, SERVIDOR_RESERVA as R } from "../electron/servidor";
import { ACERTOS_PARA_VOLTAR, criarDecisor, FALHAS_PARA_RESERVA } from "../electron/servidorVigia";
import { chatOrigin, agendaOrigin } from "../electron/agendaDeployment";
const n = (q: number, f: () => unknown) => Array.from({ length: q }, f);
describe("servidor reserva", () => {
  it("sem o argumento usa o principal", () => {
    expect(emReserva).toBe(false);
    expect([chatOrigin, agendaOrigin]).toEqual([`http://${P}:8600`, `https://${P}:8500`]);
  });
  it("troca só as origens corporativas da configuração, nos dois sentidos", () => {
    const c = { chat: `http://${P}:8600/`, agenda: `https://${P}:8500`, dashboard: `http://${P}:5000`, closeToTray: true };
    const r = configParaServidor(c, R);
    expect(r).toEqual({ ...c, chat: `http://${R}:8600`, agenda: `https://${R}:8500` });
    expect(configParaServidor(r, P)).toEqual({ ...c, chat: `http://${P}:8600` });
    const outro = { chat: "https://chat.exemplo.com", agenda: `http://${P}:8500` };
    expect(configParaServidor(outro, R)).toEqual(outro);
    expect(configParaServidor(null, R)).toBeNull();
  });
  it("vai para o reserva só após falhas seguidas e com o reserva no ar", () => {
    const d = criarDecisor(false);
    expect(n(FALHAS_PARA_RESERVA - 1, () => d({ principal: false, reserva: true })).every((x) => x === null)).toBe(true);
    expect(d({ principal: true, reserva: true })).toBeNull(); // zera a contagem
    expect(n(20, () => d({ principal: false, reserva: false })).every((x) => x === null)).toBe(true);
    expect(d({ principal: false, reserva: true })).toBe("reserva");
  });
  it("volta quando o principal estabiliza, ou logo se o reserva foi desligado", () => {
    const d = criarDecisor(true);
    expect(n(ACERTOS_PARA_VOLTAR - 1, () => d({ principal: true, reserva: true })).every((x) => x === null)).toBe(true);
    expect(d({ principal: true, reserva: true })).toBe("principal");
    const e = criarDecisor(true);
    expect([e({ principal: true, reserva: false }), e({ principal: true, reserva: false })]).toEqual([null, "principal"]);
    expect(criarDecisor(true)({ principal: false, reserva: false })).toBeNull();
  });
  it("reabre sem duplicar o argumento", () => {
    expect(argumentosPara(["app.exe", ARG_RESERVA, "--x"], true)).toEqual(["--x", ARG_RESERVA]);
    expect(argumentosPara(["app.exe", ARG_RESERVA, "--x"], false)).toEqual(["--x"]);
  });
});
