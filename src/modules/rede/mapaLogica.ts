import type { CtoTupla, PontoMapa } from "../../services/redeOlt";

/** Distância em metros entre dois pontos (haversine). */
export function distanciaM(a: [number, number], b: [number, number]): number {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (b[0] - a[0]) * rad, dLng = (b[1] - a[1]) * rad;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

export interface CtoProxima { idx: number; cto: CtoTupla; metros: number }

/** As `n` CTOs ativas mais próximas de um ponto (projetadas ficam de fora: ainda não existem na rua). */
export function ctosMaisProximas(ctos: CtoTupla[], ponto: [number, number], n = 3, incluirProjetadas = false): CtoProxima[] {
  const r: CtoProxima[] = [];
  ctos.forEach((cto, idx) => {
    if (!incluirProjetadas && cto[5] === 1) return;
    // Descarte barato antes da conta cheia: 0,02 grau é ~2 km.
    if (Math.abs(cto[0] - ponto[0]) > 0.02 || Math.abs(cto[1] - ponto[1]) > 0.02) return;
    r.push({ idx, cto, metros: distanciaM(ponto, [cto[0], cto[1]]) });
  });
  return r.sort((a, b) => a.metros - b.metros).slice(0, n);
}

/** Grade de ~1,1 km para achar a CTO mais próxima de milhares de clientes sem comparar tudo com tudo. */
export function montarGrade(ctos: CtoTupla[]) {
  const g = new Map<string, number[]>();
  ctos.forEach((c, i) => {
    if (c[5] === 1) return;
    const k = `${Math.floor(c[0] * 90)}|${Math.floor(c[1] * 90)}`;
    (g.get(k) ?? g.set(k, []).get(k)!).push(i);
  });
  return g;
}

/** CTO ativa mais próxima (até `maxM`), usando a grade. */
export function ctoMaisProxima(ctos: CtoTupla[], grade: Map<string, number[]>, ponto: [number, number], maxM = 400): CtoProxima | null {
  const cx = Math.floor(ponto[0] * 90), cy = Math.floor(ponto[1] * 90);
  let melhor: CtoProxima | null = null;
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      for (const i of grade.get(`${cx + dx}|${cy + dy}`) ?? []) {
        const m = distanciaM(ponto, [ctos[i][0], ctos[i][1]]);
        if (m <= maxM && (!melhor || m < melhor.metros)) melhor = { idx: i, cto: ctos[i], metros: m };
      }
    }
  }
  return melhor;
}

/** Quantos clientes da base estão a até `raio` metros de uma CTO (indício de quantas portas já estão em uso). */
export function clientesPerto(pontos: PontoMapa[], centro: [number, number], raio = 120): number {
  let n = 0;
  for (const p of pontos) if (Math.abs(p[0] - centro[0]) < 0.003 && Math.abs(p[1] - centro[1]) < 0.003 && distanciaM(centro, [p[0], p[1]]) <= raio) n += 1;
  return n;
}

export interface FiltroRede { olt: string; pon: string; bairro: string }
export const SEM_FILTRO: FiltroRede = { olt: "", pon: "", bairro: "" };

/** "OLT|slot/pon" -> partes. */
export function partesPon(v: string): { olt: string; pon: string } {
  const i = v.lastIndexOf("|");
  return i < 0 ? { olt: v, pon: "" } : { olt: v.slice(0, i), pon: v.slice(i + 1) };
}

/** O ponto passa nos filtros de OLT, PON e bairro? */
export function passaNoFiltro(p: PontoMapa, f: FiltroRede, pons: string[], bairros: string[]): boolean {
  if (f.olt || f.pon) {
    const par = pons[p[6] ?? -1];
    if (!par) return false;
    const { olt, pon } = partesPon(par);
    if (f.olt && olt !== f.olt) return false;
    if (f.pon && pon !== f.pon) return false;
  }
  if (f.bairro && bairros[p[7] ?? -1] !== f.bairro) return false;
  return true;
}

export interface VisitaMapa { id: string; lat: number; lng: number; tecnico: string; cliente: string; hora: string; turno: string; status: string; bairro: string; endereco: string }

const DIA_VALIDO = (v: unknown) => typeof v === "number" && Number.isFinite(v);

/** OS da agenda com coordenada dentro do Brasil -> alfinete. As sem coordenada são contadas à parte. */
export function visitasDoDia(ordens: Array<Record<string, unknown>>): { visitas: VisitaMapa[]; semLocal: number } {
  const visitas: VisitaMapa[] = [];
  let semLocal = 0;
  for (const o of ordens) {
    const lat = Number(o.latitude), lng = Number(o.longitude);
    if (!DIA_VALIDO(lat) || !DIA_VALIDO(lng) || (!lat && !lng) || lat < -34 || lat > 6 || lng < -74 || lng > -34) {
      semLocal += 1;
      continue;
    }
    visitas.push({
      id: String(o.id ?? o.idOrdemServico ?? `${lat},${lng},${visitas.length}`),
      lat, lng,
      tecnico: String(o.tecnico || "Sem técnico"),
      cliente: String(o.cliente ?? ""),
      hora: String(o.hora ?? ""),
      turno: String(o.turnoHorario ?? ""),
      status: String(o.status ?? ""),
      bairro: String(o.bairro ?? ""),
      endereco: String(o.enderecoCompleto ?? ""),
    });
  }
  return { visitas, semLocal };
}

export const CORES_TECNICO = ["#2f6bff", "#f97316", "#10b981", "#e11d48", "#8b5cf6", "#0ea5e9", "#eab308", "#14b8a6", "#d946ef", "#64748b"];
/** Cor estável por técnico (ordem alfabética), para não trocar quando alguém filtra. */
export function coresDosTecnicos(visitas: VisitaMapa[]): Map<string, string> {
  const nomes = [...new Set(visitas.map((v) => v.tecnico))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  return new Map(nomes.map((n, i) => [n, CORES_TECNICO[i % CORES_TECNICO.length]]));
}
