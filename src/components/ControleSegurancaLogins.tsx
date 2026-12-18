import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { api, errorMessage } from "../services/api";

// Admin > Segurança: tentativas de login RECUSADAS no painel do site (acessanet.com.br/bastidores).
// A lista vem do próprio site (via chat interno) — e-mail mascarado, IP e se o e-mail é de um admin.
// Nunca mostra senha. Login certo não aparece aqui.
interface Falha {
  id: number;
  bloqueado: boolean;
  email: string | null;
  emailExiste: boolean;
  ip: string | null;
  quando: string;
}

const quando = (v: string) => {
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
};

export default function ControleSegurancaLogins() {
  const lista = useQuery({
    queryKey: ["admin", "seguranca", "login-falhas"],
    queryFn: async () => (await api.get<{ configurado: boolean; itens: Falha[] }>("/admin/seguranca/login-falhas", { params: { limite: 200 } })).data,
    refetchInterval: 60_000,
  });

  const itens = lista.data?.itens ?? [];

  return (
    <section className="versoes iaadm" aria-labelledby="seg-logins-titulo">
      <header className="versoes-topo">
        <div>
          <h2 id="seg-logins-titulo">Tentativas de login no painel</h2>
          <p className="muted">Logins recusados no painel do site (/bastidores). Senha certa não aparece aqui; a senha digitada nunca é guardada.</p>
        </div>
        <button type="button" className="icon-button" aria-label="Atualizar" onClick={() => void lista.refetch()}>
          <RefreshCw size={16} className={lista.isFetching ? "animate-spin" : ""} />
        </button>
      </header>

      {lista.isError ? <p role="alert" className="iaadm-erro">{errorMessage(lista.error)}</p> : null}
      {lista.data && !lista.data.configurado ? (
        <p role="alert" className="iaadm-erro">O aviso de segurança não está configurado no servidor do chat (falta o token do site).</p>
      ) : null}

      <div className="versoes-tabela-caixa">
        <table className="versoes-tabela">
          <thead>
            <tr><th>Quando</th><th>E-mail</th><th>IP</th><th>Situação</th></tr>
          </thead>
          <tbody>
            {itens.map((f) => (
              <tr key={f.id}>
                <td>{quando(f.quando)}</td>
                <td>{f.email ?? "—"}{f.emailExiste ? <strong title="É um e-mail de administrador"> · admin</strong> : <span className="muted"> · não cadastrado</span>}</td>
                <td>{f.ip ?? "—"}</td>
                <td>{f.bloqueado ? "Bloqueada" : "Senha recusada"}</td>
              </tr>
            ))}
            {lista.data?.configurado && !itens.length ? <tr><td colSpan={4} className="muted">Nenhuma tentativa recusada registrada.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
