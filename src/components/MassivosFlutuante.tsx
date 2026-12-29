import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import { usePreferences, useSession } from "../stores/workspace";
import { useDashboard } from "../services/dashboard";
import { acompanharFechado, guardarFechado, lerFechado, massivosAbertos } from "../services/massivos";
import { ponsAbertas, regioesSemChamado } from "../services/quedasAbertas";
import { useIncidentesRede, useSituacaoZabbix } from "../services/redeOlt";
import { useArrastar } from "./useArrastar";

const TAMANHO = { w: 196, h: 54 };
/** Botão da IA (52) + margem de baixo (20) + folga: o cartão nasce logo acima dele. */
const ACIMA_DA_IA = 52 + 20 + 12;

/** Cartão pequeno com a contagem de massivos abertos. Arrasta, fecha no X e volta sozinho quando abre massivo novo. */
export default function MassivosFlutuante({ ativo }: { ativo: boolean }) {
  const user = useSession((s) => s.user);
  const habilitado = usePreferences((s) => s.massivosFlutuante);
  return user && ativo && habilitado ? <Cartao key={user.id} usuario={user.id} /> : null;
}

function Cartao({ usuario }: { usuario: string | number }) {
  const snapshot = useDashboard((s) => s.snapshot);
  const conectado = useDashboard((s) => s.connected);
  const navigate = useNavigate();
  const [fechadoEm, setFechadoEm] = useState(() => lerFechado(usuario));
  const arrastar = useArrastar({
    chave: "workspace:massivos:posicao",
    tamanho: TAMANHO,
    padrao: () => ({ x: (document.querySelector(".sidebar")?.getBoundingClientRect().right ?? 68) + 16, y: window.innerHeight - ACIMA_DA_IA - TAMANHO.h }),
  });
  const m = massivosAbertos(snapshot?.groups);
  // Quem não tem acesso à Rede vê só os chamados: as duas consultas respondem 403 e ficam de fora.
  const incidentes = useIncidentesRede(), zabbix = useSituacaoZabbix();
  const faltam = conectado ? regioesSemChamado(m, ponsAbertas(incidentes.data?.incidentes, zabbix.data?.pons)) : [];
  // Queda sem chamado conta como novidade; quando alguém abre o chamado a soma não muda e o cartão fechado continua fechado.
  const total = m && conectado && !incidentes.isPending && !zabbix.isPending ? m.total + faltam.length : undefined;
  const guardar = (v: number | null) => {
    setFechadoEm(v);
    guardarFechado(usuario, v);
  };
  useEffect(() => {
    if (total === undefined) return;
    const novo = acompanharFechado(fechadoEm, total);
    if (novo !== fechadoEm) guardar(novo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total, fechadoEm]);
  // Pisca só quando a contagem sobe com o app aberto.
  const anterior = useRef(total);
  const [subiu, setSubiu] = useState(0);
  useEffect(() => {
    if (total !== undefined && anterior.current !== undefined && total > anterior.current) setSubiu((n) => n + 1);
    if (total !== undefined) anterior.current = total;
  }, [total]);

  if (!m || fechadoEm !== null) return null;
  const siglas = faltam.map((f) => f.regiao).join(", ");
  const detalhe = !conectado ? "Sem conexão, último número" : m.regioes.length ? m.regioes.map((r) => `${r.nome} ${r.total}`).join(" · ") : "Nenhum no momento";
  const aviso = faltam.map((f) => `${f.regiao}: PON ${f.pons.map((p) => p.slotPon).join(", ")} fora e nenhum massivo aberto no SGP`).join("\n");
  return (
    <div
      className={`massivos-flutuante${m.total || faltam.length ? " tem" : ""}${conectado ? "" : " parado"}${arrastar.arrastando ? " arrastando" : ""}`}
      style={{ left: arrastar.posicao.x, top: arrastar.posicao.y, width: TAMANHO.w, height: TAMANHO.h }}
    >
      <button
        type="button"
        className="massivos-corpo"
        title={`${aviso ? `${aviso}\n` : ""}${detalhe}\nClique para abrir o Dashboard; arraste para mover`}
        aria-label={`Massivos abertos: ${m.total}. ${aviso ? `${aviso}. ` : ""}${detalhe}. Abrir o Dashboard`}
        onClick={() => { if (!arrastar.foiArraste()) navigate("/dashboard"); }}
        {...arrastar.vincular}
        onKeyDown={(e) => { if (e.shiftKey && e.key === "Home") { e.preventDefault(); arrastar.redefinir(); } }}
      >
        <b key={subiu} className={subiu ? "subiu" : ""}>{m.total}</b>
        <span><strong>Massivos abertos</strong>{siglas ? <small className="falta">Sem chamado: {siglas}</small> : <small>{detalhe}</small>}</span>
      </button>
      <button type="button" className="massivos-fechar" aria-label="Fechar massivos abertos" title="Fechar (volta quando houver massivo ou queda nova)" onClick={() => guardar(total ?? m.total)}><X size={13} /></button>
      <span className="contratacoes-sr-only" role="status">{subiu ? `Massivos abertos: ${m.total}${siglas ? `. Sem chamado: ${siglas}` : ""}` : ""}</span>
    </div>
  );
}
