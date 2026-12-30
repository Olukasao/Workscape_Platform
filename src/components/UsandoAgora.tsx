import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MonitorSmartphone, RefreshCw, Volume2, VolumeX } from "lucide-react";
import { api, errorMessage } from "../services/api";
import { socket } from "../services/socket";
import { Avatar, Badge } from "./ui/primitives";

// Painel de administração: quem está com o aplicativo Acessa Workspace aberto agora e em qual versão.
interface Online {
  id: number;
  nome: string;
  email: string;
  avatar?: string | null;
  setor_nome?: string | null;
  versao: string | null;
  desde: string;
  janelas: number;
  /** Som do Workspace no Windows: mudo, ok ou sem-info (versão antiga ou o Windows ainda não registrou som). */
  som?: "mudo" | "ok" | "sem-info";
  /** Volume do Workspace no misturador do Windows (0 a 100; o menor entre as conexões). null = desconhecido (versão antiga ou o Windows ainda não registrou som). */
  volume?: number | null;
  /** Microsip Audio Agent (toca os efeitos com o Workspace fechado) conectado agora. */
  agente_ligado?: boolean;
  /** Som do agente no Windows, lido pelo Workspace do mesmo PC: mudo, ok ou sem-info. */
  agente_som?: "mudo" | "ok" | "sem-info";
  /** Volume do agente no misturador do Windows (0 a 100). null = desconhecido. */
  agente_volume?: number | null;
  /** Workspace fechado, mas o Microsip Audio Agent ligado: dá para aumentar o volume do agente. */
  so_agente?: boolean;
}

const comparar = (a: string, b: string) => {
  const pa = a.split(".").map(Number), pb = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  return 0;
};
const tempo = (iso: string) => {
  const min = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (min < 1) return "agora há pouco";
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  return `há ${h} h${min % 60 ? ` ${min % 60} min` : ""}`;
};

/** O servidor também limita (VOLUME_WINDOWS_MAXIMO). */
const WINDOWS_MAXIMO = 60;

