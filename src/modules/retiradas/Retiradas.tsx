import { useEffect, useMemo, useRef, useState } from "react";
import { clsx } from "clsx";
import { Download, FileUp, PackageMinus, Upload } from "lucide-react";
import { Panel, PageHeader } from "../../components/ui/primitives";
import { useSession } from "../../stores/workspace";
import { STATUS, abaComOrdens, lerAba, norm, prepararImportacao, type Estado, type Lida, type Ordem, type Tipo } from "./importCore";
import "./retiradas.css";

// Mesma chave do painel original: os dados ficam neste computador (como no site). Use o backup para transferir.
const CHAVE = "painel-ordens-v1";
const CORES = ["#e9b85e", "#649aff", "#50ceae", "#c491ef", "#6bd39d"];
const VAZIO: Estado = { orders: [], sheets: [] };

function ler(): Estado {
  try { return JSON.parse(localStorage.getItem(CHAVE) || "null") || VAZIO; } catch { return VAZIO; }
}

export default function Retiradas() {
  const nome = useSession((s) => s.user?.nome) || "Sem nome";
  const [estado, setEstado] = useState<Estado>(ler);
  const [tipo, setTipo] = useState<Tipo>("retirada");
  const [filtro, setFiltro] = useState("");
  const [busca, setBusca] = useState("");
  const [pop, setPop] = useState("");
  const [planilha, setPlanilha] = useState("");
  const [aberta, setAberta] = useState<string | null>(null);
  const [dialogo, setDialogo] = useState<"importar" | "planilhas" | null>(null);
  const [aviso, setAviso] = useState("");
  const backupRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(""), 6000); return () => clearTimeout(t); }, [aviso]);

  function gravar(novo: Estado) {
    try { localStorage.setItem(CHAVE, JSON.stringify(novo)); } catch { setAviso("Não foi possível salvar. Exporte um backup antes de fechar."); return false; }
    setEstado(novo);
    return true;
  }

  const doTipo = useMemo(() => estado.orders.filter((o) => o.type === tipo), [estado, tipo]);
  const pops = useMemo(() => [...new Set(doTipo.map((o) => o.pop).filter(Boolean))].sort(), [doTipo]);
  const lista = useMemo(() => {
    const q = norm(busca);
    return doTipo.filter((o) => (!filtro || o.status === filtro) && (!pop || o.pop === pop) && (!planilha || o.sheetId === planilha) && norm(Object.values(o.data).join(" ")).includes(q));
  }, [doTipo, filtro, pop, planilha, busca]);
  const repetido = (o: Ordem) => !Object.values(o.data).some((v) => norm(v).includes("twistnet")) && !!o.contract && estado.orders.filter((x) => x.sheetId === o.sheetId && x.contract === o.contract).length > 1;
  const nomePlanilha = (id: string) => estado.sheets.find((s) => s.id === id)?.name || "—";

  function mudarStatus(id: string, status: string) {
    gravar({ ...estado, orders: estado.orders.map((o) => o.id === id ? { ...o, status, history: [...o.history, { at: new Date().toISOString(), by: nome, text: `Status: ${o.status} → ${status}` }] } : o) });
  }
  function trocarTipo(t: Tipo) { setTipo(t); setFiltro(""); setPop(""); setPlanilha(""); }
  function limpar() { setFiltro(""); setBusca(""); setPop(""); setPlanilha(""); }

  async function exportar() {
    if (!lista.length) { setAviso("Nenhuma ordem para exportar."); return; }
    const XLSX = await import("xlsx");
    const linhas = lista.map((o) => ({ ...o.data, "Status no painel": o.status, "Observação no painel": o.note, "Planilha de origem": nomePlanilha(o.sheetId) }));
    const w = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(w, XLSX.utils.json_to_sheet(linhas), "Ordens");
    XLSX.writeFile(w, `${tipo}-${new Date().toISOString().slice(0, 10)}.xlsx`);
  }
  function backup() {
    const a = document.createElement("a");
    const url = URL.createObjectURL(new Blob([JSON.stringify(estado, null, 2)], { type: "application/json" }));
    a.href = url; a.download = "backup-painel.json"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function restaurar(f?: File) {
    if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (!Array.isArray(d.orders) || !Array.isArray(d.sheets) || !d.orders.every((o: Ordem) => o.id && o.data && Array.isArray(o.history) && STATUS[o.type]?.includes(o.status))) throw Error();
      if (!window.confirm("Substituir os dados atuais pelos dados deste backup?")) return;
      if (gravar(d)) setAviso("Backup restaurado.");
    } catch { setAviso("Arquivo de backup inválido."); }
  }

  const aberto = estado.orders.find((o) => o.id === aberta);

  return (
    <div className="page rt-page">
      <PageHeader
        icon={PackageMinus}
        title="Retiradas e Cancelamentos"
        description="Acompanhe cada ordem, do envio à conclusão."
        actions={
          <>
            <button type="button" className="btn" onClick={() => setDialogo("planilhas")}>Planilhas</button>
            <button type="button" className="btn" onClick={() => void exportar()}><Download size={14} /> Exportar Excel</button>
            <button type="button" className="btn btn--primary" onClick={() => setDialogo("importar")}><Upload size={14} /> Enviar planilha</button>
          </>
        }
      />
      <div className="rt-abas" role="tablist">
        {(["retirada", "cancelamento"] as Tipo[]).map((t) => (
          <button key={t} role="tab" aria-selected={tipo === t} className={clsx("rt-aba", tipo === t && "on")} onClick={() => trocarTipo(t)}>{t === "retirada" ? "Retiradas" : "Cancelamentos"}</button>
        ))}
        <span className="grow" />
        <span className="rt-msg">{doTipo.length} ordens • {estado.sheets.filter((s) => s.type === tipo).length} planilhas</span>
      </div>
      <div className="rt-stats">
        {STATUS[tipo].map((s, i) => (
          <button key={s} className={clsx("rt-stat", filtro === s && "on")} style={{ ["--cor" as string]: CORES[i] }} aria-pressed={filtro === s} onClick={() => setFiltro(filtro === s ? "" : s)}>
            <span>{s}</span><strong>{doTipo.filter((o) => o.status === s).length}</strong>
          </button>
        ))}
      </div>
      <Panel title="Ordens">
        <div className="rt-filtros">
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar contrato, cliente ou qualquer dado…" aria-label="Buscar ordens" />
          <select value={pop} onChange={(e) => setPop(e.target.value)} aria-label="Filtrar POP"><option value="">Todos os POPs</option>{pops.map((p) => <option key={p}>{p}</option>)}</select>
          <select value={planilha} onChange={(e) => setPlanilha(e.target.value)} aria-label="Filtrar planilha"><option value="">Todas as planilhas</option>{estado.sheets.filter((s) => s.type === tipo).map((s) => <option key={s.id} value={s.id}>{s.name} · {s.tab}</option>)}</select>
          <button type="button" className="btn" onClick={limpar}>Limpar filtros</button>
        </div>
        {lista.length ? (
          <div className="rt-scroll">
            <table className="rt-tabela">
              <thead><tr><th>CONTRATO</th><th>CLIENTE</th><th>POP / EMPRESA</th><th>PLANILHA</th><th>STATUS</th></tr></thead>
              <tbody>
                {lista.map((o) => (
                  <tr key={o.id} tabIndex={0} onClick={() => setAberta(o.id)} onKeyDown={(e) => e.key === "Enter" && setAberta(o.id)} aria-label={`Abrir ordem ${o.contract}`}>
                    <td>{o.contract || "Sem contrato"}{repetido(o) ? <span className="rt-rep">Repetido nesta aba</span> : null}</td>
                    <td>{o.client || "Não informado"}</td>
                    <td>{o.pop || "—"}</td>
                    <td>{nomePlanilha(o.sheetId)}</td>
                    <td onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                      <select value={o.status} style={{ ["--cor" as string]: CORES[STATUS[tipo].indexOf(o.status)] }} aria-label={`Status do contrato ${o.contract}`} onChange={(e) => mudarStatus(o.id, e.target.value)}>
                        {STATUS[tipo].map((s) => <option key={s}>{s}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rt-vazio">
            <h2>{doTipo.length ? "Nenhuma ordem encontrada" : "Suas ordens começam aqui"}</h2>
            <p>{doTipo.length ? "Experimente alterar a busca ou limpar os filtros." : "Envie uma planilha Excel para organizar e acompanhar o trabalho."}</p>
            {!doTipo.length ? <button type="button" className="btn btn--primary" onClick={() => setDialogo("importar")}>Enviar primeira planilha</button> : null}
          </div>
        )}
        <div className="rt-rodape">{lista.length} de {doTipo.length} ordens</div>
      </Panel>
      <div className="rt-abas">
        <button type="button" className="btn" onClick={backup}>Salvar backup</button>
        <button type="button" className="btn" onClick={() => backupRef.current?.click()}>Restaurar backup</button>
        <input ref={backupRef} type="file" accept=".json" hidden onChange={(e) => { void restaurar(e.target.files?.[0]); e.target.value = ""; }} />
        <span className="rt-msg">Histórico e alterações ficam guardados neste computador. Use o backup para transferir os dados.</span>
      </div>

      {aberto ? <Detalhe ordem={aberto} nome={nome} fechar={() => setAberta(null)} mudarStatus={mudarStatus} salvarNota={(nota) => gravar({ ...estado, orders: estado.orders.map((o) => o.id === aberto.id ? { ...o, note: nota, history: [...o.history, { at: new Date().toISOString(), by: nome, text: "Observação salva: " + nota }] } : o) }) && setAviso("Observação salva")} /> : null}
      {dialogo === "planilhas" ? (
        <Modal titulo="Planilhas enviadas" fechar={() => setDialogo(null)}>
          {estado.sheets.length ? estado.sheets.map((s) => (
            <div key={s.id} className="rt-item">
              <div>{s.name}<small>{s.tab} · {s.type} · {estado.orders.filter((o) => o.sheetId === s.id).length} ordens</small></div>
              <button type="button" className="btn" onClick={() => { if (!window.confirm("Remover esta planilha e todas as suas ordens e históricos?")) return; gravar({ orders: estado.orders.filter((o) => o.sheetId !== s.id), sheets: estado.sheets.filter((x) => x.id !== s.id) }); setDialogo(null); }}>Remover</button>
            </div>
          )) : <p className="rt-msg">Nenhuma planilha enviada.</p>}
        </Modal>
      ) : null}
      {dialogo === "importar" ? (
        <Importar tipoInicial={tipo} estado={estado} fechar={() => setDialogo(null)} concluir={(novo, t, msg) => { if (gravar(novo)) { trocarTipo(t); setDialogo(null); setAviso(msg); } }} />
      ) : null}
      {aviso ? <div className="rt-aviso" role="status">{aviso}</div> : null}
    </div>
  );
}

function Modal({ titulo, fechar, children }: { titulo: string; fechar: () => void; children: React.ReactNode }) {
  useEffect(() => { const f = (e: KeyboardEvent) => e.key === "Escape" && fechar(); window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, [fechar]);
  return (
    <div className="rt-fundo" onMouseDown={(e) => e.target === e.currentTarget && fechar()}>
      <div className="rt-modal" role="dialog" aria-modal="true" aria-label={titulo}>
        <div className="rt-topo"><h2>{titulo}</h2><button type="button" className="btn" onClick={fechar} aria-label="Fechar">×</button></div>
        {children}
      </div>
    </div>
  );
}

function Detalhe({ ordem, nome, fechar, mudarStatus, salvarNota }: { ordem: Ordem; nome: string; fechar: () => void; mudarStatus: (id: string, s: string) => void; salvarNota: (n: string) => unknown }) {
  const [nota, setNota] = useState(ordem.note || "");
  return (
    <Modal titulo={`Contrato ${ordem.contract || "sem número"}`} fechar={fechar}>
      <div className="rt-campos">{Object.entries(ordem.data).map(([k, v]) => <div key={k}><span>{k}</span>{v}</div>)}</div>
      <label>Status
        <select value={ordem.status} onChange={(e) => mudarStatus(ordem.id, e.target.value)}>{STATUS[ordem.type].map((s) => <option key={s}>{s}</option>)}</select>
      </label>
      <label>Observação<textarea rows={3} value={nota} onChange={(e) => setNota(e.target.value)} /></label>
      <button type="button" className="btn btn--primary" onClick={() => salvarNota(nota)}>Salvar observação</button>
      <p className="rt-msg">Alterações serão registradas em nome de {nome}.</p>
      <h3>Histórico</h3>
      {ordem.history.slice().reverse().map((h, i) => <div key={i} className="rt-hist">{h.text}<p>{h.by} · {new Date(h.at).toLocaleString("pt-BR")}</p></div>)}
    </Modal>
  );
}

function Importar({ tipoInicial, estado, fechar, concluir }: { tipoInicial: Tipo; estado: Estado; fechar: () => void; concluir: (e: Estado, t: Tipo, msg: string) => void }) {
  const [t, setT] = useState<Tipo>(tipoInicial);
  const [nomeArq, setNomeArq] = useState("");
  const [wb, setWb] = useState<import("xlsx").WorkBook | null>(null);
  const [aba, setAba] = useState("");
  const [info, setInfo] = useState("");
  const seq = useRef(0);
  const xlsx = useRef<typeof import("xlsx") | null>(null);

  const { lida, erro } = useMemo((): { lida: Lida | null; erro: string } => {
    if (!wb || !aba || !xlsx.current) return { lida: null, erro: "" };
    try { return { lida: lerAba(xlsx.current, wb.Sheets[aba]), erro: "" }; } catch (e) { return { lida: null, erro: (e as Error).message }; }
  }, [wb, aba]);
  const previa = useMemo(() => lida ? prepararImportacao(lida, estado.orders, t, "previa", () => "", "") : null, [lida, estado.orders, t]);

  async function carregar(f?: File) {
    if (!f) return;
    const n = ++seq.current;
    setWb(null); setAba(""); setInfo("Lendo planilha…");
    try {
      if (!/\.(xlsx|xls|csv)$/i.test(f.name)) throw Error("Escolha um arquivo .xlsx, .xls ou .csv.");
      xlsx.current ??= await import("xlsx");
      const livro = xlsx.current.read(await f.arrayBuffer(), { type: "array", cellDates: true });
      if (n !== seq.current) return;
      if (!livro.SheetNames.length) throw Error("O arquivo não contém abas.");
      setNomeArq(f.name); setWb(livro); setAba(abaComOrdens(xlsx.current, livro)); setInfo("");
      if (norm(f.name).includes("cancelamento")) setT("cancelamento"); else if (norm(f.name).includes("retirada")) setT("retirada");
    } catch (e) { if (n === seq.current) setInfo("Não foi possível ler a planilha. " + (e as Error).message); }
  }
  function enviar() {
    if (!lida || !previa?.orders.length) return;
    const sid = crypto.randomUUID(), at = new Date().toISOString();
    const { orders, skipped } = prepararImportacao(lida, estado.orders, t, sid, () => crypto.randomUUID(), at);
    concluir({ sheets: [...estado.sheets, { id: sid, name: nomeArq, tab: aba, type: t, at }], orders: [...estado.orders, ...orders] }, t, `${orders.length} ordens importadas; ${skipped} contratos existentes ignorados.`);
  }
  const texto = erro || info || (lida && previa ? `${nomeArq} • Cabeçalhos na linha ${lida.headerRow}. ${lida.rows.length} ordens encontradas; ${previa.orders.length} novas e ${previa.skipped} já existentes.${lida.ignored ? ` ${lida.ignored} linhas sem contrato ou de total ignoradas.` : ""}` : "");

  return (
    <Modal titulo="Enviar planilha" fechar={fechar}>
      <p className="rt-msg">Selecione o tipo de ordem e envie um arquivo .xlsx, .xls ou .csv.</p>
      <div className="rt-form" style={{ display: "grid", gap: "var(--sp-3)" }}>
        <label>Tipo
          <select value={t} onChange={(e) => setT(e.target.value as Tipo)}><option value="retirada">Retirada de equipamento</option><option value="cancelamento">Cancelamento de contrato</option></select>
        </label>
        <label className="rt-drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void carregar(e.dataTransfer.files[0]); }}>
          <FileUp size={18} /> Arraste a planilha aqui ou clique para selecionar
          <input type="file" accept=".xlsx,.xls,.csv" hidden onChange={(e) => void carregar(e.target.files?.[0])} />
        </label>
        {wb ? <label>Aba<select value={aba} onChange={(e) => setAba(e.target.value)}>{wb.SheetNames.map((s) => <option key={s}>{s}</option>)}</select></label> : null}
        <p className="rt-msg" role="status">{texto}</p>
        {lida?.rows.length ? (
          <table className="rt-tabela"><thead><tr><th>CONTRATO</th><th>CLIENTE</th><th>POP</th></tr></thead>
            <tbody>{lida.rows.slice(0, 3).map((o, i) => <tr key={i}><td>{o.contract}</td><td>{o.client || "—"}</td><td>{o.pop || "—"}</td></tr>)}</tbody></table>
        ) : null}
        <button type="button" className="btn btn--primary" disabled={!previa?.orders.length} onClick={enviar}>{previa ? (previa.orders.length ? `Importar ${previa.orders.length} ordens` : "Nenhuma ordem nova") : "Importar ordens"}</button>
      </div>
    </Modal>
  );
}
