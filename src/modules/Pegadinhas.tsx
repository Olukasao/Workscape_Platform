import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Ghost, Sparkles, TerminalSquare, Square, Search, MonitorOff, Vibrate, PartyPopper } from "lucide-react";
import { api } from "../services/api";
import { connectSocket, socket, syncSocketUser } from "../services/socket";
import { useSession } from "../stores/workspace";
import { ehDonoPegadinhas } from "../services/pegadinhasAcesso";
import { tocarEfeitoPegadinha, pararEfeitoPegadinha, type EfeitoPegadinha } from "../services/pegadinhas";
import { Button } from "../components/ui/button";
import { PageHeader, Panel, EmptyState, StatusDot, Avatar } from "../components/ui/primitives";

type Pessoa = { id: number; nome: string; status?: string; setor_nome?: string | null };

const EFEITOS: { chave: EfeitoPegadinha; nome: string; descricao: string; icon: typeof Ghost }[] = [
  { chave: "hack", nome: "Hackeado", descricao: "Matrix, glitch e “SYSTEM COMPROMISED”. Só enfeite.", icon: TerminalSquare },
  { chave: "confetti", nome: "Confetti", descricao: "Chuva de papel picado colorido caindo na tela.", icon: Sparkles },
  { chave: "preto", nome: "Tela preta", descricao: "A tela fica toda preta. O X do canto brilha para a pessoa sair na hora.", icon: MonitorOff },
  { chave: "tremor", nome: "Tela tremendo", descricao: "A janela balança de leve. A pessoa continua usando por baixo.", icon: Vibrate },
  { chave: "emoji", nome: "Chuva de emoji", descricao: "Emojis caindo pela tela toda.", icon: PartyPopper },
];

