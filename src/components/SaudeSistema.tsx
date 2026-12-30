import { useMutation, useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { LoaderCircle, Smartphone } from "lucide-react";
import { api, errorMessage } from "../services/api";
import { atras, duracao, resumoParadas, tamanho, type Celular, type Copia, type Estado, type Servico, type Sistema } from "../services/saudeSistema";

const PALAVRA: Record<Estado, string> = { ok: "Certo", lento: "Atenção", falha: "Problema" };
const msgDe = (e: unknown) => (isAxiosError(e) && e.response?.data?.error ? String(e.response.data.error) : errorMessage(e));
const diaHora = (iso: string) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(",", "");

export const useSaudeSistema = () => useQuery({ queryKey: ["admin", "saude-sistema"], queryFn: async () => (await api.get<Sistema>("/admin/saude/sistema")).data, refetchInterval: 30_000 });

function Medidor({ nome, uso, estado, detalhe }: { nome: string; uso: number; estado: Estado; detalhe: string }) {
  return (
    <div className={`saude-medidor ${estado}`}>
      <div className="saude-medidor-topo"><strong>{nome}</strong><span>{uso}%{estado !== "ok" ? <em>{PALAVRA[estado]}</em> : null}</span></div>
      <div className="saude-barra" role="meter" aria-label={nome} aria-valuemin={0} aria-valuemax={100} aria-valuenow={uso}><i style={{ width: `${Math.min(100, Math.max(1, uso))}%` }} /></div>
      <small>{detalhe}</small>
    </div>
  );
}

const TEXTO_CELULAR: Record<Celular["estado"], string> = {
  ligado: "Ligado. Se o servidor parar de responder por 5 minutos, o aviso chega no Telegram, e chega outro quando ele voltar.",
  "sem-telegram": "O site já acompanha o servidor, mas falta configurar o Telegram para receber o aviso.",
  "sem-sinal": "Desligado: o site não está recebendo o sinal deste servidor.",
  teste: "O ambiente de testes não manda avisos ao celular.",
};

function AvisoCelular({ celular }: { celular: Celular }) {
  const teste = useMutation({ mutationFn: async () => (await api.post("/admin/saude/testar-celular")).data });
  return (
    <section className={`saude-celular ${celular.estado === "ligado" ? "ok" : "lento"}`} aria-labelledby="saude-celular">
      <Smartphone size={20} aria-hidden="true" />
      <div>
        <h3 id="saude-celular">Aviso no celular</h3>
        <p>{TEXTO_CELULAR[celular.estado]}</p>
        <p role="status">{teste.isSuccess ? "Teste enviado. Confira o celular." : ""}</p>
        {teste.isError ? <p role="alert" className="form-error">{msgDe(teste.error)}</p> : null}
      </div>
      {celular.estado === "ligado" ? (
        <button type="button" className="saude-atualizar" disabled={teste.isPending} onClick={() => teste.mutate()}>
          {teste.isPending ? <LoaderCircle size={15} className="animate-spin" aria-hidden="true" /> : null} Enviar teste
        </button>
      ) : null}
    </section>
  );
}

function LinhaCopia({ c }: { c: Copia }) {
  return (
    <li className={`saude-linha ${c.estado}`}>
      <span className="saude-ponto" aria-hidden="true" />
      <div><strong>{c.nome}</strong><small>{c.em ? `${diaHora(c.em)} · ${tamanho(c.bytes)}` : "Nenhuma cópia encontrada"}</small></div>
      <span className="saude-valor">{c.em ? atras(c.em) : "Sem cópia"}</span>
    </li>
  );
}

function LinhaServico({ s }: { s: Servico }) {
  return (
    <li className={s.estado}>
      <span className="saude-ponto" aria-hidden="true" />
      <span>{s.nome}</span>
      <small>{s.estado === "falha" ? "Fora do ar" : s.estado === "parado" ? "Desligado de propósito" : s.noArMs ? `há ${duracao(s.noArMs)}` : "No ar"}</small>
    </li>
  );
}

/** Servidor, cópias de segurança, temperatura e serviços. */
export default function SaudeSistema() {
  const q = useSaudeSistema();
  const d = q.data;
  if (!d) return q.error ? <p role="alert" className="form-error">{msgDe(q.error)}</p> : <p className="muted" role="status">Lendo o servidor…</p>;
  const s = d.servidor;
  const producao = d.servicos.filter((x) => !x.teste);
  const teste = d.servicos.filter((x) => x.teste);
  const foraTeste = teste.filter((x) => x.estado === "falha").length;
  return (
    <div className="saude-sistema">
      {d.semLeitura.length ? <p role="alert" className="form-error">Sem leitura agora: {d.semLeitura.join(", ")}.</p> : null}
      <AvisoCelular celular={d.celular} />
      {s ? (
        <section aria-labelledby="saude-servidor">
          <h3 id="saude-servidor">Servidor <small>ligado há {duracao(Date.parse(d.verificadoEm) - Date.parse(s.ligadoDesde))}</small></h3>
          <div className="saude-medidores">
            <Medidor nome="Disco" uso={s.disco.uso} estado={s.disco.estado} detalhe={`${tamanho(s.disco.livre)} livres`} />
            <Medidor nome="Memória" uso={s.memoria.uso} estado={s.memoria.estado} detalhe={`${tamanho(s.memoria.usada)} de ${tamanho(s.memoria.total)}`} />
            <Medidor nome="Processador" uso={s.processador.uso} estado={s.processador.estado} detalhe={`${s.processador.nucleos} núcleos`} />
          </div>
        </section>
      ) : null}
      <div className="saude-colunas">
        <section aria-labelledby="saude-copias">
          <h3 id="saude-copias">Cópias de segurança</h3>
          <ul className="saude-linhas">{d.copias.map((c) => <LinhaCopia key={c.id} c={c} />)}</ul>
          <p className="muted saude-rodape">Ficam no mesmo disco do servidor. Os anexos do chat não entram.</p>
        </section>
        <section aria-labelledby="saude-paradas">
          <h3 id="saude-paradas">Paradas do servidor <small>30 dias</small></h3>
          {d.paradas ? (
            <>
              <p className="saude-paradas-resumo">{resumoParadas(d.paradas)}</p>
              <ul className="saude-linhas">
                {d.paradas.slice(0, 8).map((p) => (
                  <li key={p.caiuEm} className={`saude-linha ${p.planejada ? "parado" : "falha"}`}>
                    <span className="saude-ponto" aria-hidden="true" />
                    <div><strong>{diaHora(p.caiuEm)}</strong><small>{p.planejada ? "Reinício normal" : "Desligou de repente"}</small></div>
                    <span className="saude-valor">{duracao(p.duracaoMs)} fora</span>
                  </li>
                ))}
              </ul>
            </>
          ) : <p className="muted">Sem leitura agora.</p>}
        </section>
      </div>
      <section aria-labelledby="saude-temp">
        <h3 id="saude-temp">Temperatura dos POPs</h3>
        {d.temperatura.pops.length ? (
          <ul className="saude-pops">
            {d.temperatura.pops.map((p) => (
              <li key={p.pop} className={p.nivel === "critico" ? "falha" : p.nivel ? "lento" : "ok"}>
                <strong>{p.pop}</strong><span>{p.temperatura} °C</span><small>{p.nivel ? "Acima do normal" : "Normal"}: costuma ficar em {p.normal} °C</small>
              </li>
            ))}
          </ul>
        ) : <p className="muted">{d.temperatura.configurado ? "Sem leitura do Zabbix agora." : "O Zabbix não está configurado neste servidor."}</p>}
        <p className="muted saude-rodape">A máquina onde este servidor roda não tem sensor no Zabbix, então a temperatura dela não aparece aqui.</p>
      </section>
      <section aria-labelledby="saude-servicos">
        <h3 id="saude-servicos">Serviços <small>{producao.filter((x) => x.estado === "ok").length} no ar</small></h3>
        <ul className="saude-servicos">{producao.map((x) => <LinhaServico key={x.nome} s={x} />)}</ul>
        {teste.length ? (
          <details className="saude-teste">
            <summary>Serviços de teste: {foraTeste ? `${foraTeste} fora do ar` : `${teste.length} no ar`}</summary>
            <ul className="saude-servicos">{teste.map((x) => <LinhaServico key={x.nome} s={x} />)}</ul>
          </details>
        ) : null}
      </section>
    </div>
  );
}
