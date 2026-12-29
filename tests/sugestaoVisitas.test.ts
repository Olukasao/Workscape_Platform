import { describe, expect, it, vi } from "vitest";
import { compararOrdem, distancia, horario, minutos, sugerirVisitas, type DiaAgenda, type Resultado, type TecnicoDia, type VisitaMarcada } from "../src/modules/visitas/sugestao";

const H = "2026-12-29", A = "2026-12-30";
const p = (lat: number, lng = -46.73) => ({ latitude: lat, longitude: lng });
const tec = (id: string, x: Partial<TecnicoDia> = {}): TecnicoDia => ({ id, ausente: false, posicaoAtual: false, turno: { inicio: 480, fim: 1080 }, ...x });
const os = (tecnico: string, hora: string, lat: number, x: Partial<VisitaMarcada> = {}): VisitaMarcada => ({ id: `${tecnico}${hora}`, tecnico, hora, motivo: "OFFLINE", status: "Aberta", ...p(lat), ...x });
const rodar = (dias: DiaAgenda[], chamados = [{ id: "c", contrato: "1", minutosAberto: 10, ...p(-23.3) }], agora = 540, duracao = 60) => sugerirVisitas({ chamados, dias, hoje: H, agora, duracao });
const op = (r?: Resultado) => { if (r?.tipo !== "sugestao") throw new Error(`veio ${r?.tipo}`); return r.opcoes; };

vi.hoisted(() => { const s = { getItem: () => null, setItem: () => {}, removeItem: () => {} }; Object.assign(globalThis, { sessionStorage: globalThis.sessionStorage ?? s, localStorage: globalThis.localStorage ?? s, window: globalThis.window ?? globalThis }); });
import { diasDeTrabalho, montarCarros, situacaoFolga } from "../src/modules/visitas/dados";