export default function UsandoAgora() {
  const query = useQueryClient();
  const lista = useQuery({
    queryKey: ["admin", "workspace-online"],
    queryFn: async () => (await api.get<Online[]>("/admin/workspace/online")).data,
    refetchInterval: 30000,
  });
  // Atualiza na hora quando alguém abre ou fecha o aplicativo.
  useEffect(() => {
    const s = socket;
    const mudou = () => void query.invalidateQueries({ queryKey: ["admin", "workspace-online"] });
    s.on("workspace_presence_changed", mudou);
    s.on("audio_agent_changed", mudou); // agente de áudio ligou/desligou (mesmo com o Workspace fechado)
    return () => { s.off("workspace_presence_changed", mudou); s.off("audio_agent_changed", mudou); };
  }, [query]);

  const [aviso, setAviso] = useState<{ id: number; texto: string; erro?: boolean } | null>(null);
  const desmutar = useMutation({
    mutationFn: async (v: { id: number; nivel: number; exato?: boolean; windows?: boolean }) => (await api.post("/admin/workspace/desmutar", { usuario_id: v.id, nivel: v.nivel, exato: v.exato === true, ...(v.windows ? { windows: true } : {}) })).data,
    onSuccess: (_r, { id, nivel, windows }) => {
      setAviso({ id, texto: windows ? `Pedido enviado. O Windows da pessoa sobe até ${nivel}% se estiver mais baixo.` : "Pedido enviado. O app da pessoa tira o mudo e a lista atualiza em instantes." });
      setTimeout(() => void query.invalidateQueries({ queryKey: ["admin", "workspace-online"] }), 4000);
    },
    onError: (e, { id }) => setAviso({ id, texto: errorMessage(e), erro: true }),
  });
  const [niveis, setNiveis] = useState<Record<number, number>>({});
  // Aumentar o som de todo mundo de uma vez: Workspace, Microsip Audio Agent e o volume geral do Windows. Sem aviso para as pessoas.
  const [nivelTodos, setNivelTodos] = useState(100);
  const [avisoTodos, setAvisoTodos] = useState<{ texto: string; erro?: boolean } | null>(null);
  const desmutarTodos = useMutation({
    mutationFn: async (nivel: number) => (await api.post<{ ok: boolean; pessoas: number }>("/admin/workspace/desmutar-todos", { nivel })).data,
    onSuccess: (r) => {
      setAvisoTodos({ texto: `Pedido enviado para ${r.pessoas} ${r.pessoas === 1 ? "pessoa" : "pessoas"}. A lista atualiza em instantes.` });
      setTimeout(() => void query.invalidateQueries({ queryKey: ["admin", "workspace-online"] }), 5000);
    },
    onError: (e) => setAvisoTodos({ texto: errorMessage(e), erro: true }),
  });
  const pessoas = lista.data || [];
  const mudos = pessoas.filter((p) => p.som === "mudo").length;
  const comWorkspace = pessoas.filter((p) => !p.so_agente).length;
  const soAgente = pessoas.length - comWorkspace;
  // Versão mais nova vista entre quem está conectado: quem está abaixo dela aparece como desatualizado.
  const maisNova = useMemo(
    () => pessoas.map((p) => p.versao).filter((v): v is string => !!v).sort(comparar).pop() || null,
    [pessoas],
  );
  const desatualizados = pessoas.filter((p) => p.versao && maisNova && comparar(p.versao, maisNova) < 0).length;

  return (
    <section className="panel usando-agora" aria-labelledby="usando-agora-titulo">
      <header>
        <div>
          <h2 id="usando-agora-titulo"><MonitorSmartphone size={18} /> Usando o aplicativo agora</h2>
          <p className="muted">
            {lista.isLoading
              ? "Carregando…"
              : `${comWorkspace} ${comWorkspace === 1 ? "pessoa" : "pessoas"} com o Workspace aberto`}
            {soAgente ? ` · ${soAgente} só com o agente de áudio` : ""}
            {desatualizados ? ` · ${desatualizados} em versão antiga` : ""}
            {mudos ? ` · ${mudos} com o som mudo ou baixo no Windows` : ""}
          </p>
        </div>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <select aria-label="Volume para todos" value={nivelTodos} onChange={(e) => setNivelTodos(Number(e.target.value))} title="Nível de volume para todo mundo" style={{ height: 28, borderRadius: 8 }}>
            {[100, 85, 70, 50].map((n) => <option key={n} value={n}>{n}%</option>)}
          </select>
          <button type="button" className="icon-button" style={{ width: "auto", padding: "0 10px" }} data-testid="aumentar-som-todos"
            disabled={desmutarTodos.isPending || !pessoas.length}
            title="Tira o mudo e sobe até o nível escolhido o volume do Workspace, do Microsip Audio Agent e o volume geral do Windows de todo mundo com o Workspace aberto (não baixa, só sobe). A pessoa não recebe aviso."
            onClick={() => { setAvisoTodos(null); desmutarTodos.mutate(nivelTodos); }}>
            <Volume2 size={14} aria-hidden="true" /> {desmutarTodos.isPending ? "Enviando…" : "Aumentar som de todos"}
          </button>
          <button type="button" className="icon-button" aria-label="Atualizar lista" onClick={() => void lista.refetch()}>
            <RefreshCw size={16} className={lista.isFetching ? "animate-spin" : ""} />
          </button>
        </span>
      </header>
      {avisoTodos ? <p role={avisoTodos.erro ? "alert" : "status"} className={avisoTodos.erro ? "form-error" : "muted"}>{avisoTodos.texto}</p> : null}
      {lista.isError ? <p role="alert" className="form-error">{errorMessage(lista.error)}</p> : null}
      {!lista.isLoading && !pessoas.length && !lista.isError ? (
        <p className="muted">Ninguém com o aplicativo aberto no momento. Quem usa versões anteriores à 0.5.17 ainda não aparece aqui.</p>
      ) : null}
      <ul>
        {pessoas.map((p) => {
          const antiga = !!(p.versao && maisNova && comparar(p.versao, maisNova) < 0);
          return (
            <li key={p.id}>
              <Avatar name={p.nome} src={p.avatar} size="sm" />
              <span className="usando-agora-nome">
                <strong>{p.nome}</strong>
                <small className="muted">{p.setor_nome || p.email}</small>
              </span>
              <span className="usando-agora-meta">
                {p.so_agente ? <Badge tone="neutral"><MonitorSmartphone size={12} aria-hidden="true" /> Workspace fechado · só o agente de áudio</Badge> : null}
                {!p.so_agente && typeof p.volume === "number" ? <Badge tone={p.volume < 30 ? "warn" : "ok"}><Volume2 size={12} aria-hidden="true" /> Volume {p.volume}%</Badge> : null}
                {p.so_agente ? null : p.som === "mudo"
                  ? <Badge tone="warn"><VolumeX size={12} aria-hidden="true" /> Mudo ou baixo no Windows</Badge>
                  : p.som === "ok" ? <Badge tone="ok"><Volume2 size={12} aria-hidden="true" /> Som ok</Badge>
                  : <small className="muted" title="O app dessa pessoa ainda não informou o som (versão antiga ou o Windows ainda não registrou som do Workspace)">Som: sem informação</small>}
                {p.agente_ligado || (p.agente_som && p.agente_som !== "sem-info") ? (
                  p.agente_som === "mudo"
                    ? <Badge tone="warn"><VolumeX size={12} aria-hidden="true" /> Agente de áudio: mudo ou baixo{typeof p.agente_volume === "number" ? ` (${p.agente_volume}%)` : ""}</Badge>
                    : typeof p.agente_volume === "number"
                      ? <Badge tone={p.agente_volume < 30 ? "warn" : "ok"}><Volume2 size={12} aria-hidden="true" /> Agente de áudio {p.agente_volume}%</Badge>
                      : <small className="muted" title="O Microsip Audio Agent está ligado, mas o Windows ainda não registrou som dele (ou o Workspace desta pessoa é anterior à 0.7.48)">Agente de áudio: sem informação</small>
                ) : null}
                <select aria-label={`Volume até, para ${p.nome}`} value={niveis[p.id] ?? 100} onChange={(e) => setNiveis({ ...niveis, [p.id]: Number(e.target.value) })} title="Nível de volume do Workspace desta pessoa" style={{ height: 28, borderRadius: 8 }}>
                  {[100, 85, 70, 50, 30, 15].map((n) => <option key={n} value={n}>{n}%</option>)}
                </select>
                <button type="button" className="icon-button" style={{ width: "auto", padding: "0 10px" }} disabled={desmutar.isPending && desmutar.variables?.id === p.id}
                  title="Manda o app desta pessoa tirar o mudo e subir o volume do Workspace e do Microsip Audio Agent até o nível escolhido no Windows (não baixa, só sobe; para baixar use Definir volume)" onClick={() => { setAviso(null); desmutar.mutate({ id: p.id, nivel: niveis[p.id] ?? 100 }); }}>
                  {desmutar.isPending && desmutar.variables?.id === p.id ? "Enviando…" : "Aumentar volume"}
                </button>
                <button type="button" className="icon-button" style={{ width: "auto", padding: "0 10px" }} disabled={desmutar.isPending && desmutar.variables?.id === p.id}
                  title="Coloca o volume do Workspace e do Microsip Audio Agent desta pessoa exatamente no nível escolhido, subindo ou baixando (não mexe no volume geral do Windows)" onClick={() => { setAviso(null); desmutar.mutate({ id: p.id, nivel: niveis[p.id] ?? 100, exato: true }); }}>
                  Definir volume
                </button>
                <button type="button" className="icon-button" style={{ width: "auto", padding: "0 10px" }} disabled={desmutar.isPending && desmutar.variables?.id === p.id}
                  title={`Tira o mudo e sobe o volume geral do Windows desta pessoa, na saída de som padrão. Só sobe, e no máximo até ${WINDOWS_MAXIMO}%, porque vale para tudo no computador, inclusive fone`} onClick={() => { setAviso(null); desmutar.mutate({ id: p.id, nivel: Math.min(WINDOWS_MAXIMO, niveis[p.id] ?? 100), windows: true }); }}>
                  Volume do Windows ({Math.min(WINDOWS_MAXIMO, niveis[p.id] ?? 100)}%)
                </button>
                {aviso?.id === p.id ? <small role={aviso.erro ? "alert" : "status"} className={aviso.erro ? "form-error" : "muted"}>{aviso.texto}</small> : null}
                {p.versao ? <Badge tone={antiga ? "warn" : "ok"}>v{p.versao}{antiga ? " · antiga" : ""}</Badge> : null}
                <small className="muted" title={new Date(p.desde).toLocaleString("pt-BR")}>
                  {p.so_agente ? "agente ligado" : "aberto"} {tempo(p.desde)}{p.janelas > 1 ? ` · ${p.janelas} conexões` : ""}
                </small>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
