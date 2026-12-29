import { useEffect, useRef, useState } from "react";
import { isAxiosError } from "axios";
import { Cable, Zap } from "lucide-react";
import { MiniMapa } from "./QuedaMassaAviso";
import { leituraQueda, useQuedasMassa } from "../services/redeOlt";
import "../styles/queda-massa.css";

const hora = (iso: string) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

/**
 * Botão da Agenda com as quedas em massa: passou o mouse, abre o mapa; tirou, some.
 * Some de vez para quem não tem acesso (o servidor responde 403).
 */
export default function QuedaMassaBotao() {
  const q = useQuedasMassa(true);
  const [aberto, setAberto] = useState(false);
  const [selecionada, setSelecionada] = useState<string | null>(null);
  const fechar = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(fechar.current), []);

  if (isAxiosError(q.error) && q.error.response?.status === 403) return null;
  if (!q.data?.configurada) return null;

  const quedas = q.data.quedas ?? [];
  const totalFora = quedas.reduce((s, x) => s + x.afetados, 0);
  const atual = quedas.find((x) => x.id === selecionada) ?? quedas[0];

  // Pequena folga ao sair: o mouse passa do botão para o painel sem ele fechar no caminho.
  const entrar = () => { window.clearTimeout(fechar.current); setAberto(true); };
  const sair = () => { window.clearTimeout(fechar.current); fechar.current = window.setTimeout(() => setAberto(false), 120); };

  return (
    <div className="qmb" onMouseEnter={entrar} onMouseLeave={sair} onFocus={entrar} onBlur={sair}>
      <button
        type="button"
        className={`qmb-botao${quedas.length ? " alerta" : ""}`}
        aria-expanded={aberto}
        aria-label={quedas.length ? `Quedas em massa: ${totalFora} clientes fora` : "Quedas em massa: nenhuma agora"}
      >
        {quedas.length ? <span className="qm-pulso" aria-hidden="true" /> : <span className="qmb-ok" aria-hidden="true" />}
        Quedas em massa
        {quedas.length ? <b>{totalFora}</b> : null}
      </button>

      {aberto ? (
        <div className="qmb-painel" role="dialog" aria-label="Mapa das quedas em massa">
          <div className="qmb-caixa">
          {!atual ? (
            <p className="qmb-vazio">Nenhuma queda em massa agora.</p>
          ) : (
            <>
              {quedas.length > 1 ? (
                <div className="qm-abas">
                  {quedas.slice(0, 8).map((x) => (
                    <button key={x.id} type="button" className={x.id === atual.id ? "on" : ""} onMouseEnter={() => setSelecionada(x.id)} onFocus={() => setSelecionada(x.id)}>
                      {x.tipo === "cto" ? x.nome.replace(/ · .*/, "") : x.nome} <b>{x.afetados}</b>
                    </button>
                  ))}
                </div>
              ) : null}
              <div className="qmb-corpo">
                <h3>{atual.nome}</h3>
                <p className="qm-numero">
                  <b>{atual.afetados}</b>{atual.total ? <> de {atual.total}</> : null} {atual.afetados === 1 ? "cliente fora do ar" : "clientes fora do ar"}
                </p>
                <p className={`qm-leitura ${atual.leitura}`}>
                  {atual.leitura === "energia" ? <Zap size={14} aria-hidden="true" /> : <Cable size={14} aria-hidden="true" />} {leituraQueda(atual)}
                </p>
                <p className="qm-detalhe">
                  Caiu às {hora(atual.inicio)}
                  {atual.pon ? <> · {atual.pon.olt} · PON {atual.pon.slotPon}</> : null}
                </p>
                {atual.pontos.length ? (
                  <div className="qm-mapa-area qmb-mapa"><MiniMapa q={atual} /></div>
                ) : (
                  <p className="qm-detalhe">Sem localização cadastrada para mostrar no mapa.</p>
                )}
              </div>
            </>
          )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