describe("sugestão de visitas", () => {
  it("horas e distância", () => {
    expect([minutos("09:30:50"), minutos("9:05"), minutos("99:00"), minutos("")]).toEqual([570, 545, null, null]);
    expect(horario(545)).toBe("09:05");
    expect(distancia(p(-23.3), p(-23.4))).toBeCloseTo(11.1, 0);
    expect(distancia(p(-23.3), {})).toBeNull();
  });
  it("prefere quem já tem visita perto da casa", () => {
    const [a] = op(rodar([{ data: H, tecnicos: [tec("Longe"), tec("Perto")], visitas: [os("Longe", "10:00", -23.45), os("Perto", "10:00", -23.301)] }]).get("c"));
    expect(a).toMatchObject({ tecnico: "Perto", data: H, inicio: 690 });
    expect(a.motivos[0]).toContain("visita das 10:00");
  });
  it("não encavala com visita, almoço, turno nem com o que já passou", () => {
    const dias = [{ data: H, tecnicos: [tec("A", { turno: { inicio: 480, fim: 960 }, almoco: { inicio: 720, fim: 780 } })], visitas: [os("A", "10:00", -23.301), os("A", "13:30", -23.301)] }];
    const [a] = op(rodar(dias).get("c"));
    expect(a.inicio).toBeGreaterThanOrEqual(570);
    for (const [i, f] of [[600, 660], [720, 780], [810, 870], [960, 9999]]) expect(a.inicio < f && a.fim > i).toBe(false);
    expect(rodar(dias, undefined, 950).get("c")).toEqual({ tipo: "sem_vaga" });
  });
  it("ausente nunca é sugerido e a posição do rastreador conta só hoje", () => {
    const r = op(rodar([{ data: H, tecnicos: [tec("Folga", { ausente: true, ...p(-23.3) }), tec("Gps", { posicaoAtual: true, ...p(-23.301) }), tec("Outro")], visitas: [] }]).get("c"));
    expect(r.map((x) => x.tecnico)).toEqual(["Gps", "Outro"]);
    expect(r[0].motivos[0]).toContain("agora");
    const amanha = op(rodar([{ data: A, tecnicos: [tec("Gps", { posicaoAtual: true, ...p(-23.301) })], visitas: [] }]).get("c"));
    expect(amanha[0].distanciaKm).toBeNull();
  });
  it("não dá o mesmo técnico e horário para duas casas; a mais antiga escolhe antes", () => {
    const chamados = [{ id: "novo", contrato: "1", minutosAberto: 5, ...p(-23.3) }, { id: "velho", contrato: "2", minutosAberto: 500, ...p(-23.3) }];
    const r = rodar([{ data: H, tecnicos: [tec("A")], visitas: [] }], chamados);
    const v = op(r.get("velho"))[0], n = op(r.get("novo"))[0];
    expect(v.inicio).toBeLessThan(n.inicio);
    expect(n.inicio).toBeGreaterThanOrEqual(v.fim);
  });
  it("visita em execução ou atrasada segura o técnico", () => {
    const dia = (status: string) => [{ data: H, tecnicos: [tec("A")], visitas: [os("A", "08:00", -23.301, { status })] }];
    expect(op(rodar(dia("Em execução"), undefined, 600).get("c"))[0].inicio).toBeGreaterThanOrEqual(630);
    expect(op(rodar(dia("Aberta"), undefined, 600).get("c"))[0].inicio).toBeGreaterThanOrEqual(660);
  });
  it("já agendado, sem localização e coordenada absurda não recebem sugestão", () => {
    const dias = [{ data: H, tecnicos: [tec("A")], visitas: [os("A", "15:00:20", -23.3, { contratoId: "1" })] }];
    const r = rodar(dias, [{ id: "c", contrato: "1", minutosAberto: 1, ...p(-23.3) }, { id: "s", contrato: "2", minutosAberto: 1, latitude: null as never, longitude: null as never }, { id: "l", contrato: "3", minutosAberto: 1, ...p(-12.9) }]);
    expect(r.get("c")).toEqual({ tipo: "agendado", tecnico: "A", data: H, hora: "15:00" });
    expect(r.get("s")).toEqual({ tipo: "sem_local" });
    expect(r.get("l")?.tipo).toBe("longe");
  });
  it("folga vale só hoje; férias e atestado valem até serem retirados", () => {
    const f = (absence_reason: string) => [{ technician_id: "A", absence_reason }];
    expect(situacaoFolga("A", true, f("folga"), true, false)).toEqual({ ausente: true });
    expect(situacaoFolga("A", true, f("folga"), true, true).ausente).toBe(false);
    expect(situacaoFolga("A", true, f("folga"), false, false)).toMatchObject({ ausente: false, aviso: expect.stringContaining("folga") });
    expect(situacaoFolga("A", true, f("ferias"), false, true)).toEqual({ ausente: true });
    expect(situacaoFolga("A", true, [...f("folga"), ...f("medico")], false, true)).toEqual({ ausente: true });
  });
  it("pendente antigo não passa na frente de chamado aberto", () => {
    const chamados = [{ id: "pend", contrato: "1", minutosAberto: 90000, status: "Pendente", ...p(-23.3) }, { id: "novo", contrato: "2", minutosAberto: 30, status: "Aberta", ...p(-23.3) }];
    const r = rodar([{ data: H, tecnicos: [tec("A")], visitas: [] }], chamados);
    expect(op(r.get("novo"))[0].inicio).toBeLessThan(op(r.get("pend"))[0].inicio);
  });
  it("próximos dias pulam domingo e feriado", () => {
    expect(diasDeTrabalho("2026-12-31")).toEqual(["2026-12-31", "2027-01-02", "2027-01-04"]);
  });
  it("carros: só quem tem veículo com posição, e sinal velho não passa por atual", () => {
    const t = (id: string, statusPosicaoGps: string, x = {}) => ({ id, fonteLocalizacao: "gps_rastreame", statusPosicaoGps, latitude: -23.3, longitude: -46.7, veiculo: { nomeVeiculo: "KWID", velocidade: 31.6 }, ...x });
    const r = montarCarros({ tecnicos: [t("A", "atual"), t("B", "desatualizada"), t("C", "atual", { veiculo: null }), t("D", "atual", { latitude: null }), t("E", "sem_gps", { fonteLocalizacao: "pop_base" })] });
    expect(r.map((c) => [c.tecnico, c.sinal, c.velocidade])).toEqual([["A", "recente", 32], ["B", "antigo", 32]]);
    expect(montarCarros(undefined)).toEqual([]);
  });
  it("ordena por mais tempo pendente ou mais recentes, sem data no fim", () => {
    const l = [{ id: "s", minutosAberto: null }, { id: "novo", minutosAberto: 5 }, { id: "velho", minutosAberto: 900 }, { id: "meio", minutosAberto: 60 }];
    expect([...l].sort(compararOrdem("antigos")).map((c) => c.id)).toEqual(["velho", "meio", "novo", "s"]);
    expect([...l].sort(compararOrdem("recentes")).map((c) => c.id)).toEqual(["novo", "meio", "velho", "s"]);
  });
});