export default function Pegadinhas() {
  const user = useSession((s) => s.user);
  const token = useSession((s) => s.token);
  const souDono = ehDonoPegadinhas(user?.nome);

  const [pessoas, setPessoas] = useState<Pessoa[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [alvoId, setAlvoId] = useState<number | null>(null);
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState<{ texto: string; tipo: "ok" | "erro" | "" }>({ texto: "", tipo: "" });
  const [enviando, setEnviando] = useState(false);
  const socketRef = useRef(socket);

  const avisar = (texto: string, tipo: "ok" | "erro" | "" = "") => setStatus({ texto, tipo });

  const carregar = useCallback(async () => {
    if (!token || !souDono) return;
    try {
      setCarregando(true);
      setErro("");
      // Reaproveita a lista de destinos dos efeitos sonoros: para o dono, vem a empresa toda com o status online.
      const { data } = await api.get("/sound-effects", { headers: { Authorization: `Bearer ${token}` } });
      setPessoas(Array.isArray(data?.users) ? data.users : []);
    } catch (e) {
      console.error("Pegadinhas: não carregou a lista de pessoas:", e);
      setErro("Não foi possível carregar a lista de pessoas.");
    } finally {
      setCarregando(false);
    }
  }, [token, souDono]);

  useEffect(() => { void carregar(); }, [carregar]);

  // Conexão em tempo real para acompanhar quem está online/offline enquanto o painel está aberto.
  useEffect(() => {
    if (!token || !souDono || !user?.id || !user?.empresa_id) return;
    const s = connectSocket(token);
    socketRef.current = s;
    const sincronizar = () => syncSocketUser(user);
    const mudouStatus = (dados: { usuario_id?: number; status?: string } = {}) => {
      const id = Number(dados.usuario_id);
      if (!id) return;
      setPessoas((atuais) => atuais.map((p) => (p.id === id ? { ...p, status: dados.status || p.status } : p)));
    };
    s.on("connect", sincronizar);
    s.on("user_status_changed", mudouStatus);
    if (s.connected) sincronizar();
    return () => {
      s.off("connect", sincronizar);
      s.off("user_status_changed", mudouStatus);
    };
  }, [token, souDono, user]);

  const online = useMemo(() => pessoas.filter((p) => p.status === "online"), [pessoas]);
  const filtradas = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return online.filter((p) => !q || p.nome.toLowerCase().includes(q));
  }, [online, busca]);
  const alvo = useMemo(() => pessoas.find((p) => p.id === alvoId) || null, [pessoas, alvoId]);

  const enviar = (efeito: EfeitoPegadinha) => {
    if (!alvo) { avisar("Escolha uma pessoa online.", "erro"); return; }
    const s = socketRef.current;
    if (!s?.connected) { avisar("Sem conexão com o Chat Interno. Tente de novo em instantes.", "erro"); return; }
    setEnviando(true);
    avisar("");
    const limite = window.setTimeout(() => { setEnviando(false); avisar("Tempo esgotado ao enviar o efeito.", "erro"); }, 8000);
    s.emit("admin:play-prank-effect", { target_user_id: alvo.id, effect: efeito }, (resp: { ok?: boolean; message?: string; error?: string } = {}) => {
      window.clearTimeout(limite);
      setEnviando(false);
      if (resp.ok) avisar(resp.message || `Efeito enviado para ${alvo.nome}.`, "ok");
      else avisar(resp.error || "Não foi possível enviar o efeito.", "erro");
    });
  };

  const parar = () => {
    if (!alvo) { avisar("Escolha a pessoa para parar o efeito.", "erro"); return; }
    const s = socketRef.current;
    if (!s?.connected) { avisar("Sem conexão com o Chat Interno.", "erro"); return; }
    s.emit("admin:stop-prank-effect", { target_user_id: alvo.id }, (resp: { ok?: boolean; message?: string; error?: string } = {}) => {
      if (resp.ok) avisar(resp.message || `Efeito parado na tela de ${alvo.nome}.`, "ok");
      else avisar(resp.error || "Não foi possível parar o efeito.", "erro");
    });
  };

  if (!souDono) {
    return (
      <div className="page">
        <EmptyState icon={Ghost} tone="warn" title="Página restrita">
          As Pegadinhas são só do dono.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader
        icon={Ghost}
        title="Pegadinhas"
        description="Manda um efeito na tela de quem está com o Workspace aberto. A pessoa fecha pelo X no canto; você corta no “Parar”."
      />

      <Panel title="Quem recebe" icon={Search} label="Escolha a pessoa online">
        <div className="peg-busca">
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Procurar pessoa…"
            aria-label="Procurar pessoa"
          />
        </div>
        {carregando ? (
          <p className="muted" style={{ padding: "8px 2px" }}>Carregando…</p>
        ) : erro ? (
          <EmptyState icon={Ghost} tone="warn" title={erro} compact action={<Button size="sm" variant="outline" onClick={() => void carregar()}>Tentar de novo</Button>} />
        ) : !filtradas.length ? (
          <EmptyState icon={Ghost} title="Ninguém online agora" compact>
            Só dá pra mandar efeito para quem está com o Workspace aberto.
          </EmptyState>
        ) : (
          <ul className="peg-pessoas" role="listbox" aria-label="Pessoas online">
            {filtradas.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  className={`peg-pessoa${alvoId === p.id ? " is-ativa" : ""}`}
                  aria-selected={alvoId === p.id}
                  onClick={() => setAlvoId(p.id)}
                >
                  <Avatar name={p.nome} size="sm" />
                  <span className="peg-pessoa-nome">
                    {p.nome}
                    {p.setor_nome ? <small>{p.setor_nome}</small> : null}
                  </span>
                  <StatusDot tone="ok" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Efeitos" icon={Sparkles} label="Efeitos para enviar">
        <div className="peg-efeitos">
          {EFEITOS.map((ef) => (
            <div key={ef.chave} className="peg-efeito">
              <div className="peg-efeito-info">
                <span className="peg-efeito-icone" aria-hidden="true"><ef.icon size={18} strokeWidth={1.8} /></span>
                <div>
                  <strong>{ef.nome}</strong>
                  <p>{ef.descricao}</p>
                </div>
              </div>
              <div className="peg-efeito-acoes">
                <Button size="sm" variant="outline" onClick={() => tocarEfeitoPegadinha(ef.chave)} title="Ver na sua própria tela">
                  Testar aqui
                </Button>
                <Button size="sm" disabled={!alvo || enviando} onClick={() => enviar(ef.chave)}>
                  {alvo ? `Enviar p/ ${alvo.nome.split(" ")[0]}` : "Enviar"}
                </Button>
              </div>
            </div>
          ))}
        </div>

        <div className="peg-rodape">
          <Button variant="outline" onClick={() => pararEfeitoPegadinha()}>
            <Square size={15} /> Parar na minha tela
          </Button>
          <Button variant="soft" disabled={!alvo} onClick={parar}>
            <Square size={15} /> Parar {alvo ? `na tela de ${alvo.nome.split(" ")[0]}` : ""}
          </Button>
        </div>

        {status.texto ? (
          <p className={`peg-status peg-status--${status.tipo || "neutro"}`} role="status">{status.texto}</p>
        ) : null}
      </Panel>
    </div>
  );
}
