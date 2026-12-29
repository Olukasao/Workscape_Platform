import { describe, expect, it } from "vitest";
import { ponsAbertas, regioesSemChamado } from "../src/services/quedasAbertas";
import { montarResumoTurno, type DadosTurno } from "../src/services/trocaTurno";
import { agruparPorCausa, textoGrupo } from "../src/modules/visitas/grupos";
import { sugerirVisitas } from "../src/modules/visitas/sugestao";
import { textoAvisoQueda } from "../src/services/avisoQueda";
import type { EstabilidadeResposta, IncidenteRede } from "../src/services/redeOlt";

const AGORA = Date.parse("2026-12-29T17:00:00Z");
const inc = (o: Partial<IncidenteRede>) => ({ id: "1", tipo: "pon_loss", oltId: "", olt: "GPON-OLT-DAS-001", inicio: "2026-12-29T16:10:00Z", descricao: "", totalDispositivos: 40, dispositivosAtivos: 18, pon: "", slotPon: "6/6", cto: "", ...o }) as IncidenteRede;
const onu = (status: string, queda: string, pon = "6"): EstabilidadeResposta => ({ configurada: true, encontrado: true, equipamentos: [{ serie: "", status, olt: "GPON-OLT-DAS-001", slot: "6", pon, rxOnu: null, rxOlt: null, sinal: "sem_leitura", quedas24h: 1, quedas7d: 1, ultimas: [queda] }] });

