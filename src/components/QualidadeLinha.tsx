import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Copy, Check } from "lucide-react";
import { api, errorMessage } from "../services/api";
import { haQuanto, type RetornoLigacao } from "../services/retornosLigacao";
import { formatarTelefone } from "../services/chamador";

// Administração > Telefone: qualidade da linha (falhas das ligações de saída) e retornos de ligações perdidas em aberto.
interface Grupo { chave: string | number; total: number; falhou: number; taxa: number }
interface Qualidade {
  dias: number; total: number; falhou: number; taxaFalha: number; atendidas: number;
  classes: { linha: number; regra: number; destino: number; outros: number; sem_codigo: number };
  comCodigo: number; semCodigo: number; taxaLinha: number | null;
  codigos: { codigo: number; n: number; classe: string }[];
  porHora: Grupo[]; porDia: Grupo[]; porPessoa: Grupo[]; picos: Grupo[]; textoOperadora: string;
}
const msgDe = (e: unknown) => (isAxiosError(e) && e.response?.data?.error ? String(e.response.data.error) : errorMessage(e));
const pct = (n: number) => `${String(n).replace(".", ",")}%`;
const CLASSE: Record<string, string> = { linha: "Linha / central", regra: "Autorização ou bloqueio", destino: "Destino", outros: "Outros", sem_codigo: "Sem código (antes da atualização)" };

/** Barras simples: a altura é a taxa de falha; o número de baixo é o total de ligações. */
function Barras({ dados, rotulo }: { dados: Grupo[]; rotulo: (g: Grupo) => string }) {
  const max = Math.max(10, ...dados.map((g) => g.taxa));
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 110, overflowX: "auto", paddingBottom: 2 }} role="img" aria-label="Taxa de falha">
      {dados.map((g) => (
        <div key={String(g.chave)} title={`${rotulo(g)}: ${g.falhou} de ${g.total} (${pct(g.taxa)})`} style={{ display: "grid", gap: 2, justifyItems: "center", minWidth: 26 }}>
          <small style={{ fontSize: 10, color: "var(--ink-3)" }}>{g.total >= 5 ? Math.round(g.taxa) : ""}</small>
          <div style={{ width: 18, height: `${Math.max(3, (g.taxa / max) * 70)}px`, borderRadius: 3, background: g.taxa >= 30 ? "var(--crit)" : g.taxa >= 15 ? "var(--warn)" : "var(--primary)", opacity: g.total < 5 ? 0.35 : 1 }} />
          <small style={{ fontSize: 10 }}>{rotulo(g)}</small>
          <small style={{ fontSize: 9, color: "var(--ink-3)" }}>{g.total}</small>
        </div>
      ))}
    </div>
  );
}

