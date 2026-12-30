import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ClienteLigacao } from "../services/clienteLigacao";
import { chaveAnotacao, type AnotacaoFicha, type FaturaAberta, type LinhaDoTempo } from "../services/fichaExtras";
import { CartaoCliente, Ocultos } from "./FichaClienteJanela";

/** Só lê o que foi colocado nele: no exemplo nenhuma consulta sai para o servidor, o SGP ou o telefone. */
function soLeitura() {
  const q = new QueryClient();
  const padrao = q.defaultQueryOptions.bind(q) as (o: object) => object;
  q.defaultQueryOptions = ((o: object) => ({ ...padrao(o), enabled: false, refetchInterval: false })) as typeof q.defaultQueryOptions;
  return q;
}

const CONTRATO = "0000";
const p2 = (n: number) => String(n).padStart(2, "0");
const dia = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
const data = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const as = (n: number, h: number, m = 0) => { const d = dia(n); d.setHours(h, m, 0, 0); return d.toISOString(); };

const cliente = (): ClienteLigacao => ({
  contrato: CONTRATO, nome: "Maria Exemplo", plano: "700 Mega", cidade: "Cidade Exemplo", situacao: "Ativo", clienteDesde: "2021-03-10",
  conexao: { status: "online", online: true, ultimaQueda: `${data(dia(-6))} 21:14`, onlineDesde: `${data(dia(-6))} 21:20`, sinalOnuDbm: -21.4, sinalOltDbm: -23.1, modelo: "ONU de exemplo", olt: "", porta: "", leituraEm: null },
  financeiro: { emAberto: 99.9, titulosAReceber: 2, vencimentoDia: 10, promessasMes: 0, isento: false },
  contatos: [{ tipo: "telefone", valor: "(11) 90000-0000" }, { tipo: "email", valor: "maria@exemplo.com.br" }],
  chamados: [], totalChamados: null,
});

function montar() {
  const q = soLeitura();
  const fatura = (id: string, d: Date, vencida: boolean): FaturaAberta => ({ id, vencimento: data(d), valor: 99.9, vencida, pix: "exemplo", linhaDigitavel: "exemplo", link: "https://exemplo.com.br" });
  q.setQueryData<AnotacaoFicha>(chaveAnotacao(CONTRATO), { texto: "Só atende depois das 18h", versao: 1, autor: "Ana", em: as(-3, 10, 20) });
  q.setQueryData<{ total: number; itens: FaturaAberta[] }>(["ficha-faturas", CONTRATO], { total: 2, itens: [fatura("1", dia(-5), true), fatura("2", dia(25), false)] });
  q.setQueryData<LinhaDoTempo>(["ficha-linha-do-tempo", CONTRATO], { dias: 180, faltou: [], itens: [
    { id: "3", tipo: "wifi", em: as(-1, 15, 6), quem: "Ana", texto: "pediu a troca da senha do Wi-Fi" },
    { id: "2", tipo: "ligacao", em: as(-1, 15), quem: "Ana", direcao: "in", resultado: "atendida", duracaoSeg: 260 },
    { id: "1", tipo: "recado", em: as(-3, 10, 22), quem: "Ana", para: "Rafa", texto: "cliente ligou 3 vezes, vê o sinal" },
  ] });
  q.setQueryData(["ficha-modulos"], true);
  q.setQueryData(["ficha-telefone"], true);
  return q;
}

/** Cliente inventado para o tutorial. `inert`: nada nele pode ser clicado nem alcançado pelo teclado. */
export function ExemploFicha() {
  const [q] = useState(montar);
  const [c] = useState(cliente);
  return (
    <QueryClientProvider client={q}>
      <Ocultos.Provider value={[]}>
        <div ref={(el) => { if (el) el.inert = true; }}><CartaoCliente c={c} /></div>
      </Ocultos.Provider>
    </QueryClientProvider>
  );
}
