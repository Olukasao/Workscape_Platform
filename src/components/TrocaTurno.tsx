import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, RefreshCw, X } from "lucide-react";
import { Button } from "./ui/button";
import { useDashboard } from "../services/dashboard";
import { massivosAbertos } from "../services/massivos";
import { ponsAbertas, regioesSemChamado } from "../services/quedasAbertas";
import { useIncidentesRede, useQuedasMassa, useSituacaoZabbix } from "../services/redeOlt";
import { montarResumoTurno } from "../services/trocaTurno";
import { copiarTexto } from "../services/copiar";
import { today } from "../services/agenda";
import { useCarros, useDadosVisitas } from "../modules/visitas/dados";
import { riscosDeAtraso } from "../modules/visitas/sugestao";

const minutosAgora = (t: number) => { const [h, m] = new Date(t).toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }).split(":").map(Number); return h * 60 + m; };

/** Resumo da troca de turno: junta o que as outras telas já leem num texto que a pessoa ajusta e copia. Nada é enviado sozinho. */
export default function TrocaTurno({ aoFechar }: { aoFechar: () => void }) {
  const caixa = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = caixa.current; if (d && !d.open) d.showModal(); }, []);
  const grupos = useDashboard((s) => (s.connected ? s.snapshot?.groups : null));
  const incidentes = useIncidentesRede(), zabbix = useSituacaoZabbix(), quedas = useQuedasMassa(true);
  const { emDia } = useCarros();
  const v = useDadosVisitas(false, emDia);
  const lendo = incidentes.isPending || zabbix.isPending || quedas.isPending || (v.ligado && !v.erro && (!v.agenda || !v.mapa));
  const [agora, setAgora] = useState(Date.now);
  const [editado, setEditado] = useState<string | null>(null);
  const [copiado, setCopiado] = useState<boolean | null>(null);
  const redeOk = !!incidentes.data?.configurada, zabbixOk = !!zabbix.data?.pops.length;
  const chaveVisitas = `${v.atualizadoEm}|${!!v.agenda}|${!!v.mapa}|${emDia}`;
  const gerado = useMemo(() => {
    const massivos = massivosAbertos(grupos), pons = redeOk || zabbixOk ? ponsAbertas(incidentes.data?.incidentes, zabbix.data?.pons, agora) : null;
    const hoje = v.agenda?.find((d) => d.data === today());
    return montarResumoTurno({
      agora, massivos, pons, semChamado: regioesSemChamado(massivos, pons ?? [], agora),
      quedas: quedas.data?.configurada ? quedas.data.quedas : null,
      pops: zabbixOk ? zabbix.data!.pops : null,
      atrasos: hoje ? riscosDeAtraso(hoje, minutosAgora(agora)) : null,
      chamados: v.mapa ? [...v.mapa.chamados, ...(v.mapa.naoLocalizados || []).map((c) => ({ ...c, endereco: {} }))].filter((c) => ["Offline", "Atenuação"].includes(c.fila)) : null,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agora, grupos, incidentes.data, zabbix.data, quedas.data, chaveVisitas]);
  const atualizar = () => { setEditado(null); setAgora(Date.now()); void incidentes.refetch(); void zabbix.refetch(); void quedas.refetch(); v.atualizar(); };
  const texto = editado ?? gerado;
  return (
    <dialog ref={caixa} className="turno" aria-labelledby="turno-titulo" onClose={aoFechar}>
      <header>
        <h2 id="turno-titulo">Troca de turno</h2>
        <button type="button" className="turno-fechar" aria-label="Fechar" onClick={() => caixa.current?.close()}><X size={16} /></button>
      </header>
      <p className="muted text-xs" role="status">{lendo ? "Lendo a rede, a agenda e o SGP. Pode levar até 1 minuto..." : "Confira, acrescente o que quiser e copie. Não vai nome nem telefone de cliente."}</p>
      <textarea aria-label="Texto da troca de turno" value={texto} disabled={lendo && editado === null} onChange={(e) => setEditado(e.target.value)} spellCheck={false} />
      <footer>
        <Button size="sm" variant="outline" onClick={atualizar}><RefreshCw size={14} /> {editado === null ? "Atualizar" : "Gerar de novo"}</Button>
        <Button size="sm" disabled={lendo && editado === null} onClick={() => void copiarTexto(texto).then((ok) => { setCopiado(ok); window.setTimeout(() => setCopiado(null), 2000); })}>
          {copiado ? <Check size={14} /> : <Copy size={14} />} {copiado ? "Copiado" : copiado === false ? "Não foi possível copiar" : "Copiar"}
        </Button>
      </footer>
    </dialog>
  );
}
