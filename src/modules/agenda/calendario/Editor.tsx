import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AtSign, Bold, CheckSquare, Highlighter, Italic, Link2, List, ListOrdered, Paperclip, Wrench, X } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Avatar } from "../../../components/ui/primitives";
import { errorMessage } from "../../../services/api";
import { BASE, api, avisarDigitando, chaves, usePessoas, type NotaAtiva, type Prioridade } from "./api";

const PRIORIDADES: [Prioridade, string][] = [["normal", "Normal"], ["importante", "Importante"], ["urgente", "Urgente"]];
const MAX = 8000;

type Props = {
  data: string;
  /** Editando uma anotação existente (só o autor chega aqui). */
  nota?: NotaAtiva;
  onPronto?: () => void;
  onCancelar?: () => void;
  autoFoco?: boolean;
};

const chaveLocal = (data: string) => `calendario:rascunho:${data}`;

export default function Editor({ data, nota, onPronto, onCancelar, autoFoco = false }: Props) {
  const qc = useQueryClient();
  const ref = useRef<HTMLTextAreaElement>(null);
  const [texto, setTexto] = useState(nota?.conteudo ?? "");
  const [prioridade, setPrioridade] = useState<Prioridade>(nota?.prioridade ?? "normal");
  const [os, setOs] = useState(nota?.os ?? "");
  const [lembrete, setLembrete] = useState(nota?.lembrete ?? "");
  const [repetir, setRepetir] = useState("");
  const [vezes, setVezes] = useState(4);
  const [arquivos, setArquivos] = useState<File[]>([]);
  const [mais, setMais] = useState(!!(nota?.os || nota?.lembrete));
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [conflito, setConflito] = useState<NotaAtiva | null>(null);
  const [mencao, setMencao] = useState<{ inicio: number; busca: string } | null>(null);
  const [rascunhoSalvo, setRascunhoSalvo] = useState(false);
  const pessoas = usePessoas(true);
  const novo = !nota;
  const rascunhoCarregado = useRef(false);

  // Rascunho: aparece de volta se a pessoa fechou sem publicar (no aparelho e no servidor).
  useEffect(() => {
    if (!novo) return;
    let vivo = true;
    rascunhoCarregado.current = false;
    const local = localStorage.getItem(chaveLocal(data));
    setTexto(local || "");
    if (local) rascunhoCarregado.current = true;
    else
      void api.get<{ rascunho: { conteudo: string } | null }>(`${BASE}/rascunho/${data}`)
        .then((r) => { if (vivo && r.data.rascunho?.conteudo) setTexto((t) => t || r.data.rascunho!.conteudo); })
        .catch(() => {})
        .finally(() => { if (vivo) rascunhoCarregado.current = true; });
    return () => { vivo = false; };
  }, [data, novo]);
  useEffect(() => {
    if (!novo || !rascunhoCarregado.current) return;
    if (texto.trim()) localStorage.setItem(chaveLocal(data), texto);
    else localStorage.removeItem(chaveLocal(data));
    setRascunhoSalvo(false);
    const t = setTimeout(() => {
      void api.put(`${BASE}/rascunho/${data}`, { conteudo: texto }).then(() => setRascunhoSalvo(!!texto.trim())).catch(() => {});
    }, 1500);
    return () => clearTimeout(t);
  }, [texto, data, novo]);
  useEffect(() => { if (autoFoco) ref.current?.focus(); }, [autoFoco]);

  const candidatos = useMemo(() => {
    if (!mencao) return [];
    const b = mencao.busca.toLocaleLowerCase("pt-BR");
    return (pessoas.data || []).filter((p) => p.nome.toLocaleLowerCase("pt-BR").includes(b)).slice(0, 6);
  }, [mencao, pessoas.data]);

  const mudar = (v: string) => {
    setTexto(v.slice(0, MAX));
    avisarDigitando(nota?.id);
    const el = ref.current;
    const pos = el?.selectionStart ?? v.length;
    const antes = v.slice(0, pos);
    const m = /(^|\s)@([^\s@[\]()]{0,30})$/.exec(antes);
    setMencao(m ? { inicio: pos - m[2].length - 1, busca: m[2] } : null);
  };

  /** Envolve a seleção (ou insere no cursor) com uma marcação. */
  const envolver = (antes: string, depois = antes, exemplo = "texto") => {
    const el = ref.current;
    if (!el) return;
    const [a, b] = [el.selectionStart, el.selectionEnd];
    const sel = texto.slice(a, b) || exemplo;
    const v = texto.slice(0, a) + antes + sel + depois + texto.slice(b);
    setTexto(v.slice(0, MAX));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + antes.length, a + antes.length + sel.length); });
  };
  /** Prefixa as linhas selecionadas (lista, checklist). */
  const prefixar = (prefixo: (i: number) => string) => {
    const el = ref.current;
    if (!el) return;
    const ini = texto.lastIndexOf("\n", el.selectionStart - 1) + 1;
    const fimIdx = texto.indexOf("\n", el.selectionEnd);
    const fim = fimIdx === -1 ? texto.length : fimIdx;
    const linhas = texto.slice(ini, fim).split("\n").map((l, i) => prefixo(i) + l.replace(/^(\s*([-•]|\d{1,3}[.)]|\[[ xX]\])\s)/, ""));
    const v = texto.slice(0, ini) + linhas.join("\n") + texto.slice(fim);
    setTexto(v.slice(0, MAX));
    requestAnimationFrame(() => el.focus());
  };
  const escolherPessoa = (p: { id: number; nome: string }) => {
    if (!mencao) return;
    const el = ref.current;
    const fim = el?.selectionStart ?? texto.length;
    const ins = `@[${p.nome}](u:${p.id}) `;
    const v = texto.slice(0, mencao.inicio) + ins + texto.slice(fim);
    setTexto(v.slice(0, MAX));
    setMencao(null);
    requestAnimationFrame(() => { el?.focus(); const c = mencao.inicio + ins.length; el?.setSelectionRange(c, c); });
  };

  const salvar = async (forcarVersao?: number) => {
    if (!texto.trim() || salvando) return;
    setSalvando(true);
    setErro("");
    try {
      let salva: NotaAtiva;
      if (nota) {
        salva = (await api.put<NotaAtiva>(`${BASE}/notas/${nota.id}`, { versao: forcarVersao ?? nota.versao, conteudo: texto, prioridade, os, lembrete })).data;
      } else {
        salva = (await api.post<NotaAtiva>(`${BASE}/notas`, { data, conteudo: texto, prioridade, os, lembrete, repetir, vezes })).data;
        localStorage.removeItem(chaveLocal(data));
      }
      for (const f of arquivos) {
        const form = new FormData();
        form.append("arquivo", f);
        try { await api.post(`${BASE}/notas/${salva.id}/anexos`, form, { timeout: 120_000 }); } catch (e) { setErro(`Anotação salva, mas o anexo "${f.name}" não foi: ${errorMessage(e)}`); }
      }
      void qc.invalidateQueries({ queryKey: chaves.dia(data) });
      void qc.invalidateQueries({ queryKey: chaves.mes(data.slice(0, 7)) });
      if (novo) { setTexto(""); setPrioridade("normal"); setOs(""); setLembrete(""); setRepetir(""); setArquivos([]); setMais(false); }
      setConflito(null);
      onPronto?.();
    } catch (e) {
      const r = (e as { response?: { status?: number; data?: { atual?: NotaAtiva } } }).response;
      if (r?.status === 409 && r.data?.atual) setConflito(r.data.atual);
      else setErro(errorMessage(e));
    } finally {
      setSalvando(false);
    }
  };

  const restante = MAX - texto.length;
  return (
    <div className={`cal-editor${novo ? "" : " is-edicao"}`}>
      <div className="cal-editor-barra" role="toolbar" aria-label="Formatação">
        <button type="button" title="Negrito" aria-label="Negrito" onClick={() => envolver("**")}><Bold size={14} /></button>
        <button type="button" title="Itálico" aria-label="Itálico" onClick={() => envolver("_")}><Italic size={14} /></button>
        <button type="button" title="Destacar" aria-label="Destacar" onClick={() => envolver("==")}><Highlighter size={14} /></button>
        <span className="cal-editor-sep" />
        <button type="button" title="Lista" aria-label="Lista" onClick={() => prefixar(() => "- ")}><List size={14} /></button>
        <button type="button" title="Lista numerada" aria-label="Lista numerada" onClick={() => prefixar((i) => `${i + 1}. `)}><ListOrdered size={14} /></button>
        <button type="button" title="Checklist" aria-label="Checklist" onClick={() => prefixar(() => "[ ] ")}><CheckSquare size={14} /></button>
        <span className="cal-editor-sep" />
        <button type="button" title="Link" aria-label="Link" onClick={() => envolver("", "", "https://")}><Link2 size={14} /></button>
        <button type="button" title="Mencionar alguém" aria-label="Mencionar alguém" onClick={() => { envolver("@", "", ""); setMencao({ inicio: (ref.current?.selectionStart ?? 1) - 1, busca: "" }); }}><AtSign size={14} /></button>
        <button type="button" title="Vincular OS" aria-label="Vincular OS" onClick={() => setMais(true)}><Wrench size={14} /></button>
        <label className="cal-editor-anexo" title="Anexar imagem ou PDF (até 10 MB)">
          <Paperclip size={14} />
          <input
            type="file"
            accept=".png,.jpg,.jpeg,.webp,.gif,.pdf"
            multiple
            onChange={(e) => { setArquivos((l) => [...l, ...Array.from(e.target.files || [])].slice(0, 5)); e.target.value = ""; }}
          />
        </label>
      </div>
      <div className="cal-editor-campo">
        <textarea
          ref={ref}
          value={texto}
          rows={novo ? 3 : 5}
          placeholder={novo ? "Anote algo para este dia. Use @ para chamar alguém e [ ] para criar tarefas." : ""}
          aria-label={novo ? "Nova anotação" : "Editar anotação"}
          onChange={(e) => mudar(e.target.value)}
          onKeyDown={(e) => {
            if (mencao && candidatos.length && (e.key === "Enter" || e.key === "Tab")) { e.preventDefault(); escolherPessoa(candidatos[0]); return; }
            if (e.key === "Escape") { if (mencao) setMencao(null); else onCancelar?.(); }
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void salvar(); }
          }}
        />
        {mencao && candidatos.length ? (
          <ul className="cal-mencoes" role="listbox" aria-label="Pessoas">
            {candidatos.map((p) => (
              <li key={p.id}>
                <button type="button" role="option" aria-selected="false" onMouseDown={(e) => { e.preventDefault(); escolherPessoa(p); }}>
                  <Avatar name={p.nome} src={p.avatar} size="xs" />
                  <span>{p.nome}</span>
                  {p.setor ? <small>{p.setor}</small> : null}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {arquivos.length ? (
        <ul className="cal-editor-arquivos">
          {arquivos.map((f, i) => (
            <li key={`${f.name}-${i}`}>
              <Paperclip size={12} /> {f.name}
              <button type="button" aria-label={`Tirar ${f.name}`} onClick={() => setArquivos((l) => l.filter((_, j) => j !== i))}><X size={12} /></button>
            </li>
          ))}
        </ul>
      ) : null}
      {mais ? (
        <div className="cal-editor-mais">
          <label>
            <span>OS</span>
            <input inputMode="numeric" placeholder="Número" value={os} maxLength={13} onChange={(e) => setOs(e.target.value.replace(/[^\d#]/g, ""))} />
          </label>
          <label>
            <span>Lembrete</span>
            <input type="datetime-local" value={lembrete} onChange={(e) => setLembrete(e.target.value)} />
          </label>
          {novo ? (
            <label>
              <span>Repetir</span>
              <select value={repetir} onChange={(e) => setRepetir(e.target.value)}>
                <option value="">Não repetir</option>
                <option value="diario">Todo dia</option>
                <option value="semanal">Toda semana</option>
                <option value="mensal">Todo mês</option>
              </select>
            </label>
          ) : null}
          {novo && repetir ? (
            <label>
              <span>Vezes</span>
              <input type="number" min={2} max={30} value={vezes} onChange={(e) => setVezes(Math.min(30, Math.max(2, Number(e.target.value) || 2)))} />
            </label>
          ) : null}
        </div>
      ) : null}
      {conflito ? (
        <div className="cal-conflito" role="alert">
          <p>Esta anotação mudou enquanto você editava (versão {conflito.versao}). Copie o que precisar antes de decidir.</p>
          <div>
            <Button size="sm" variant="outline" onClick={() => { setTexto(conflito.conteudo); setPrioridade(conflito.prioridade); setConflito(null); }}>Usar a versão atual</Button>
            <Button size="sm" onClick={() => void salvar(conflito.versao)}>Salvar a minha por cima</Button>
          </div>
        </div>
      ) : null}
      {erro ? <p className="cal-erro" role="alert">{erro}</p> : null}
      <div className="cal-editor-rodape">
        <div className="cal-prioridades" role="radiogroup" aria-label="Prioridade">
          {PRIORIDADES.map(([id, rotulo]) => (
            <button key={id} type="button" role="radio" aria-checked={prioridade === id} className={`cal-prio is-${id}`} onClick={() => setPrioridade(id)}>
              {rotulo}
            </button>
          ))}
        </div>
        {!mais ? <button type="button" className="cal-mais" onClick={() => setMais(true)}>OS, lembrete, repetir</button> : null}
        <span className="cal-editor-info" aria-live="polite">
          {restante < 500 ? `${restante} caracteres` : rascunhoSalvo ? "Rascunho salvo" : ""}
        </span>
        {onCancelar ? <Button size="sm" variant="ghost" onClick={onCancelar}>Cancelar</Button> : null}
        <Button size="sm" disabled={!texto.trim() || salvando} onClick={() => void salvar()} title="Ctrl+Enter">
          {salvando ? "Salvando…" : novo ? "Publicar no dia" : "Salvar edição"}
        </Button>
      </div>
    </div>
  );
}
