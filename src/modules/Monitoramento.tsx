import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import clsx from "clsx";
import { ChartLine, Maximize2, Minimize2, RefreshCw } from "lucide-react";
import { errorMessage } from "../services/api";
import { enderecoPainel, useMonitoramento, useServidorChat } from "../services/monitoramento";
import { Button } from "../components/ui/button";
import { EmptyState, Segmented, Skeleton } from "../components/ui/primitives";
import AvisosZabbix from "./AvisosZabbix";
import "../styles/monitoramento.css";

const CHAVE = "workspace:monitoramento:painel";
const AVISOS = "avisos";
const lembrado = () => { try { return localStorage.getItem(CHAVE) || ""; } catch { return ""; } };

/** Todos os painéis do Grafana dentro do Workspace, só para consulta. O servidor do chat faz a ponte e guarda o acesso. */
export default function Monitoramento() {
  const q = useMonitoramento(), chat = useServidorChat();
  const [uid, setUid] = useState(lembrado);
  const [params, setParams] = useSearchParams();
  const [volta, setVolta] = useState(0);
  const [amplo, setAmplo] = useState(false);
  const [pronto, setPronto] = useState("");
  useEffect(() => {
    if (!amplo) return;
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") setAmplo(false); };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [amplo]);

  // Clique num aviso da rede abre direto a lista.
  const pediuAvisos = params.get("ver") === "avisos";
  useEffect(() => { if (pediuAvisos) { setUid(AVISOS); setAmplo(false); setParams({}, { replace: true }); } }, [pediuAvisos, setParams]);

  const grupos = q.data?.grupos ?? [];
  const pasta = grupos.find((g) => g.paineis.some((p) => p.uid === uid)) ?? grupos[0];
  const painel = pasta?.paineis.find((p) => p.uid === uid) ?? pasta?.paineis[0];
  const abrir = (novo: string) => { setUid(novo); setVolta((v) => v + 1); try { localStorage.setItem(CHAVE, novo); } catch { /* vale só nesta sessão */ } };

  if (q.isPending) return <div className="page monitoramento"><Skeleton className="h-28" /></div>;
  if (!q.data) return (
    <div className="page monitoramento">
      <EmptyState icon={ChartLine} tone="warn" title="Não foi possível abrir o monitoramento" action={<Button onClick={() => void q.refetch()}>Tentar de novo</Button>}>{errorMessage(q.error)}</EmptyState>
    </div>
  );
  const areas = (
    <Segmented label="Área" value={uid === AVISOS ? AVISOS : pasta?.pasta ?? ""} options={[[AVISOS, "Avisos"] as const, ...grupos.map((g) => [g.pasta, g.pasta] as const)]} onChange={(nome) => abrir(nome === AVISOS ? AVISOS : grupos.find((g) => g.pasta === nome)!.paineis[0].uid)} />
  );
  if (q.data.configurado && uid === AVISOS) return (
    <div className="page monitoramento">
      <div className="monitoramento-barra">{areas}</div>
      <AvisosZabbix />
    </div>
  );
  if (!q.data.configurado || !painel) return (
    <div className="page monitoramento">
      <EmptyState icon={ChartLine} title={q.data.configurado ? "Nenhum painel no Grafana" : "O Grafana ainda não foi ligado"}>
        {q.data.configurado ? "Os painéis criados no Grafana aparecem aqui sozinhos." : "Falta o token de leitura do Grafana no servidor do chat."}
      </EmptyState>
    </div>
  );

  const src = enderecoPainel(chat, q.data.base, painel.uid), chave = `${src}|${volta}`;
  return (
    <div className={clsx("page monitoramento", amplo && "is-amplo")}>
      <div className="monitoramento-barra">
        {areas}
        <span className="monitoramento-acoes">
          <Button size="sm" variant="outline" onClick={() => setVolta((v) => v + 1)}><RefreshCw size={14} /> Recarregar</Button>
          <Button size="sm" variant="outline" aria-pressed={amplo} onClick={() => setAmplo((v) => !v)}>{amplo ? <><Minimize2 size={14} /> Reduzir</> : <><Maximize2 size={14} /> Ampliar</>}</Button>
        </span>
      </div>
      {pasta!.paineis.length > 1 ? (
        <div className="monitoramento-paineis" role="group" aria-label="Painel">
          {pasta!.paineis.map((p) => <button key={p.uid} type="button" aria-pressed={p.uid === painel.uid} onClick={() => abrir(p.uid)}>{p.titulo}</button>)}
        </div>
      ) : null}
      <div className="monitoramento-quadro">
        {pronto !== chave ? <p className="monitoramento-espera" role="status">Abrindo {painel.titulo}...</p> : null}
        <iframe key={chave} title={painel.titulo} src={src} sandbox="allow-scripts allow-same-origin allow-downloads" onLoad={() => setPronto(chave)} />
      </div>
    </div>
  );
}
