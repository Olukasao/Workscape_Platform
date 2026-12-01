import { Phone, UserSearch, X } from "lucide-react";
import { formatarTelefone } from "../services/chamador";
import { fichaDisponivel } from "../services/fichaAuto";
import { haQuanto, useDispensarRetorno, useRetornos, type RetornoLigacao } from "../services/retornosLigacao";

const motivo = (r: string) => (r === "rejeitada" ? "recusada" : r === "nao_perturbe" ? "recusada (Não perturbe)" : "perdida");

/** Fila de retorno do ramal: ligações externas que ninguém atendeu. Some sozinha quando alguém conversa com o número. */
export default function RetornosTelefone({ podeLigar, aoLigar }: { podeLigar: boolean; aoLigar: (numero: string) => void }) {
  const q = useRetornos();
  const dispensar = useDispensarRetorno();
  const lista = q.data ?? [];
  const verCliente = (r: RetornoLigacao) => { void window.desktop?.fichaAbrir?.({ numero: r.numero, nome: "", direcao: "out", estado: "chamando", atendidaMs: null }).catch(() => undefined); };
  if (q.isLoading) return <p className="telefone-retorno-vazio">Carregando…</p>;
  if (q.isError) return <p role="alert" className="telefone-retorno-vazio">Não foi possível carregar os retornos agora.</p>;
  if (!lista.length) return <p className="telefone-retorno-vazio">Nenhum retorno pendente. Quando uma ligação de cliente ficar sem resposta, ela aparece aqui até alguém conversar com o número.</p>;
  return (
    <ul className="telefone-retornos" aria-label="Retornos pendentes">
      {lista.map((r) => (
        <li key={r.callId} className={`telefone-retorno${r.atrasada ? " atrasado" : ""}`}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "baseline" }}>
            <b>{formatarTelefone(r.numero)}</b>
            <small className="telefone-retorno-prazo">{r.atrasada ? `atrasado ${r.atrasadaMin < 60 ? `${r.atrasadaMin} min` : haQuanto(r.prazoEm).replace("há ", "")}` : "no prazo"}</small>
          </div>
          <small className="telefone-retorno-info">
            {r.vezes > 1 ? `${r.vezes} ligações ${motivo(r.resultado)}s, a última ${haQuanto(r.ultimaEm)}` : `Ligação ${motivo(r.resultado)} ${haQuanto(r.ultimaEm)}`}
            {r.tentativasDeRetorno ? ` · ${r.tentativasDeRetorno} retorno${r.tentativasDeRetorno === 1 ? "" : "s"} sem resposta` : ""}
          </small>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button type="button" className="telefone-retorno-botao" disabled={!podeLigar} onClick={() => aoLigar(r.numero)} title={podeLigar ? "Ligar de volta" : "Telefone não está conectado"}><Phone size={13} aria-hidden="true" /> Ligar</button>
            {fichaDisponivel() ? <button type="button" className="telefone-retorno-botao" onClick={() => verCliente(r)} title="Abre o cartão do cliente deste número"><UserSearch size={13} aria-hidden="true" /> Ver cliente</button> : null}
            <button type="button" className="telefone-retorno-botao" disabled={dispensar.isPending} onClick={() => dispensar.mutate(r.callId)} title="Tira da fila sem ligar (já resolvido por outro meio)"><X size={13} aria-hidden="true" /> Dispensar</button>
          </div>
        </li>
      ))}
    </ul>
  );
}
