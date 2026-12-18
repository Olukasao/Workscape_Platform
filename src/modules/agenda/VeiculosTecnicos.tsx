import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Navigation, RefreshCw, Save } from "lucide-react";
import { clients, errorMessage } from "../../services/api";
import { useServers } from "../../stores/workspace";
import { Badge, EmptyState } from "../../components/ui/primitives";

// Agenda > Técnico ↔ Carro: troca (ou limpa) qual técnico está em cada veículo do
// mapa, igual à agenda web (Coordenador de Rota do site). A lista vem do RastreaMe;
// vincular/desvincular são escritas liberadas na política do app (electron/policy.ts)
// e identificadas pela sessão do usuário, como as outras alterações da agenda.
interface Veiculo {
  fonte: string;
  veiculoId: string;
  placa: string;
  nomeVeiculo: string;
  tecnicoId: string | null;
  tecnicoNome: string | null;
  endereco?: string;
  dataPosicao?: string | null;
}

const SEM = "__sem__";
const rotuloVeiculo = (v: Veiculo) => v.placa || v.nomeVeiculo || v.veiculoId || "Veículo";
const quando = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "—";

export default function VeiculosTecnicos({ active }: { active: boolean }) {
  const configured = !!useServers((s) => s.config.agenda);
  const cliente = useQueryClient();
  const [escolha, setEscolha] = useState<Record<string, string>>({});
  const [erro, setErro] = useState("");
  const [busca, setBusca] = useState("");

  const veiculos = useQuery({
    queryKey: ["agenda", "rastreame-veiculos"],
    enabled: configured && active,
    refetchInterval: active ? 60_000 : false,
    queryFn: async () =>
      ((await clients.agenda.get<{ veiculos: Veiculo[] }>("/agenda-tecnicos/coordenador-rota/rastreame/veiculos")).data.veiculos) || [],
  });

  const tecnicos = useQuery({
    queryKey: ["agenda", "coordenador-rota", "tecnicos-para-veiculos"],
    enabled: configured && active,
    queryFn: async () => {
      const dados = (await clients.agenda.get<{
        opcoes?: { tecnicosRastreame?: string[]; tecnicos?: string[] };
        tecnicos?: Array<{ id?: string | number; nome?: string }>;
      }>("/agenda-tecnicos/coordenador-rota")).data;
      // Lista canônica de técnicos para vincular: todos os com GPS (não só os que têm
      // chamado no dia). O id do técnico na agenda é o próprio nome.
      const nomes = dados.opcoes?.tecnicosRastreame || dados.opcoes?.tecnicos;
      if (Array.isArray(nomes) && nomes.length) {
        return [...new Set(nomes.map((n) => String(n || "").trim()).filter(Boolean))].map((n) => ({ id: n, nome: n }));
      }
      return (dados.tecnicos || [])
        .map((t) => ({ id: String(t.id ?? t.nome ?? ""), nome: String(t.nome ?? t.id ?? "") }))
        .filter((t) => t.id && t.nome);
    },
  });

  const salvar = useMutation({
    mutationFn: async ({ veiculo, tecnicoId, confirmarTroca }: { veiculo: Veiculo; tecnicoId: string; confirmarTroca?: boolean }) => {
      if (tecnicoId === SEM) {
        await clients.agenda.post("/agenda-tecnicos/coordenador-rota/rastreame/desvincular", {
          tecnicoId: veiculo.tecnicoId || "", fonte: veiculo.fonte, veiculoId: veiculo.veiculoId, placa: veiculo.placa,
        });
      } else {
        await clients.agenda.post("/agenda-tecnicos/coordenador-rota/rastreame/vincular", {
          tecnicoId, fonte: veiculo.fonte, veiculoId: veiculo.veiculoId, placa: veiculo.placa, nomeVeiculo: veiculo.nomeVeiculo,
          ...(confirmarTroca ? { confirmarTroca: true } : {}),
        });
      }
    },
    onSuccess: (_d, vars) => {
      setErro("");
      setEscolha((e) => { const c = { ...e }; delete c[vars.veiculo.veiculoId]; return c; });
      void cliente.invalidateQueries({ queryKey: ["agenda", "rastreame-veiculos"] });
    },
    onError: (e: unknown, vars) => {
      const conflito = (e as { response?: { data?: { conflito?: unknown } } })?.response?.data?.conflito;
      if (conflito && !vars.confirmarTroca && vars.tecnicoId !== SEM) {
        if (window.confirm("Esse carro já está com outro técnico. Passar para o técnico escolhido mesmo assim?")) {
          salvar.mutate({ ...vars, confirmarTroca: true });
          return;
        }
        return;
      }
      setErro(errorMessage(e));
    },
  });

  const lista = useMemo(() => {
    const t = busca.trim().toLocaleLowerCase("pt-BR");
    const vs = veiculos.data || [];
    if (!t) return vs;
    return vs.filter((v) => `${rotuloVeiculo(v)} ${v.tecnicoNome || ""} ${v.fonte}`.toLocaleLowerCase("pt-BR").includes(t));
  }, [veiculos.data, busca]);

  if (!configured)
    return (
      <EmptyState icon={Navigation} title="Conecte sua agenda">
        Configure o servidor da agenda em Configurações para gerenciar os veículos.
      </EmptyState>
    );

  return (
    <section className="versoes iaadm" aria-labelledby="veic-tec-titulo">
      <header className="versoes-topo">
        <div>
          <h2 id="veic-tec-titulo">Técnico ↔ Carro</h2>
          <p className="muted">Escolha qual técnico aparece em cada carro do mapa. A troca vale na hora para todo mundo.</p>
        </div>
        <button type="button" className="icon-button" aria-label="Atualizar" onClick={() => void veiculos.refetch()}>
          <RefreshCw size={16} className={veiculos.isFetching ? "animate-spin" : ""} />
        </button>
      </header>

      <form className="iaadm-nota" style={{ display: "flex", gap: 8, alignItems: "center" }} onSubmit={(e) => e.preventDefault()}>
        <input type="search" placeholder="Buscar carro ou técnico" value={busca} onChange={(e) => setBusca(e.target.value)} style={{ minWidth: 260, flex: 1 }} aria-label="Buscar" />
      </form>

      {erro ? <p role="alert" className="iaadm-erro">{erro}</p> : null}
      {veiculos.isError ? <p role="alert" className="iaadm-erro">{errorMessage(veiculos.error)}</p> : null}

      <div className="versoes-tabela-caixa">
        <table className="versoes-tabela">
          <thead>
            <tr><th>Carro</th><th>Técnico agora</th><th>Trocar para</th><th>Última posição</th><th /></tr>
          </thead>
          <tbody>
            {lista.map((v) => {
              const atual = v.tecnicoId ? String(v.tecnicoId) : SEM;
              const sel = escolha[v.veiculoId] ?? atual;
              const mudou = sel !== atual;
              return (
                <tr key={`${v.fonte}:${v.veiculoId}`}>
                  <td><strong>{rotuloVeiculo(v)}</strong>{v.nomeVeiculo && v.placa && v.nomeVeiculo !== v.placa ? <span className="muted"> · {v.nomeVeiculo}</span> : null}</td>
                  <td>{v.tecnicoNome || <Badge tone="warn">Sem técnico</Badge>}</td>
                  <td>
                    <select
                      value={sel}
                      onChange={(e) => setEscolha((c) => ({ ...c, [v.veiculoId]: e.target.value }))}
                      disabled={tecnicos.isLoading || salvar.isPending}
                    >
                      <option value={SEM}>— Sem técnico —</option>
                      {atual !== SEM && !(tecnicos.data || []).some((t) => t.id === atual) ? (
                        <option value={atual}>{v.tecnicoNome || atual}</option>
                      ) : null}
                      {(tecnicos.data || []).map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
                    </select>
                  </td>
                  <td>{quando(v.dataPosicao)}</td>
                  <td>
                    <button type="button" className="secondary-action" disabled={!mudou || salvar.isPending}
                      onClick={() => salvar.mutate({ veiculo: v, tecnicoId: sel })}>
                      <Save size={14} aria-hidden="true" /> Salvar
                    </button>
                  </td>
                </tr>
              );
            })}
            {veiculos.data && !lista.length ? <tr><td colSpan={5} className="muted">Nenhum carro encontrado.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
