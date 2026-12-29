// Sugestão de visita: para cada chamado de suporte aberto, qual técnico e horário dão menos deslocamento.
// Só contas (sem rede e sem tela). É orientação: nada aqui agenda ou altera o SGP.
export interface Ponto { latitude?: number | null; longitude?: number | null }
export interface ChamadoAberto extends Ponto { visitaSgp?: { aberta: boolean } | null; id: string; contrato?: string | null; minutosAberto?: number | null; status?: string }
export interface VisitaMarcada extends Ponto { id: string; contratoId?: string; tecnico: string; hora: string; motivo?: string; status?: string; cliente?: string }
export interface TecnicoDia extends Ponto {
  id: string;
  ausente: boolean;
  /** Posição do rastreador que serve de ponto de partida: sinal recente, ou carro desligado com a última posição de hoje. */
  posicaoAtual: boolean;
  /** Carro desligado: hora do último sinal ("08:03"). O rastreador quase não envia com o carro desligado. */
  paradoDesde?: string;
  /** Turno da semana, em minutos do dia; null = sem turno cadastrado. */
  turno: { inicio: number; fim: number } | null;
  almoco?: { inicio: number; fim: number } | null;
  /** Observação que acompanha a sugestão (ex.: folga marcada). */
  aviso?: string;
}
export interface DiaAgenda { data: string; tecnicos: TecnicoDia[]; visitas: VisitaMarcada[] }
export interface Opcao {
  tecnico: string;
  data: string;
  inicio: number;
  fim: number;
  /** Minutos de deslocamento que a visita acrescenta ao dia do técnico; null = não dá para saber de onde ele sai. */
  desvioMin: number | null;
  /** Distância em linha reta até a parada mais próxima (visita vizinha ou posição do técnico). */
  distanciaKm: number | null;
  visitasNoDia: number;
  motivos: string[];
}
export type Resultado =
  | { tipo: "sugestao"; opcoes: Opcao[] }
  | { tipo: "agendado"; tecnico: string; data: string; hora: string }
  | { tipo: "sem_local" }
  | { tipo: "telefone" }
  | { tipo: "rede" }
  /** Mesma queda de outro chamado: vai o técnico daquele, sem ocupar mais um horário. */
  | { tipo: "junto"; com: string }
  | { tipo: "longe"; km: number }
  | { tipo: "sem_vaga" };

export const TURNO_PADRAO = { inicio: 8 * 60, fim: 17 * 60 + 50 };
const VELOCIDADE_KMH = 28; // a mesma do Coordenador de Rota
const FATOR_RUA = 1.3; // linha reta -> rua
const MARGEM_MIN = 5; // estacionar e localizar a casa
const PASSO_MIN = 30;
const LONGE_KM = 60; // coordenada além disso é quase sempre cadastro errado
const DESVIO_DESCONHECIDO = 25;

export const minutos = (hora?: string | null): number | null => {
  const m = /^(\d{1,2}):(\d{2})/.exec(hora || "");
  return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null;
};
export const horario = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
const ok = (p?: Ponto | null): p is { latitude: number; longitude: number } =>
  !!p && Number.isFinite(p.latitude) && Number.isFinite(p.longitude) && !!p.latitude && !!p.longitude;
export function distancia(a?: Ponto | null, b?: Ponto | null): number | null {
  if (!ok(a) || !ok(b)) return null;
  const r = Math.PI / 180, dLat = (b.latitude - a.latitude) * r, dLng = (b.longitude - a.longitude) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * r) * Math.cos(b.latitude * r) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
const viagem = (km: number | null) => (km === null ? null : Math.round((km * FATOR_RUA * 60) / VELOCIDADE_KMH) + MARGEM_MIN);
const encerrada = (v: VisitaMarcada) => /encerrad|finaliz|cancelad/i.test(v.status || "");
const emExecucao = (v: VisitaMarcada) => /execu/i.test(v.status || "");
// Instalação e ativação ocupam mais tempo que um reparo.
const duracaoDe = (v: VisitaMarcada) => (/instala|ativa[cç]|mudan[cç]a|backbone/i.test(v.motivo || "") ? 120 : 60);
const km = (n: number) => `${n.toFixed(1).replace(".", ",")} km`;

