import { useEffect, useMemo, useRef, useState } from "react";
import { clsx } from "clsx";
import { AlertTriangle, ImagePlus, Images, Orbit, RefreshCw, Search, Video, X } from "lucide-react";
import { errorMessage } from "../services/api";
import Galaxia from "./acervo/Galaxia";
import PostCard from "./acervo/PostCard";
import Publicar from "./acervo/Publicar";
import Visualizador from "./acervo/Visualizador";
import { useAcervo, usePodePublicar } from "./acervo/api";
import "./acervo/acervo.css";

type Filtro = "tudo" | "imagem" | "video";
const FILTROS: Array<[Filtro, string, typeof Images]> = [["tudo", "Tudo", Orbit], ["imagem", "Imagens", Images], ["video", "Vídeos", Video]];
const sem = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Acervo: galeria da equipe com as artes e os vídeos do design. Todos veem e baixam; só o designer publica.
 * O fundo é um céu de estrelas vivo (Galaxia) que fica parado atrás do conteúdo enquanto a página rola.
 */
export default function Acervo() {
  const raiz = useRef<HTMLDivElement>(null);
  const [grade, setGrade] = useState<HTMLElement | null>(null);
  const [colunas, setColunas] = useState(3);
  const [rolador, setRolador] = useState<HTMLElement | null>(null);
  const [filtro, setFiltro] = useState<Filtro>("tudo");
  const [busca, setBusca] = useState("");
  const [aberto, setAberto] = useState<number | null>(null);
  const [publicando, setPublicando] = useState(false);
  const { data, isLoading, error, refetch, isFetching } = useAcervo();
  const { data: eu } = usePodePublicar();
  const podePublicar = !!eu?.podePublicar;

  // o elemento que rola é o container da rota; o céu usa a altura dele
  useEffect(() => {
    const el = raiz.current?.closest<HTMLElement>(".route-container, .persistent-module") ?? null;
    setRolador(el);
    if (!el || !raiz.current) return;
    const ajustar = () => raiz.current?.style.setProperty("--ac-h", `${el.clientHeight}px`);
    ajustar();
    const ro = new ResizeObserver(ajustar);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // quantas colunas cabem: a ordem de leitura fica por linha (o mais novo no canto de cima à esquerda)
  useEffect(() => {
    const el = grade;
    if (!el) return;
    const medir = () => setColunas(Math.max(1, Math.min(6, Math.floor((el.clientWidth + 22) / 340))));
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [grade]);

  const todos = data?.itens ?? [];
  const visiveis = useMemo(() => {
    const q = sem(busca.trim());
    return todos.filter((p) => (filtro === "tudo" || p.tipo === filtro) && (!q || sem(`${p.legenda} ${p.autor.nome}`).includes(q)));
  }, [todos, filtro, busca]);
  const indiceAberto = aberto == null ? -1 : visiveis.findIndex((p) => p.id === aberto);
  const contagem = { imagem: todos.filter((p) => p.tipo === "imagem").length, video: todos.filter((p) => p.tipo === "video").length };

  // se a publicação aberta sumir (excluída), fecha o visualizador
  useEffect(() => { if (aberto != null && indiceAberto < 0) setAberto(null); }, [aberto, indiceAberto]);

  const aoTag = (tag: string) => { setBusca(tag); setFiltro("tudo"); rolador?.scrollTo({ top: 0, behavior: "smooth" }); };
  const mensagem = error ? errorMessage(error) : "";

  return (
    <div className="acervo" ref={raiz}>
      <div className="ac-ceu" aria-hidden="true">
        <div className="ac-nebulosa a" />
        <div className="ac-nebulosa b" />
        <div className="ac-nebulosa c" />
        <Galaxia rolador={rolador} />
      </div>

      <div className="ac-conteudo">
        <header className="ac-topo">
          <div>
            <h1>Acervo</h1>
            <p>Artes e vídeos criados pelo nosso design, prontos para a equipe usar.</p>
          </div>
          {podePublicar && (
            <button type="button" className="ac-botao grande" onClick={() => setPublicando(true)}>
              <ImagePlus size={18} /> Nova publicação
            </button>
          )}
        </header>

        <div className="ac-barra">
          <div className="ac-filtros" role="tablist" aria-label="Tipo de mídia">
            {FILTROS.map(([id, nome, Icone]) => (
              <button key={id} type="button" role="tab" aria-selected={filtro === id} className={clsx(filtro === id && "on")} onClick={() => setFiltro(id)}>
                <Icone size={15} /> {nome}
                <small>{id === "tudo" ? todos.length : contagem[id]}</small>
              </button>
            ))}
          </div>
          <label className="ac-busca">
            <Search size={16} aria-hidden="true" />
            <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por legenda, #hashtag ou autor" aria-label="Buscar no Acervo" />
            {busca && <button type="button" aria-label="Limpar busca" onClick={() => setBusca("")}><X size={15} /></button>}
          </label>
          <button type="button" className="ac-icone" aria-label="Atualizar" title="Atualizar" onClick={() => void refetch()} disabled={isFetching}>
            <RefreshCw size={17} className={clsx(isFetching && "girar")} />
          </button>
        </div>

        {isLoading ? (
          <div className="ac-grade" aria-busy="true" aria-label="Carregando">
            {[1.25, 0.8, 1, 1.5, 0.9, 1.1].map((r, i) => <div key={i} className="ac-esqueleto" style={{ aspectRatio: String(1 / r) }} />)}
          </div>
        ) : mensagem ? (
          <div className="ac-vazio" role="alert">
            <AlertTriangle size={30} />
            <h2>Não foi possível abrir o Acervo</h2>
            <p>{mensagem}</p>
            <button type="button" className="ac-botao" onClick={() => void refetch()}>Tentar de novo</button>
          </div>
        ) : visiveis.length === 0 ? (
          <div className="ac-vazio">
            <Orbit size={34} />
            {todos.length === 0 ? (
              <>
                <h2>{podePublicar ? "Publique a primeira arte" : "O Acervo ainda está vazio"}</h2>
                <p>{podePublicar ? "Suas imagens e vídeos aparecem aqui para toda a equipe ver e baixar." : "Quando o design publicar uma arte ou um vídeo, ele aparece aqui."}</p>
                {podePublicar && <button type="button" className="ac-botao grande" onClick={() => setPublicando(true)}><ImagePlus size={18} /> Nova publicação</button>}
              </>
            ) : (
              <>
                <h2>Nada encontrado</h2>
                <p>Nenhuma publicação combina com a busca ou o filtro escolhido.</p>
                <button type="button" className="ac-botao suave" onClick={() => { setBusca(""); setFiltro("tudo"); }}>Limpar busca e filtro</button>
              </>
            )}
          </div>
        ) : (
          <section className="ac-colunas" ref={setGrade} aria-label="Publicações">
            {Array.from({ length: colunas }, (_, c) => (
              <div className="ac-coluna" key={c}>
                {visiveis.map((p, i) => (i % colunas === c ? <PostCard key={p.id} post={p} indice={i} aoAbrir={(x) => setAberto(x.id)} aoTag={aoTag} /> : null))}
              </div>
            ))}
          </section>
        )}
      </div>

      {indiceAberto >= 0 && (
        <Visualizador posts={visiveis} indice={indiceAberto} aoMudar={(i) => setAberto(visiveis[i]?.id ?? null)} aoFechar={() => setAberto(null)} aoTag={aoTag} />
      )}
      {publicando && <Publicar aoFechar={() => setPublicando(false)} />}
    </div>
  );
}