describe("quedas abertas", () => {
  it("junta OLT Cloud e Zabbix sem repetir a PON, e descarta ruído", () => {
    const l = ponsAbertas([inc({}), inc({ id: "2" }), inc({ slotPon: "1/1", dispositivosAtivos: 1 }), inc({ slotPon: "1/2", inicio: "2026-12-01T00:00:00Z" }), inc({ tipo: "cto_loss", slotPon: "1/3" })],
      [{ tipo: "fora", olt: "GPON-OLT-DAS-001", slot: "6", pon: "6", desde: "2026-12-29T16:00:00Z", clientes: 20 }, { tipo: "erros", olt: "GPON-OLT-MRT-001", slot: "2", pon: "2", desde: "2026-12-29T16:00:00Z" }], AGORA);
    expect(l).toEqual([{ olt: "GPON-OLT-DAS-001", regiao: "DAS", slotPon: "6/6", desde: "2026-12-29T16:00:00Z", clientes: 18, energia: false }]);
  });
  it("sem chamado: só região sem nenhum massivo, fora há mais de 5 min e que não seja falta de luz", () => {
    const abertas = ponsAbertas([inc({}), inc({ olt: "GPON-OLT-MRT-001" }), inc({ olt: "GPON-OLT-PV-001", tipo: "pon_no_power" }), inc({ olt: "GPON-OLT-LRJ-001", inicio: "2026-12-29T16:58:00Z" }), inc({ olt: "GPON-OLT-SRP-001", dispositivosAtivos: null })], [], AGORA);
    const m = { total: 1, regioes: [{ nome: "DAS", total: 1 }] };
    expect(regioesSemChamado(m, abertas, AGORA).map((x) => x.regiao)).toEqual(["MRT"]);
    expect(regioesSemChamado(null, abertas, AGORA)).toEqual([]);
  });
});
describe("chamados da mesma queda", () => {
  it("exige mesma PON, todos fora agora e queda no mesmo momento", () => {
    const t = "2026-12-29T15:10:24.000Z";
    const g = agruparPorCausa([{ id: "a", onu: onu("LOSS", t) }, { id: "b", onu: onu("LOSS", "2026-12-29T15:12:00.000Z") }, { id: "c", onu: onu("Online", t) }, { id: "d", onu: onu("LOSS", "2026-12-19T12:39:00.000Z") }, { id: "e", onu: onu("LOSS", t, "7") }, { id: "f", onu: undefined }]);
    expect(g.map((x) => x.ids)).toEqual([["a", "b"]]);
    expect(textoGrupo(g[0])).toContain("PON 6/6 de GPON-OLT-DAS-001, caíram juntos em 29/12 12:10");
  });
  const casa = { latitude: -23.3, longitude: -46.7 };
  const dia = (visitas: object[] = []) => ({ data: "2026-12-29", tecnicos: [{ id: "Alan", ausente: false, posicaoAtual: false, turno: null, latitude: null, longitude: null }], visitas }) as never;
  const base = { hoje: "2026-12-29", agora: 480, duracao: 60, grupos: [["a", "b"]] };
  const ch = [{ id: "a", contrato: "1", minutosAberto: 50 }, { id: "b", contrato: "2", minutosAberto: 40, ...casa }, { id: "c", contrato: "3", minutosAberto: 10, ...casa }];
  it("um técnico só, com quem dá para localizar na frente, e o horário não é ocupado duas vezes", () => {
    const r = sugerirVisitas({ ...base, chamados: ch, dias: [dia()] });
    expect(r.get("a")).toEqual({ tipo: "junto", com: "b" });
    expect(r.get("b")!.tipo).toBe("sugestao");
    const semGrupo = sugerirVisitas({ ...base, grupos: [], chamados: ch.map((x) => ({ ...x, ...casa })), dias: [dia()] });
    const inicio = (m: typeof r) => { const x = m.get("c")!; return x.tipo === "sugestao" ? x.opcoes[0].inicio : -1; };
    expect(inicio(r)).toBeLessThan(inicio(semGrupo));
  });
  it("se um deles já está na agenda, os outros vão com ele", () => {
    const r = sugerirVisitas({ ...base, chamados: ch, dias: [dia([{ id: "v", contratoId: "1", tecnico: "Alan", hora: "14:00", ...casa }])] });
    expect(r.get("a")!.tipo).toBe("agendado");
    expect(r.get("b")).toEqual({ tipo: "junto", com: "a" });
  });
  it("problema na rede continua sem técnico para ninguém do grupo", () => {
    const r = sugerirVisitas({ ...base, chamados: ch, dias: [dia()], semVisita: new Map([["a", "rede"], ["b", "rede"]]) });
    expect([r.get("a")!.tipo, r.get("b")!.tipo]).toEqual(["rede", "rede"]);
  });
});
describe("aviso de queda na ficha", () => {
  it("só afirma que atingiu o cliente quando ele está fora", () => {
    const a = { local: "Centro", desde: "2026-12-29T16:10:00Z", clientes: 18, causa: "energia" as const };
    expect(textoAvisoQueda({ ...a, cliente: "fora" }, AGORA)).toEqual({ titulo: "Queda em Centro desde 13:10, 18 clientes fora.", texto: "Este cliente está entre os afetados. Provável falta de energia. Confira se já existe massivo antes de abrir outro chamado." });
    expect(textoAvisoQueda({ ...a, cliente: "online" }, AGORA).texto).toContain("está online");
    expect(textoAvisoQueda({ ...a, desde: "2026-12-27T22:10:00Z", cliente: "desconhecido" }, AGORA).titulo).toContain("desde 27/12 às 19:10");
  });
});
describe("troca de turno", () => {
  const vazio: DadosTurno = { agora: AGORA, massivos: null, semChamado: [], pons: null, quedas: null, pops: null, atrasos: null, chamados: null };
  it("o que não deu para ler aparece como tal, nunca como normal", () => {
    expect(montarResumoTurno(vazio).match(/não foi possível ler agora/g)).toHaveLength(6);
    expect(montarResumoTurno(vazio)).not.toMatch(/nenhum|normal/);
  });
  it("mostra os mais antigos primeiro, sem nome de cliente", () => {
    const t = montarResumoTurno({ ...vazio, chamados: [{ contrato: "10", fila: "Offline", minutosAberto: 5, endereco: {} }, { contrato: "20", fila: "Atenuação", minutosAberto: 900, tempoAbertoLabel: "15 h", endereco: { bairro: "Serpa" }, cliente: "FULANO" } as never] });
    expect(t).toContain("2 abertos. Mais antigos\n- Contrato 20, Atenuação, Serpa, 15 h\n- Contrato 10");
    expect(t).not.toContain("FULANO");
  });
});
