import { describe, expect, it, vi } from "vitest";
import { compararOrdem, distancia, horario, maisPertoAgora, minutos, riscosDeAtraso, sugerirVisitas, type DiaAgenda, type Resultado, type TecnicoDia, type VisitaMarcada } from "../src/modules/visitas/sugestao";

const H = "2026-12-29", A = "2026-12-30";
const p = (lat: number, lng = -46.73) => ({ latitude: lat, longitude: lng });
const tec = (id: string, x: Partial<TecnicoDia> = {}): TecnicoDia => ({ id, ausente: false, posicaoAtual: false, turno: { inicio: 480, fim: 1080 }, ...x });
const os = (tecnico: string, hora: string, lat: number, x: Partial<VisitaMarcada> = {}): VisitaMarcada => ({ id: `${tecnico}${hora}`, tecnico, hora, motivo: "OFFLINE", status: "Aberta", ...p(lat), ...x });
const rodar = (dias: DiaAgenda[], chamados = [{ id: "c", contrato: "1", minutosAberto: 10, ...p(-23.3) }], agora = 540, duracao = 60) => sugerirVisitas({ chamados, dias, hoje: H, agora, duracao });
const op = (r?: Resultado) => { if (r?.tipo !== "sugestao") throw new Error(`veio ${r?.tipo}`); return r.opcoes; };