export function QualidadeLinha() {
  const [dias, setDias] = useState(14);
  const [copiado, setCopiado] = useState(false);
  const q = useQuery({ queryKey: ["admin", "phone", "qualidade", dias], queryFn: async () => (await api.get<Qualidade>("/admin/phone/qualidade", { params: { dias } })).data, staleTime: 60_000 });
  const d = q.data;
  const copiar = () => { if (d) void navigator.clipboard?.writeText(d.textoOperadora).then(() => { setCopiado(true); window.setTimeout(() => setCopiado(false), 1800); }).catch(() => {}); };
  return (
    <>
      <h3 className="iaadm-h">Qualidade da linha</h3>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
        {[7, 14, 30].map((n) => <button key={n} type="button" className="versoes-filtros-botao" aria-pressed={dias === n} onClick={() => setDias(n)}>{n} dias</button>)}
        <button type="button" className="versoes-filtros-botao" disabled={!d} onClick={copiar} title="Texto só com números, sem nomes, para mandar à operadora">
          {copiado ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />} {copiado ? "Copiado" : "Copiar resumo para a operadora"}
        </button>
      </div>
      {q.isLoading ? <p className="muted">Calculando…</p> : null}
      {q.isError ? <p role="alert" className="iaadm-erro">{msgDe(q.error)}</p> : null}
      {d ? (
        <div style={{ display: "grid", gap: 14 }}>
          <p style={{ margin: 0 }}>
            <b>{d.total}</b> ligações de saída nos últimos {d.dias} dias · <b>{d.falhou}</b> com erro (<b>{pct(d.taxaFalha)}</b>) · {d.atendidas} atendidas.
          </p>
          <p className="muted iaadm-nota" style={{ margin: 0 }}>
            "Com erro" inclui número inexistente, ocupado ou desligado, que não são defeito da operadora. Só os erros de <b>Linha / central</b> (timeout, erro interno, central fora) apontam para ela.
            {d.semCodigo > 0 ? ` ${d.semCodigo} das ${d.falhou} falhas são de antes do código de erro ser guardado e não podem ser classificadas.` : ""}
          </p>
          <div>
            <b>Por tipo de erro</b>
            <ul style={{ margin: "4px 0 0", padding: 0, listStyle: "none", display: "grid", gap: 2 }}>
              {(["linha", "regra", "destino", "outros", "sem_codigo"] as const).map((k) => <li key={k}>{CLASSE[k]}: <b>{d.classes[k]}</b>{k !== "sem_codigo" && d.codigos.filter((c) => c.classe === k).length ? <span className="muted"> ({d.codigos.filter((c) => c.classe === k).map((c) => `${c.codigo}: ${c.n}x`).join(", ")})</span> : null}</li>)}
            </ul>
          </div>
          <div><b>Taxa de falha por hora do dia</b> <small className="muted">(horário de Brasília; número = % de falhas, embaixo = ligações)</small><Barras dados={d.porHora} rotulo={(g) => `${String(g.chave).padStart(2, "0")}h`} /></div>
          <div><b>Por dia</b><Barras dados={d.porDia} rotulo={(g) => String(g.chave).slice(8, 10) + "/" + String(g.chave).slice(5, 7)} /></div>
          <div className="versoes-tabela-caixa">
            <table className="versoes-tabela">
              <thead><tr><th>Pessoa</th><th>Saídas</th><th>Com erro</th><th>Taxa</th></tr></thead>
              <tbody>{d.porPessoa.slice(0, 20).map((g) => <tr key={String(g.chave)}><td>{g.chave}</td><td>{g.total}</td><td>{g.falhou}</td><td style={g.taxa >= 30 ? { color: "var(--crit)", fontWeight: 600 } : undefined}>{pct(g.taxa)}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      ) : null}
    </>
  );
}

export function RetornosAbertos() {
  const cliente = useQueryClient();
  const q = useQuery({ queryKey: ["admin", "phone", "retornos"], queryFn: async () => (await api.get<{ retornos: RetornoLigacao[] }>("/admin/phone/retornos")).data.retornos, refetchInterval: 60_000 });
  const dispensar = useMutation({
    mutationFn: async (id: number) => (await api.post(`/admin/phone/retornos/${id}/dispensar`)).data,
    onSuccess: () => { void cliente.invalidateQueries({ queryKey: ["admin", "phone", "retornos"] }); },
  });
  const lista = q.data ?? [];
  return (
    <>
      <h3 className="iaadm-h">Retornos em aberto{q.data ? ` · ${lista.length}${lista.some((r) => r.atrasada) ? ` (${lista.filter((r) => r.atrasada).length} atrasados)` : ""}` : ""}</h3>
      <p className="muted iaadm-nota">Ligações de clientes que ninguém atendeu e que ainda não tiveram conversa depois. Some sozinho quando alguém liga de volta e é atendido. Prazo de 30 minutos.</p>
      {q.isError ? <p role="alert" className="iaadm-erro">{msgDe(q.error)}</p> : null}
      <div className="versoes-tabela-caixa">
        <table className="versoes-tabela">
          <thead><tr><th>Ramal de</th><th>Número</th><th>Situação</th><th>Quando</th><th>Prazo</th><th /></tr></thead>
          <tbody>
            {lista.map((r) => (
              <tr key={r.callId}>
                <td>{r.nome || "—"}</td>
                <td>{formatarTelefone(r.numero)}</td>
                <td>{r.vezes > 1 ? `${r.vezes} ligações sem resposta` : "1 ligação sem resposta"}{r.tentativasDeRetorno ? ` · ${r.tentativasDeRetorno} retorno(s) sem resposta` : ""}</td>
                <td>{haQuanto(r.ultimaEm)}</td>
                <td style={r.atrasada ? { color: "var(--crit)", fontWeight: 600 } : undefined}>{r.atrasada ? `atrasado há ${r.atrasadaMin} min` : "no prazo"}</td>
                <td><button type="button" className="versoes-filtros-botao" disabled={dispensar.isPending} onClick={() => dispensar.mutate(r.callId)}>Dispensar</button></td>
              </tr>
            ))}
            {q.data && !lista.length ? <tr><td colSpan={6} className="muted">Nenhum retorno pendente.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </>
  );
}