type Bloco = Ponto & { inicio: number; fim: number; rotulo: string; visita: boolean };

function blocosDoDia(t: TecnicoDia, visitas: VisitaMarcada[], agora: number | null): Bloco[] {
  const blocos: Bloco[] = visitas.filter((v) => v.tecnico === t.id && !encerrada(v)).flatMap((v) => {
    const inicio = minutos(v.hora);
    if (inicio === null) return [];
    let fim = inicio + duracaoDe(v);
    // Em execução, ou atrasada e ainda aberta: o técnico só fica livre depois de terminar.
    if (agora !== null && emExecucao(v)) fim = Math.max(fim, agora + 30);
    else if (agora !== null && fim <= agora) fim = agora + duracaoDe(v);
    return [{ latitude: v.latitude, longitude: v.longitude, inicio, fim, rotulo: `da visita das ${horario(inicio)}`, visita: true }];
  });
  if (t.almoco) blocos.push({ ...t.almoco, rotulo: "", visita: false });
  return blocos.sort((a, b) => a.inicio - b.inicio);
}

function melhorHorario(casa: Ponto, t: TecnicoDia, dia: DiaAgenda, blocos: Bloco[], agora: number | null, duracao: number): (Opcao & { custo: number }) | null {
  if (t.ausente) return null;
  const turno = t.turno || TURNO_PADRAO;
  const paradas = blocos.filter((b) => b.visita);
  const partida = agora !== null && t.posicaoAtual && ok(t) ? t : null;
  const primeiro = Math.ceil(Math.max(turno.inicio, agora === null ? 0 : agora + 30) / PASSO_MIN) * PASSO_MIN;
  let melhor: (Opcao & { custo: number }) | null = null;
  for (let inicio = primeiro; inicio + duracao <= turno.fim; inicio += PASSO_MIN) {
    const fim = inicio + duracao;
    if (blocos.some((b) => b.inicio < fim && b.fim > inicio)) continue;
    const antes = paradas.filter((b) => b.fim <= inicio).at(-1), depois = paradas.find((b) => b.inicio >= fim);
    const dAntes = distancia(antes ?? partida, casa), dDepois = distancia(casa, depois);
    const vAntes = viagem(dAntes), vDepois = viagem(dDepois);
    if (antes && antes.fim + (vAntes ?? DESVIO_DESCONHECIDO) > inicio) continue;
    if (!antes && partida && agora !== null && agora + (vAntes ?? 0) > inicio) continue;
    if (depois && fim + (vDepois ?? DESVIO_DESCONHECIDO) > depois.inicio) continue;
    const direto = viagem(distancia(antes ?? partida, depois)) ?? 0;
    const desvio = vAntes === null && vDepois === null ? null : Math.max(0, (vAntes ?? 0) + (vDepois ?? 0) - (vAntes !== null && vDepois !== null ? direto : 0));
    // Menos deslocamento vale mais; depois, atender antes e não sobrecarregar quem já tem muita visita.
    const custo = (desvio ?? DESVIO_DESCONHECIDO) + (inicio - primeiro) / 20 + paradas.length * 3;
    if (melhor && melhor.custo <= custo) continue;
    const motivos: string[] = [];
    const perto = dAntes !== null && (dDepois === null || dAntes <= dDepois);
    const distanciaKm = perto ? dAntes : dDepois;
    if (distanciaKm !== null) motivos.push(perto && !antes ? (t.paradoDesde ? `Carro parado a ${km(distanciaKm)}, último sinal às ${t.paradoDesde}` : `Técnico está a ${km(distanciaKm)} agora`) : `A ${km(distanciaKm)} ${(perto ? antes : depois)!.rotulo}`);
    else motivos.push(paradas.length ? "Visitas vizinhas sem localização" : "Dia livre, ponto de partida não conhecido");
    motivos.push(depois ? `Termina antes ${depois.rotulo}` : antes ? `Livre depois ${antes.rotulo}` : "Sem outra visita marcada");
    if (!t.turno) motivos.push("Turno não cadastrado, usei 08:00 às 17:50");
    if (t.aviso) motivos.push(t.aviso);
    melhor = { tecnico: t.id, data: dia.data, inicio, fim, desvioMin: desvio, distanciaKm, visitasNoDia: paradas.length, motivos, custo };
  }
  return melhor;
}