vi.hoisted(() => { const s = { getItem: () => null, setItem: () => {}, removeItem: () => {} }; Object.assign(globalThis, { sessionStorage: globalThis.sessionStorage ?? s, localStorage: globalThis.localStorage ?? s, window: globalThis.window ?? globalThis }); });
import { diasDeTrabalho, leituraEmDia, montarCarros, montarDia, situacaoFolga, situacaoSinal, textoVisitaSgp } from "../src/modules/visitas/dados";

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
  it("carro desligado vale pela última posição de hoje; ligado, de ontem ou com a leitura parada, não", () => {
    const t = (iso: string, ignicao: boolean | null = false) => ({ statusPosicaoGps: "desatualizada", ultimaAtualizacaoLocalizacao: iso, veiculo: { ignicao } });
    expect(situacaoSinal(t(`${H}T11:03:09Z`), H, true)).toEqual({ sinal: "parado", desde: "08:03" });
    expect(situacaoSinal(t(`${H}T01:20:57Z`), H, true).sinal).toBe("antigo"); // 22:20 do dia anterior
    expect(situacaoSinal(t(`${H}T11:03:09Z`, true), H, true).sinal).toBe("antigo");
    expect(situacaoSinal(t(`${H}T11:03:09Z`, null), H, true).sinal).toBe("antigo");
    expect(situacaoSinal(t(`${H}T11:03:09Z`), H, false).sinal).toBe("antigo");
    const base = Date.parse(`${H}T11:30:00Z`), lido = { sincronizadoEm: `${H}T11:29:00Z`, fontes: [{ erro: null }] };
    expect([leituraEmDia(lido, base), leituraEmDia(lido, base + 3600e3), leituraEmDia({ ...lido, fontes: [{ erro: "x" }] }, base), leituraEmDia(undefined, base)]).toEqual([true, false, false, false]);
    const rota = { tecnicos: [{ id: "A", fonteLocalizacao: "gps_rastreame", ...p(-23.301), ...t(`${H}T11:03:09Z`) }] };
    const dia = montarDia(H, rota, new Set(["A"]), {}, {}, [], H, false, true);
    expect(op(rodar([dia]).get("c"))[0].motivos[0]).toContain("último sinal às 08:03");
  });
  it("chamado por telefone não ocupa horário de técnico; se já está na agenda, continua agendado", () => {
    const chamados = [{ id: "tel", contrato: "1", minutosAberto: 900, ...p(-23.3) }, { id: "casa", contrato: "2", minutosAberto: 5, ...p(-23.3) }];
    const calc = (visitas: VisitaMarcada[], semVisita?: Map<string, "telefone" | "rede">) => sugerirVisitas({ chamados, dias: [{ data: H, tecnicos: [tec("A")], visitas }], hoje: H, agora: 540, duracao: 60, semVisita });
    const com = calc([], new Map([["tel", "telefone"]]));
    expect(calc([], new Map([["tel", "rede"]])).get("tel")).toEqual({ tipo: "rede" });
    expect(com.get("tel")).toEqual({ tipo: "telefone" });
    expect(op(com.get("casa"))[0].inicio).toBeLessThan(op(calc([]).get("casa"))[0].inicio);
    expect(calc([os("A", "15:00", -23.3, { contratoId: "1" })], new Map([["tel", "telefone"]])).get("tel")?.tipo).toBe("agendado");
  });
  it("mais perto agora inclui ocupado, mas não ausente nem sem posição", () => {
    const g = (id: string, lat: number, x: Partial<TecnicoDia> = {}) => tec(id, { posicaoAtual: true, ...p(lat), ...x });
    const dia = { data: H, tecnicos: [g("Ausente", -23.3, { ausente: true }), g("SemSinal", -23.3, { posicaoAtual: false }), g("Ocupado", -23.301), g("Livre", -23.35)], visitas: [os("Ocupado", "08:00", -23.301, { status: "Em execução" })] };
    expect(maisPertoAgora(p(-23.3), dia, 540)).toMatchObject({ tecnico: "Ocupado", situacao: "em atendimento, visita das 08:00" });
    expect(maisPertoAgora(p(-23.3), { ...dia, tecnicos: [] }, 540)).toBeNull();
  });
  it("risco de atraso só para quem não chega à próxima visita", () => {
    const risco = (visitas: VisitaMarcada[], agora = 540, x: Partial<TecnicoDia> = {}) => riscosDeAtraso({ data: H, tecnicos: [tec("A", { posicaoAtual: true, ...p(-23.3), ...x })], visitas }, agora);
    expect(risco([os("A", "09:15", -23.4)])[0]).toMatchObject({ tecnico: "A", hora: "09:15", chegada: "09:36", atrasoMin: 21 });
    expect(risco([os("A", "11:00", -23.4)])).toEqual([]); // dá tempo
    expect(risco([os("A", "08:30", -23.301)])).toEqual([]); // já está na casa
    expect(risco([os("A", "07:00", -23.4)])).toEqual([]); // horário já passou por inteiro
    expect(risco([os("A", "09:15", -23.4, { status: "Encerrada" })])).toEqual([]);
    expect(risco([os("A", "09:15", -23.4)], 540, { posicaoAtual: false })).toEqual([]);
    expect(risco([os("A", "08:30", -23.3, { status: "Em execução" }), os("A", "09:30", -23.4)])[0]).toMatchObject({ terminando: "08:30", chegada: "10:06" });
  });
  it("ordena por mais tempo pendente ou mais recentes, sem data no fim", () => {
    const l = [{ id: "s", minutosAberto: null }, { id: "novo", minutosAberto: 5 }, { id: "velho", minutosAberto: 900 }, { id: "meio", minutosAberto: 60 }];
    expect([...l].sort(compararOrdem("antigos")).map((c) => c.id)).toEqual(["velho", "meio", "novo", "s"]);
    expect([...l].sort(compararOrdem("recentes")).map((c) => c.id)).toEqual(["novo", "meio", "velho", "s"]);
  });
});

describe("ordem de serviço do chamado", () => {
  it("quem já teve visita encerrada escolhe horário depois, mesmo sendo mais antigo", () => {
    const chamados = [{ id: "visitado", contrato: "1", minutosAberto: 900, visitaSgp: { aberta: false }, ...p(-23.3) }, { id: "sem", contrato: "2", minutosAberto: 5, ...p(-23.3) }];
    const r = sugerirVisitas({ chamados, dias: [{ data: H, tecnicos: [tec("A")], visitas: [] }], hoje: H, agora: 540, duracao: 60 });
    expect(op(r.get("sem"))[0].inicio).toBeLessThan(op(r.get("visitado"))[0].inicio);
  });
  it("avisa visita aberta e visita já encerrada", () => {
    expect(textoVisitaSgp({ aberta: true, data: "2026-12-29", tecnico: "Enio" })).toBe("Ordem de serviço aberta no SGP para 29/12, com Enio");
    expect(textoVisitaSgp({ aberta: false, data: "2026-12-28", tecnico: null })).toBe("Já teve visita encerrada em 28/12. Confira se ainda precisa de outra.");
    expect(textoVisitaSgp(null)).toBe("");
  });
});
