import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../services/api";

/**
 * Número de publicações novas do Acervo (de outras pessoas) desde a última vez que a pessoa abriu a aba.
 * O "visto" fica guardado neste computador; na primeira vez ele parte da última publicação existente,
 * para ninguém ver um monte de "novas" que já estavam lá.
 */
export function useAcervoNovos(ativo: boolean, naAba: boolean, usuarioId?: number | string) {
  const chave = `acervo:visto:${usuarioId ?? "x"}`;
  const [visto, setVisto] = useState<number | null>(() => {
    const v = localStorage.getItem(chave);
    return v === null ? null : Number(v) || 0;
  });
  const q = useQuery({
    queryKey: ["acervo", "novos", visto ?? "inicio"],
    queryFn: async () => (await api.get<{ ultimoId: number; novos: number }>("/acervo/novos", { params: { desde: visto ?? 0 } })).data,
    enabled: ativo && usuarioId != null,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    staleTime: 20_000,
    retry: false,
  });
  const ultimo = q.data?.ultimoId;

  useEffect(() => {
    if (ultimo == null) return;
    // 1ª vez neste computador, ou a pessoa está na aba: tudo o que existe agora conta como visto
    if (visto === null || naAba) {
      if (visto !== ultimo) { localStorage.setItem(chave, String(ultimo)); setVisto(ultimo); }
    }
  }, [ultimo, naAba, visto, chave]);

  return naAba || visto === null ? 0 : q.data?.novos ?? 0;
}
