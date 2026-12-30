import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { CheckCircle2, Copy, KeyRound, Loader2, RefreshCw, Type, XCircle } from "lucide-react";
import { Button } from "../../components/ui/button";
import { api, errorMessage } from "../../services/api";
import { copiarTexto } from "../../services/copiar";
import "../../styles/roteador-cliente.css";

// Troca da senha (ou do nome) do Wi-Fi do cliente sem entrar no roteador: o servidor identifica o roteador e o agente interno
// troca sozinho, pela mesma fila da Central do Assinante. O cliente recebe o aviso no celular e por e-mail.
interface Situacao {
  contrato: string;
  ligado: boolean;
  estado: "ok" | "inacessivel" | "agente_offline" | "nao_suportado" | "nao_consultado";
  vendor?: string;
  model?: string;
  redes?: string[];
  podeTrocar?: boolean;
  nomes?: Record<string, string>;
}
interface Tarefa {
  id: string;
  tipo: "senha" | "nome";
  terminou: boolean;
  conferido: boolean;
  aceito: boolean;
  mensagem: string;
  perguntarSeConectou: boolean;
  conectou: boolean | null;
  chamado: string | null;
  abrindoChamado: boolean;
  roteador: string | null;
  nomes: Record<string, string> | null;
}

const msgDe = (e: unknown) => (isAxiosError(e) && e.response?.data?.error ? String(e.response.data.error) : errorMessage(e));

/** Mesmas regras da Central: o servidor confere de novo. */
function problemaNaSenha(s: string) {
  if (s.length < 8) return "Pelo menos 8 caracteres.";
  if (s.length > 63) return "No máximo 63 caracteres.";
  if (!/^[\x20-\x7E]+$/.test(s)) return "Sem acento, ç ou emoji.";
  if (s !== s.trim()) return "Sem espaço no começo ou no fim.";
  if (!/[A-Z]/.test(s)) return "Falta uma letra maiúscula.";
  if (!/[0-9]/.test(s)) return "Falta um número.";
  if (!/[^A-Za-z0-9]/.test(s)) return "Falta um caractere especial (# @ * !).";
  return null;
}

const SITUACAO_TEXTO: Record<string, string> = {
  inacessivel: "Não conseguimos falar com o roteador agora (pode estar desligado ou sem internet).",
  agente_offline: "O serviço que fala com os roteadores não respondeu. Tente de novo em instantes.",
  nao_suportado: "A troca automática não está disponível para este contrato.",
  nao_consultado: "A Central do site ainda não tem a troca pela equipe.",
};

