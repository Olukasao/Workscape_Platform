import { useQuery } from "@tanstack/react-query";
import { api } from "../../services/api";

export interface Ponto { label: string; value: number }
export interface SessaoWifi {
  id: number; at: string; authorizedAt: string | null; status: string; ssid: string; antenna: string;
  device: string; person: string; marketingOptIn: boolean; visitNumber: number;
}
export interface DetalheWifi {
  generatedAt: string; emCache?: boolean; timezone: string; range: { from: string; to: string };
  totals: {
    sessions: number; authorized: number; notAuthorized: number; uniquePeople: number; uniqueDevices: number; newPeople: number; returningPeople: number;
    sessionsToday: number; sessions7d: number; sessions30d: number; sessionsAllTime: number; peopleAllTime: number; marketingOptIn: number; averagePerDay: number; activeDays: number;
  };
  peakHour: { hour: number; sessions: number } | null;
  peakDay: { day: string; sessions: number } | null;
  firstSessionAt: string | null; lastSessionAt: string | null;
  byDay: Array<{ day: string; sessions: number; authorized: number; people: number }>;
  byHour: Ponto[]; byWeekday: Ponto[]; heatmap: number[][];
  byAntenna: Ponto[]; bySsid: Ponto[]; byStatus: Ponto[]; visitsPerPerson: Ponto[];
  sessions: SessaoWifi[]; truncated: boolean;
  /** Toques nos botões dos anúncios da tela de espera (Instagram, Site...). Ausente se o site ainda não tem a contagem. */
  cliquesAnuncios?: CliquesAnuncios;
}
export interface CliquesAnuncios {
  total: number;
  porMarca: Array<{ brand: string; total: number; tipos: Record<string, number> }>;
  porTipo: Record<string, number>;
  porDia: Array<{ dia: string; total: number }>;
}
export type Periodo = "today" | "7d" | "30d" | "90d" | "custom";

/** Os dados vêm do chat interno (que guarda o token do site e só entrega a quem tem a área Marketing). */
export function useDetalheWifi(periodo: Periodo, de: string, ate: string) {
  return useQuery({
    queryKey: ["roteador-publico", periodo, periodo === "custom" ? de : "", periodo === "custom" ? ate : ""],
    queryFn: async () => (await api.get<DetalheWifi>("/marketing/wifi/detalhe", { params: { periodo, ...(periodo === "custom" ? { de, ate } : {}) } })).data,
    enabled: periodo !== "custom" || (!!de && !!ate && de <= ate),
    refetchInterval: 60_000,
    staleTime: 30_000,
    retry: false,
  });
}

export interface LeadOferta { id: string; name: string; email: string; phone: string; consentAt: string; registeredAt: string; ssid: string; visits: number; lastAccessAt: string | null }
export interface Ofertas { generatedAt: string; total: number; items: LeadOferta[] }

/** Quem aceitou promoções e ofertas no Wi-Fi público (nome, e-mail e telefone; o chat só entrega a quem tem a área Marketing). */
export function useOfertasWifi(ativo: boolean) {
  return useQuery({
    queryKey: ["roteador-publico", "ofertas"],
    queryFn: async () => (await api.get<Ofertas>("/marketing/wifi/ofertas")).data,
    enabled: ativo,
    refetchInterval: 60_000,
    staleTime: 30_000,
    retry: false,
  });
}
