import { useCallback, useEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import { AlertTriangle, Check, FileVideo, ImagePlus, Loader2, UploadCloud, X } from "lucide-react";
import { errorMessage } from "../../services/api";
import { tamanhoLegivel, usePastas, usePublicar } from "./api";
import { MARCAS } from "./formatos";

type Estado = "espera" | "enviando" | "ok" | "erro";
interface Item { id: number; arquivo: File; previa: string; tipo: "imagem" | "video"; largura?: number; altura?: number; estado: Estado; erro?: string }

const IMAGENS = /\.(jpe?g|png|webp|gif)$/i;
const VIDEOS = /\.(mp4|m4v|mov|webm)$/i;
const MAX_IMAGEM = 40 * 1024 * 1024;
const MAX_VIDEO = 400 * 1024 * 1024;
const POR_PUBLICACAO = 10;
let proximoId = 1;

function medir(arquivo: File, tipo: "imagem" | "video", url: string): Promise<{ largura?: number; altura?: number }> {
  return new Promise((resolve) => {
    if (tipo === "imagem") {
      const img = new Image();
      img.onload = () => resolve({ largura: img.naturalWidth, altura: img.naturalHeight });
      img.onerror = () => resolve({});
      img.src = url;
    } else {
      const v = document.createElement("video");
      v.preload = "metadata";
      v.onloadedmetadata = () => resolve({ largura: v.videoWidth, altura: v.videoHeight });
      v.onerror = () => resolve({});
      v.src = url;
    }
  });
}

/** Janela "Nova publicação": arraste ou escolha arquivos, escreva a legenda e publique. */
export default function Publicar({ aoFechar, pastaInicial = null }: { aoFechar: () => void; pastaInicial?: number | null }) {
  const publicar = usePublicar();
  const { data: pastas = [] } = usePastas();
  const [pastaId, setPastaId] = useState<number | null>(pastaInicial);
  const [marca, setMarca] = useState<string>("");
  const [itens, setItens] = useState<Item[]>([]);
  const [legenda, setLegenda] = useState("");
  const [juntar, setJuntar] = useState(true); // várias artes = uma publicação com carrossel
  const [arrastando, setArrastando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState("");
  const caixa = useRef<HTMLDivElement>(null);
  const entrada = useRef<HTMLInputElement>(null);
  const anterior = useRef<Element | null>(null);
  const itensRef = useRef<Item[]>([]);
  itensRef.current = itens;

  useEffect(() => {
    anterior.current = document.activeElement;
    caixa.current?.focus();
    return () => {
      itensRef.current.forEach((i) => URL.revokeObjectURL(i.previa));
      if (anterior.current instanceof HTMLElement) anterior.current.focus();
    };
  }, []);

  const fechar = useCallback(() => { if (!enviando) aoFechar(); }, [enviando, aoFechar]);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") fechar(); };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [fechar]);

  const adicionar = async (arquivos: FileList | File[]) => {
    const novos: Item[] = [];
    const recusados: string[] = [];
    for (const f of Array.from(arquivos)) {
      const tipo = IMAGENS.test(f.name) ? "imagem" : VIDEOS.test(f.name) ? "video" : null;
      if (!tipo) { recusados.push(`${f.name}: formato não aceito`); continue; }
      if (f.size > (tipo === "imagem" ? MAX_IMAGEM : MAX_VIDEO)) { recusados.push(`${f.name}: passa de ${tipo === "imagem" ? "40 MB" : "400 MB"}`); continue; }
      const previa = URL.createObjectURL(f);
      novos.push({ id: proximoId++, arquivo: f, previa, tipo, estado: "espera", ...(await medir(f, tipo, previa)) });
    }
    setAviso(recusados.join(" · "));
    if (novos.length) setItens((atual) => [...atual, ...novos].slice(0, 20));
  };

  const remover = (id: number) => setItens((atual) => {
    const alvo = atual.find((i) => i.id === id);
    if (alvo) URL.revokeObjectURL(alvo.previa);
    return atual.filter((i) => i.id !== id);
  });

  const enviar = async () => {
    setEnviando(true);
    const marcar = (id: number, p: Partial<Item>) => setItens((atual) => atual.map((i) => (i.id === id ? { ...i, ...p } : i)));
    let falhou = false;
    const pendentesAgora = itensRef.current.filter((i) => i.estado !== "ok");
    // com "juntar": grupos de até 10 arquivos por publicação; sem: um arquivo por publicação
    const grupos: Item[][] = [];
    const tam = juntar ? POR_PUBLICACAO : 1;
    for (let k = 0; k < pendentesAgora.length; k += tam) grupos.push(pendentesAgora.slice(k, k + tam));
    for (const grupo of grupos) {
      grupo.forEach((item) => marcar(item.id, { estado: "enviando", erro: undefined }));
      try {
        await publicar.mutateAsync({ arquivos: grupo.map((i) => ({ arquivo: i.arquivo, largura: i.largura, altura: i.altura })), legenda: legenda.trim(), pastaId, marca: marca || null });
        grupo.forEach((item) => marcar(item.id, { estado: "ok" }));
      } catch (e) {
        falhou = true;
        grupo.forEach((item) => marcar(item.id, { estado: "erro", erro: errorMessage(e) }));
      }
    }
    setEnviando(false);
    if (!falhou) window.setTimeout(aoFechar, 650);
  };

  const pendentes = itens.filter((i) => i.estado !== "ok").length;
  const nenhumaFalha = !itens.some((i) => i.estado === "erro");

  return (
    <div className="ac-viz ac-publicar" role="dialog" aria-modal="true" aria-labelledby="ac-pub-titulo" onMouseDown={(e) => { if (e.target === e.currentTarget) fechar(); }}>
      <div className="ac-pub-caixa" ref={caixa} tabIndex={-1}>
        <header>
          <h2 id="ac-pub-titulo">Nova publicação</h2>
          <button type="button" className="ac-icone" aria-label="Fechar" onClick={fechar} disabled={enviando}><X size={20} /></button>
        </header>

        <div
          className={clsx("ac-soltar", arrastando && "sobre", itens.length > 0 && "compacto")}
          onDragOver={(e) => { e.preventDefault(); setArrastando(true); }}
          onDragLeave={() => setArrastando(false)}
          onDrop={(e) => { e.preventDefault(); setArrastando(false); void adicionar(e.dataTransfer.files); }}
        >
          <UploadCloud size={itens.length ? 22 : 34} aria-hidden="true" />
          <p><strong>{itens.length ? "Adicionar mais arquivos" : "Arraste imagens e vídeos para cá"}</strong><span>JPG, PNG, WEBP, GIF, MP4, MOV ou WEBM · imagem até 40 MB, vídeo até 400 MB</span></p>
          <button type="button" className="ac-botao suave" onClick={() => entrada.current?.click()} disabled={enviando}><ImagePlus size={16} /> Escolher arquivos</button>
          <input ref={entrada} type="file" multiple hidden accept=".jpg,.jpeg,.png,.webp,.gif,.mp4,.m4v,.mov,.webm,image/*,video/*" onChange={(e) => { if (e.target.files) void adicionar(e.target.files); e.target.value = ""; }} />
        </div>
        {aviso && <p className="ac-erro" role="alert"><AlertTriangle size={14} /> {aviso}</p>}

        {itens.length > 0 && (
          <ul className="ac-fila">
            {itens.map((i) => (
              <li key={i.id} className={clsx(i.estado)}>
                <span className="ac-mini">
                  {i.tipo === "imagem" ? <img src={i.previa} alt="" /> : <><video src={`${i.previa}#t=0.1`} muted preload="metadata" /><FileVideo size={14} className="ac-mini-v" aria-hidden="true" /></>}
                </span>
                <span className="ac-fila-nome"><strong title={i.arquivo.name}>{i.arquivo.name}</strong><small>{tamanhoLegivel(i.arquivo.size)}{i.largura ? ` · ${i.largura}×${i.altura}` : ""}</small>{i.erro && <em role="alert">{i.erro}</em>}</span>
                <span className="ac-fila-estado" aria-live="polite">
                  {i.estado === "enviando" && <Loader2 size={17} className="girar" aria-label="Enviando" />}
                  {i.estado === "ok" && <Check size={17} aria-label="Publicado" />}
                  {i.estado === "erro" && <AlertTriangle size={17} aria-label="Falhou" />}
                  {(i.estado === "espera" || i.estado === "erro") && !enviando && <button type="button" className="ac-icone" aria-label={`Remover ${i.arquivo.name}`} onClick={() => remover(i.id)}><X size={16} /></button>}
                </span>
              </li>
            ))}
          </ul>
        )}

        {pendentes > 1 && (
          <label className="ac-juntar">
            <input type="checkbox" checked={juntar} onChange={(e) => setJuntar(e.target.checked)} disabled={enviando} />
            <span>
              <strong>Juntar em uma só publicação (carrossel)</strong>
              <small>{juntar
                ? `${pendentes} arquivos viram ${Math.ceil(pendentes / POR_PUBLICACAO)} publicaç${Math.ceil(pendentes / POR_PUBLICACAO) > 1 ? "ões" : "ão"}, com a 1ª como capa. Quem abrir passa de uma para outra e baixa todas ou só uma.`
                : `Cada arquivo vira uma publicação separada (${pendentes} no total).`}</small>
            </span>
          </label>
        )}

        <label className="ac-campo">
          <span>Legenda{itens.length > 1 ? (juntar ? " (da publicação)" : " (a mesma para todas)") : ""}</span>
          <textarea value={legenda} onChange={(e) => setLegenda(e.target.value)} maxLength={2200} rows={4} placeholder="Conte o que é, para qual campanha, onde usar… Use #hashtags para a equipe achar depois." disabled={enviando} />
          <small>{legenda.length}/2200</small>
        </label>

        <label className="ac-campo">
          <span>Empresa</span>
          <select className="ac-entrada" value={marca} onChange={(e) => setMarca(e.target.value)} disabled={enviando}>
            <option value="">Sem empresa</option>
            {MARCAS.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
          </select>
        </label>

        {pastas.length > 0 && (
          <label className="ac-campo">
            <span>Pasta</span>
            <select className="ac-entrada" value={pastaId ?? ""} onChange={(e) => setPastaId(e.target.value ? Number(e.target.value) : null)} disabled={enviando}>
              <option value="">Sem pasta (início do Acervo)</option>
              {pastas.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
            </select>
          </label>
        )}

        <footer>
          <button type="button" className="ac-botao suave" onClick={fechar} disabled={enviando}>Cancelar</button>
          <button type="button" className="ac-botao" onClick={() => void enviar()} disabled={enviando || pendentes === 0}>
            {enviando ? <><Loader2 size={16} className="girar" /> Publicando…</> : !nenhumaFalha ? "Tentar de novo" : `Publicar${pendentes > 1 ? (juntar ? ` carrossel com ${Math.min(pendentes, POR_PUBLICACAO)} arquivos` : ` ${pendentes} arquivos`) : ""}`}
          </button>
        </footer>
      </div>
    </div>
  );
}