export function TrocaWifi({ contrato, nome, naFicha = false }: { contrato: string; nome: string; /** Dentro da ficha do cliente não existe o botão "Abrir roteador". */ naFicha?: boolean }) {
  const [modo, setModo] = useState<"senha" | "nome">("senha");
  const [senha, setSenha] = useState("");
  const [nomeRede, setNomeRede] = useState("");
  const [confirmar, setConfirmar] = useState(false);
  const [tarefaId, setTarefaId] = useState<string | null>(null);
  const [senhaEnviada, setSenhaEnviada] = useState("");
  const [copiado, setCopiado] = useState(false);

  const situacao = useQuery({
    queryKey: ["roteador-wifi", contrato],
    queryFn: async () => (await api.get<Situacao>(`/roteador/wifi/${contrato}`, { timeout: 40_000 })).data,
    staleTime: 60_000,
    retry: false,
  });
  const s = situacao.data;
  const pode = !!s?.ligado && s.estado === "ok" && !!s.podeTrocar;

  // Acompanha a troca até terminar (e, se falhou, até o chamado ser aberto).
  const tarefa = useQuery({
    queryKey: ["roteador-wifi-tarefa", tarefaId],
    queryFn: async () => (await api.get<{ tarefa: Tarefa }>(`/roteador/wifi/tarefas/${tarefaId}`)).data.tarefa,
    enabled: !!tarefaId,
    refetchInterval: (q) => (q.state.data && q.state.data.terminou && !q.state.data.abrindoChamado ? false : 1500),
    retry: 2,
  });
  const t = tarefa.data;

  const pedir = useMutation({
    mutationFn: async () => {
      const { data } = modo === "senha"
        ? await api.post<{ tarefa: Tarefa }>("/roteador/wifi/senha", { contrato, senha })
        : await api.post<{ tarefa: Tarefa }>("/roteador/wifi/nome", { contrato, nome: nomeRede.trim() });
      return data.tarefa;
    },
    onSuccess: (nova) => {
      setTarefaId(nova.id);
      setSenhaEnviada(modo === "senha" ? senha : "");
      setConfirmar(false);
    },
    onError: () => setConfirmar(false),
  });

  const responder = useMutation({
    mutationFn: async (sim: boolean) => (await api.post<{ tarefa: Tarefa }>(`/roteador/wifi/tarefas/${tarefaId}/conectou`, { conectou: sim, contrato })).data,
    onSuccess: () => void tarefa.refetch(),
  });

  const gerar = useMutation({
    mutationFn: async () => (await api.get<{ senha: string }>("/roteador/wifi/gerar-senha")).data.senha,
    onSuccess: (nova) => { setSenha(nova); setConfirmar(false); },
  });

  useEffect(() => { setConfirmar(false); }, [modo, senha, nomeRede]);

  const problema = modo === "senha" ? (senha ? problemaNaSenha(senha) : null) : null;
  const valido = modo === "senha" ? !!senha && !problema : !!nomeRede.trim();
  const emAndamento = !!tarefaId && !(t?.terminou);

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (!valido || !pode || pedir.isPending || emAndamento) return;
    if (!confirmar) { setConfirmar(true); return; }
    pedir.mutate();
  };

  const copiar = async () => {
    if (await copiarTexto(senhaEnviada)) { setCopiado(true); setTimeout(() => setCopiado(false), 1500); }
  };

  const novaTroca = () => { setTarefaId(null); setSenha(""); setNomeRede(""); setSenhaEnviada(""); pedir.reset(); responder.reset(); };

  return (
    <section className="troca-wifi" aria-label={`Trocar o Wi-Fi de ${nome || `contrato ${contrato}`}`}>
      <div className="troca-wifi-topo">
        {situacao.isPending ? (
          <span className="troca-wifi-estado"><Loader2 size={14} className="girar" aria-hidden="true" /> Identificando o roteador… (pode levar até 20 s)</span>
        ) : situacao.isError ? (
          <span className="troca-wifi-estado erro" role="alert">{msgDe(situacao.error)}</span>
        ) : !s?.ligado ? (
          <span className="troca-wifi-estado erro">A troca automática do Wi-Fi ainda não está ligada no servidor.</span>
        ) : s.estado === "ok" ? (
          <span className="troca-wifi-estado">
            <strong>{[s.vendor, s.model].filter(Boolean).join(" ") || "Roteador identificado"}</strong>
            {s.podeTrocar ? <em className="ok">troca sozinho</em> : <em className="aviso">{naFicha ? "não troca sozinho: use a tela Roteador do cliente" : "não troca sozinho: use “Abrir roteador”"}</em>}
            {s.nomes && Object.keys(s.nomes).length ? <span className="troca-wifi-redes">Redes: {["2.4", "5"].map((b) => s.nomes?.[b]).filter(Boolean).join(" · ")}</span> : null}
          </span>
        ) : (
          <span className="troca-wifi-estado erro">{SITUACAO_TEXTO[s.estado] ?? "Não foi possível ler o roteador."}</span>
        )}
        {!situacao.isPending && !emAndamento ? (
          <Button size="sm" variant="ghost" onClick={() => void situacao.refetch()} disabled={situacao.isFetching} aria-label="Ler o roteador de novo">
            <RefreshCw size={14} className={situacao.isFetching ? "girar" : ""} aria-hidden="true" /> Ler de novo
          </Button>
        ) : null}
      </div>

      {!tarefaId ? (
        <form className="troca-wifi-form" onSubmit={enviar}>
          <div className="troca-wifi-modos" role="radiogroup" aria-label="O que trocar">
            <button type="button" role="radio" aria-checked={modo === "senha"} className={modo === "senha" ? "ativo" : ""} onClick={() => setModo("senha")}><KeyRound size={14} aria-hidden="true" /> Senha</button>
            <button type="button" role="radio" aria-checked={modo === "nome"} className={modo === "nome" ? "ativo" : ""} onClick={() => setModo("nome")}><Type size={14} aria-hidden="true" /> Nome da rede</button>
          </div>
          {modo === "senha" ? (
            <div className="troca-wifi-campo">
              <label htmlFor={`wifi-senha-${contrato}`}>Senha nova (vale para as duas redes, 2.4 e 5G)</label>
              <div className="troca-wifi-linha">
                <input id={`wifi-senha-${contrato}`} value={senha} onChange={(e) => setSenha(e.target.value)} maxLength={63} autoComplete="off" spellCheck={false} className="mono" placeholder="Ex.: Casa2026#" aria-invalid={!!problema} aria-describedby={`wifi-dica-${contrato}`} />
                <Button type="button" variant="outline" size="sm" onClick={() => gerar.mutate()} disabled={gerar.isPending}>Gerar senha</Button>
              </div>
              <span id={`wifi-dica-${contrato}`} className={`troca-wifi-dica${problema ? " erro" : ""}`}>{problema ?? "8 a 63 caracteres, com maiúscula, número e um especial (# @ * !)."}</span>
            </div>
          ) : (
            <div className="troca-wifi-campo">
              <label htmlFor={`wifi-nome-${contrato}`}>Nome novo da rede</label>
              <input id={`wifi-nome-${contrato}`} value={nomeRede} onChange={(e) => setNomeRede(e.target.value)} maxLength={26} autoComplete="off" spellCheck={false} placeholder="Ex.: Casa Silva" />
              <span className="troca-wifi-dica">{nomeRede.trim() ? `Vai ficar: “${nomeRede.trim()} 2.4” e “${nomeRede.trim()} 5G”` : "O sistema acrescenta 2.4 e 5G no final."}</span>
            </div>
          )}
          {pedir.isError ? <p className="troca-wifi-msg erro" role="alert">{msgDe(pedir.error)}</p> : null}
          {confirmar ? (
            <p className="troca-wifi-msg aviso" role="status">
              Confirma? Os aparelhos do cliente vão desconectar do Wi-Fi e ele recebe um aviso no celular e por e-mail.
            </p>
          ) : null}
          <div className="troca-wifi-acoes">
            <Button type="submit" variant={confirmar ? "danger" : "default"} disabled={!pode || !valido || pedir.isPending}>
              {pedir.isPending ? <Loader2 size={15} className="girar" aria-hidden="true" /> : null}
              {confirmar ? (modo === "senha" ? "Confirmar troca da senha" : "Confirmar troca do nome") : modo === "senha" ? "Trocar senha" : "Trocar nome"}
            </Button>
            {confirmar ? <Button type="button" variant="ghost" onClick={() => setConfirmar(false)}>Cancelar</Button> : null}
          </div>
        </form>
      ) : (
        <div className="troca-wifi-andamento" aria-live="polite">
          {!t || !t.terminou ? (
            <p className="troca-wifi-msg"><Loader2 size={15} className="girar" aria-hidden="true" /> {t?.mensagem ?? "Na fila…"} <span className="troca-wifi-dica">(leva uns 20 a 40 s)</span></p>
          ) : (
            <>
              <p className={`troca-wifi-msg ${t.aceito && t.conectou !== false ? "ok" : "erro"}`} role={t.aceito ? "status" : "alert"}>
                {t.aceito && t.conectou !== false ? <CheckCircle2 size={16} aria-hidden="true" /> : <XCircle size={16} aria-hidden="true" />} {t.mensagem}
              </p>
              {t.aceito && senhaEnviada ? (
                <p className="troca-wifi-senha">
                  Senha nova: <code className="mono">{senhaEnviada}</code>
                  <Button size="sm" variant="ghost" onClick={() => void copiar()} aria-label="Copiar a senha nova"><Copy size={14} aria-hidden="true" /> {copiado ? "Copiada" : "Copiar"}</Button>
                </p>
              ) : null}
              {t.aceito ? <p className="troca-wifi-dica">Peça ao cliente para “esquecer a rede” no celular e conectar de novo{t.tipo === "senha" ? " com a senha nova" : ""}.</p> : null}
              {t.perguntarSeConectou && t.conectou === null ? (
                <div className="troca-wifi-pergunta">
                  <span>O cliente conseguiu conectar?</span>
                  <Button size="sm" onClick={() => responder.mutate(true)} disabled={responder.isPending}>Sim</Button>
                  <Button size="sm" variant="outline" onClick={() => responder.mutate(false)} disabled={responder.isPending}>Não, abrir chamado</Button>
                </div>
              ) : null}
              {responder.isError ? <p className="troca-wifi-msg erro" role="alert">{msgDe(responder.error)}</p> : null}
              <div className="troca-wifi-acoes"><Button size="sm" variant="ghost" onClick={novaTroca}>Fazer outra troca</Button></div>
            </>
          )}
          {tarefa.isError ? <p className="troca-wifi-msg erro" role="alert">{msgDe(tarefa.error)}</p> : null}
        </div>
      )}
    </section>
  );
}
