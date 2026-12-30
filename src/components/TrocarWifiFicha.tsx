import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronUp, KeyRound } from "lucide-react";
import { api } from "../services/api";
import { TrocaWifi } from "../modules/roteador/TrocaWifi";

/**
 * Ficha do cliente > "Trocar senha do Wi-Fi": a mesma troca da tela Roteador do cliente (mesma fila, confirmação, registro e aviso
 * ao cliente). Só aparece para quem tem a área Roteador do cliente; o servidor confere de novo. O roteador só é lido ao abrir.
 */
export default function TrocarWifiFicha({ contrato, nome }: { contrato: string; nome: string }) {
  const [aberto, setAberto] = useState(false);
  const liberado = useQuery({
    queryKey: ["ficha-modulos"], staleTime: 5 * 60_000, retry: 1,
    queryFn: async () => (await api.get<{ modulos: string[] | null }>("/me/funcoes")).data.modulos?.includes("roteador") ?? false,
  });
  if (!liberado.data) return null;
  return (
    <div className={`fc-wifi${aberto ? " aberto" : ""}`}>
      <button type="button" className="fc-enviar-abrir" aria-expanded={aberto}
        onClick={() => { if (!aberto) void window.desktop?.fichaManter?.().catch(() => undefined); setAberto(!aberto); }}>
        {aberto ? <ChevronUp size={14} aria-hidden="true" /> : <KeyRound size={14} aria-hidden="true" />} {aberto ? "Fechar troca do Wi-Fi" : "Trocar senha do Wi-Fi"}
      </button>
      {aberto ? <TrocaWifi contrato={contrato} nome={nome} naFicha /> : null}
    </div>
  );
}