export type Ordem = "antigos" | "recentes";
/** Ordem da lista na tela. Chamado sem data de abertura fica sempre no fim. */
export const compararOrdem = (ordem: Ordem) => (a: ChamadoAberto, b: ChamadoAberto) => {
  const x = a.minutosAberto ?? null, y = b.minutosAberto ?? null;
  if (x === null || y === null) return Number(x === null) - Number(y === null);
  return ordem === "recentes" ? x - y : y - x;
};

/**
 * Distribui os chamados: primeiro os abertos, depois os pendentes, os que alguém já está atendendo e os que já tiveram visita encerrada, sempre do mais antigo para o mais novo. A primeira opção de cada um fica reservada para os seguintes,
 * então duas casas nunca recebem o mesmo técnico no mesmo horário.
 */
export function sugerirVisitas(o: { chamados: ChamadoAberto[]; dias: DiaAgenda[]; hoje: string; agora: number; duracao: number; semVisita?: ReadonlyMap<string, "telefone" | "rede">; grupos?: string[][] }): Map<string, Resultado> {
  const resposta = new Map<string, Resultado>();
  const agoraDe = (d: DiaAgenda) => (d.data === o.hoje ? o.agora : null);
  const agenda = new Map(o.dias.flatMap((d) => d.tecnicos.map((t) => [`${d.data}|${t.id}`, blocosDoDia(t, d.visitas, agoraDe(d))] as const)));
  const referencias = o.dias.flatMap((d) => [...d.visitas, ...d.tecnicos]).filter(ok);
  const pendente = (c: ChamadoAberto) => (/pendente|execu/i.test(c.status || "") || c.visitaSgp?.aberta === false ? 1 : 0);
  const naOrdem = [...o.chamados].sort((a, b) => pendente(a) - pendente(b) || (b.minutosAberto ?? 0) - (a.minutosAberto ?? 0));
  const marcadaDe = (c: ChamadoAberto) => (c.contrato ? o.dias.flatMap((d) => d.visitas.filter((v) => !encerrada(v) && String(v.contratoId || "") === String(c.contrato)).map((v) => ({ d, v })))[0] : undefined);
  // Quem representa cada grupo: o que já tem visita marcada; senão, o primeiro da ordem que dá para localizar.
  const lider = new Map<string, string>();
  for (const ids of o.grupos ?? []) {
    const membros = naOrdem.filter((c) => ids.includes(c.id) && (marcadaDe(c) || !o.semVisita?.has(c.id)));
    const principal = membros.find(marcadaDe) ?? membros.find(ok) ?? membros[0];
    if (principal) for (const c of membros) lider.set(c.id, principal.id);
  }
  for (const c of naOrdem) {
    const marcada = marcadaDe(c);
    if (marcada) { resposta.set(c.id, { tipo: "agendado", tecnico: marcada.v.tecnico, data: marcada.d.data, hora: marcada.v.hora.slice(0, 5) }); continue; }
    // Não ocupa horário de técnico.
    const semVisita = o.semVisita?.get(c.id);
    if (semVisita) { resposta.set(c.id, { tipo: semVisita }); continue; }
    const com = lider.get(c.id);
    if (com && com !== c.id) { resposta.set(c.id, { tipo: "junto", com }); continue; }
    if (!ok(c)) { resposta.set(c.id, { tipo: "sem_local" }); continue; }
    const maisPerto = referencias.length ? Math.min(...referencias.map((r) => distancia(r, c)!)) : 0;
    if (maisPerto > LONGE_KM) { resposta.set(c.id, { tipo: "longe", km: Math.round(maisPerto) }); continue; }
    const porTecnico = new Map<string, Opcao & { custo: number }>();
    o.dias.forEach((d, i) => d.tecnicos.forEach((t) => {
      const op = melhorHorario(c, t, d, agenda.get(`${d.data}|${t.id}`)!, agoraDe(d), o.duracao);
      if (!op) return;
      op.custo += i * 25; // esperar mais um dia só compensa se poupar bastante deslocamento
      const atual = porTecnico.get(t.id);
      if (!atual || op.custo < atual.custo) porTecnico.set(t.id, op);
    }));
    const opcoes = [...porTecnico.values()].sort((a, b) => a.custo - b.custo).slice(0, 3);
    if (!opcoes.length) { resposta.set(c.id, { tipo: "sem_vaga" }); continue; }
    const { tecnico, data, inicio, fim } = opcoes[0];
    const blocos = agenda.get(`${data}|${tecnico}`)!;
    blocos.push({ latitude: c.latitude, longitude: c.longitude, inicio, fim, rotulo: `da visita sugerida das ${horario(inicio)}`, visita: true });
    blocos.sort((a, b) => a.inicio - b.inicio);
    resposta.set(c.id, { tipo: "sugestao", opcoes: opcoes.map(({ custo: _c, ...op }) => op) });
  }
  return resposta;
}

