import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, CircleAlert, CircleCheck, Info, LoaderCircle, TriangleAlert } from "lucide-react";
import { api, errorMessage } from "../services/api";
import { Button } from "./ui/button";

export interface Achado { id: string; categoria: string; gravidade: "ok" | "info" | "atencao" | "critico"; titulo: string; detalhe: string }
export interface Risco { contrato?: string; nome?: string; pontos: number; nivel: "baixo" | "medio" | "alto"; motivos: string[]; frentes: string[] }
interface Diagnostico {
  contrato: string; nome: string; plano: string; frase: string; acao: string; nivel: "ok" | "info" | "atencao" | "critico";
  achados: Achado[]; risco: Risco; fontes: { olt: string; roteador: string };
}

const ROTULO_ROTEADOR: Record<string, string> = {
  ok: "Roteador consultado", nao_consultado: "Roteador não consultado", agente_offline: "Roteador indisponível agora",
  inacessivel: "Roteador não respondeu", nao_suportado: "Roteador de modelo não suportado",
};

const Icone = ({ g }: { g: Achado["gravidade"] }) =>
  g === "critico" ? <CircleAlert size={15} aria-hidden="true" /> : g === "atencao" ? <TriangleAlert size={15} aria-hidden="true" /> : g === "ok" ? <CircleCheck size={15} aria-hidden="true" /> : <Info size={15} aria-hidden="true" />;

/** Selo de risco de cancelamento no cartão: só aparece quando o risco é médio ou alto. */
export function SeloRisco({ contrato }: { contrato: string }) {
  const q = useQuery({
    queryKey: ["cliente", "risco", contrato],
    enabled: !!contrato,
    staleTime: 10 * 60_000,
    retry: 0,
    queryFn: async () => (await api.get<Risco>(`/clientes/ligacao/risco/contrato/${encodeURIComponent(contrato)}`, { timeout: 30000 })).data,
  });
  const r = q.data;
  if (!r || r.nivel === "baixo") return null;
  return (
    <p className={`fc-atencao fc-risco ${r.nivel}`} role="status" title={`Pontuação ${r.pontos} de 100`}>
      <strong>Risco {r.nivel === "alto" ? "alto" : "médio"} de cancelamento:</strong> {r.motivos.join(", ")}.
    </p>
  );
}

/** Botão "Diagnosticar cliente": junta sinal, quedas, fatura, chamados e roteador numa frase com a ação sugerida. */
export default function DiagnosticoCliente({ contrato }: { contrato: string }) {
  const [rodando, setRodando] = useState(false);
  const [dados, setDados] = useState<Diagnostico | null>(null);
  const [lendoRoteador, setLendoRoteador] = useState(false);
  const [erro, setErro] = useState("");
  const diagnosticar = async () => {
    setRodando(true); setErro(""); setDados(null);
    try {
      // 1ª chamada rápida (OLT, SGP); a leitura do roteador demora mais e entra depois, sem travar a frase.
      const base = (await api.get<Diagnostico>(`/clientes/ligacao/diagnostico/${encodeURIComponent(contrato)}`, { timeout: 40000 })).data;
      setDados(base); setRodando(false); setLendoRoteador(true);
      try { setDados((await api.get<Diagnostico>(`/clientes/ligacao/diagnostico/${encodeURIComponent(contrato)}`, { params: { roteador: 1 }, timeout: 45000 })).data); } catch { /* fica sem roteador */ }
    } catch (e) { setErro(errorMessage(e)); }
    finally { setRodando(false); setLendoRoteador(false); }
  };
  return (
    <section className="fc-diagnostico" aria-label="Diagnóstico do cliente">
      <Button type="button" size="sm" variant="outline" onClick={() => void diagnosticar()} disabled={rodando}>
        {rodando ? <LoaderCircle size={14} className="animate-spin" aria-hidden="true" /> : <Activity size={14} aria-hidden="true" />} Diagnosticar cliente
      </Button>
      {erro ? <p role="alert" className="form-error">{erro}</p> : null}
      {dados ? (
        <div className={`fc-diag-resultado ${dados.nivel}`}>
          <p className="fc-diag-frase"><strong>{dados.frase}</strong></p>
          <p className="fc-diag-acao">Ação sugerida: {dados.acao}</p>
          <ul className="fc-diag-achados">
            {dados.achados.map((a) => <li key={a.id} className={a.gravidade}><Icone g={a.gravidade} /><span><b>{a.titulo}</b>{a.detalhe ? ` — ${a.detalhe}` : ""}</span></li>)}
          </ul>
          <small className="muted">
            {lendoRoteador ? "Lendo o roteador… " : `${ROTULO_ROTEADOR[dados.fontes.roteador] ?? ""}. `}
            {dados.fontes.olt === "falhou" ? "OLT sem resposta. " : ""}Atualizado agora.
          </small>
        </div>
      ) : null}
    </section>
  );
}
