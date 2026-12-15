import { AlertTriangle } from "lucide-react";
import type { OltSemColeta } from "../../services/redeOlt";

const dataCurta = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" });
const milhar = (n: number) => n.toLocaleString("pt-BR");

/** Aviso quando a OLT Cloud parou de ler o sinal de uma OLT inteira: o "sem leitura" desses clientes não é problema deles. */
export default function AvisoSemColeta({ olts }: { olts?: OltSemColeta[] }) {
  if (!olts?.length) return null;
  return (
    <div className="rede-sem-coleta" role="status">
      <AlertTriangle size={16} aria-hidden="true" />
      <div>
        <strong>{olts.length === 1 ? "A OLT Cloud não está lendo o sinal de uma OLT" : `A OLT Cloud não está lendo o sinal de ${olts.length} OLTs`}</strong>
        <ul>
          {olts.map((o) => (
            <li key={o.olt}>
              <b>{o.olt}</b>: {milhar(o.semSinal)} de {milhar(o.online)} clientes online sem leitura
              {o.nuncaLidos > o.semSinal / 2
                ? `; ${milhar(o.nuncaLidos)} nunca tiveram leitura${o.leituraTipica ? ` e as demais foram lidas por último por volta de ${dataCurta(o.leituraTipica)}` : ""}`
                : o.leituraTipica ? `; a maioria foi lida pela última vez em ${dataCurta(o.leituraTipica)}` : ""}.
            </li>
          ))}
        </ul>
        <small>O status (online/offline) continua certo. Esses clientes aparecem como “sem leitura” até a coleta voltar na OLT Cloud.</small>
      </div>
    </div>
  );
}