const abertasDe = (t: TecnicoDia, visitas: VisitaMarcada[]) =>
  visitas.filter((v) => v.tecnico === t.id && !encerrada(v)).flatMap((v) => { const m = minutos(v.hora); return m === null ? [] : [{ v, inicio: m }]; }).sort((a, b) => a.inicio - b.inicio);

export interface CarroPerto { tecnico: string; km: number; paradoDesde?: string; situacao: string }
/** Técnico com carro mais próximo da casa neste momento, mesmo ocupado. */
export function maisPertoAgora(casa: Ponto, dia: DiaAgenda, agora: number): CarroPerto | null {
  let melhor: { t: TecnicoDia; km: number } | null = null;
  for (const t of dia.tecnicos) {
    const d = t.ausente || !t.posicaoAtual ? null : distancia(t, casa);
    if (d !== null && (!melhor || d < melhor.km)) melhor = { t, km: d };
  }
  if (!melhor) return null;
  const abertas = abertasDe(melhor.t, dia.visitas);
  const fazendo = abertas.find((x) => emExecucao(x.v)), proxima = abertas.find((x) => x.inicio >= agora), aberta = abertas.at(-1);
  const situacao = fazendo ? `em atendimento, visita das ${horario(fazendo.inicio)}`
    : proxima ? `próxima visita às ${horario(proxima.inicio)}`
      : aberta ? `visita das ${horario(aberta.inicio)} ainda aberta` : "sem visita aberta hoje";
  return { tecnico: melhor.t.id, km: melhor.km, paradoDesde: melhor.t.paradoDesde, situacao };
}

export interface Atraso { tecnico: string; visita: VisitaMarcada; hora: string; km: number; chegada: string; atrasoMin: number; paradoDesde?: string; terminando?: string }
const TOLERANCIA_ATRASO = 10;
const NA_CASA_KM = 0.3;
/**
 * Quem não chega a tempo na próxima visita de hoje, saindo agora de onde o carro está. Se há visita em execução, conta a saída pelo fim previsto dela.
 * Visita cujo horário já passou por inteiro é ignorada: quase sempre foi feita e ainda não foi encerrada.
 */
export function riscosDeAtraso(dia: DiaAgenda, agora: number): Atraso[] {
  return dia.tecnicos.flatMap((t): Atraso[] => {
    if (t.ausente || !t.posicaoAtual) return [];
    const abertas = abertasDe(t, dia.visitas);
    const fazendo = abertas.find((x) => emExecucao(x.v));
    const proxima = abertas.find((x) => !emExecucao(x.v) && x.inicio + duracaoDe(x.v) > agora);
    const d = proxima ? distancia(t, proxima.v) : null;
    if (!proxima || d === null || d <= NA_CASA_KM) return [];
    const saida = fazendo ? Math.max(agora, fazendo.inicio + duracaoDe(fazendo.v)) : agora;
    const chegada = saida + viagem(d)!, atrasoMin = chegada - proxima.inicio;
    if (atrasoMin <= TOLERANCIA_ATRASO) return [];
    return [{ tecnico: t.id, visita: proxima.v, hora: horario(proxima.inicio), km: d, chegada: horario(chegada), atrasoMin, paradoDesde: t.paradoDesde, terminando: fazendo && horario(fazendo.inicio) }];
  }).sort((a, b) => b.atrasoMin - a.atrasoMin);
}
