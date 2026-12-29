import { useState } from "react";
import { BellRing } from "lucide-react";
import { errorMessage } from "../services/api";
import { avisarNaTela, definirAvisarNaTela, useAvisosZabbix } from "../services/avisosZabbix";
import { GRAVIDADES } from "../services/avisosZabbixCartoes";
import { Button } from "../components/ui/button";
import { EmptyState, Segmented, Skeleton } from "../components/ui/primitives";

const hora = (iso: string) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(",", "");
const duracao = (de: string, ate: string | number) => {
  const m = Math.max(0, Math.round((new Date(ate).getTime() - Date.parse(de)) / 60000));
  return m < 1 ? "menos de 1 min" : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min`;
};

/** Os avisos que o Zabbix manda no Telegram, com começo, fim e duração. */
export default function AvisosZabbix() {
  const q = useAvisosZabbix();
  const [filtro, setFiltro] = useState<"todos" | "abertos">("todos");
  const [naTela, setNaTela] = useState(avisarNaTela);
  if (q.isPending) return <Skeleton className="h-28" />;
  if (!q.data) return <EmptyState icon={BellRing} tone="warn" title="Não foi possível ler os avisos" action={<Button onClick={() => void q.refetch()}>Tentar de novo</Button>}>{errorMessage(q.error)}</EmptyState>;
  const abertos = q.data.avisos.filter((a) => !a.fim), lista = filtro === "abertos" ? abertos : q.data.avisos;
  return (
    <>
      <div className="monitoramento-barra">
        <Segmented label="Mostrar" value={filtro} options={[["todos", `Últimas ${q.data.horas} horas (${q.data.avisos.length})`], ["abertos", `Ainda abertos (${abertos.length})`]] as const} onChange={setFiltro} />
        <label className="avisos-tela"><input type="checkbox" checked={naTela} onChange={(e) => { setNaTela(e.target.checked); definirAvisarNaTela(e.target.checked); }} /> Avisar na tela deste computador</label>
      </div>
      {q.data.atrasado ? <p className="avisos-atraso" role="status">O Zabbix não respondeu nos últimos minutos. A lista pode estar desatualizada.</p> : null}
      <div className="avisos-zabbix">
        {lista.length ? (
          <table>
            <thead><tr><th>Início</th><th>Gravidade</th><th>Equipamento</th><th>Problema</th><th>Situação</th></tr></thead>
            <tbody>
              {lista.map((a) => (
                <tr key={a.id}>
                  <td>{hora(a.inicio)}</td>
                  <td><span className={`avisos-grau g${a.gravidade}`}>{GRAVIDADES[a.gravidade] ?? "Média"}</span></td>
                  <td>{a.equipamento}</td>
                  <td>{a.texto}</td>
                  <td>{a.fim ? `Resolvido em ${duracao(a.inicio, a.fim)}` : <strong>Aberto há {duracao(a.inicio, Date.now())}</strong>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <EmptyState icon={BellRing} title={filtro === "abertos" ? "Nada aberto agora" : "Nenhum aviso no período"}>Os avisos do Zabbix aparecem aqui assim que acontecem.</EmptyState>}
      </div>
    </>
  );
}
