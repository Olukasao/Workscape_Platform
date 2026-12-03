import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { clsx } from "clsx";
import { AlertTriangle, Building2, ChevronRight, Sparkles, FolderOpen, ImagePlus, Images, Orbit, Pencil, RefreshCw, Search, Trash2, Video, X } from "lucide-react";
import { errorMessage } from "../services/api";
import Galaxia from "./acervo/Galaxia";
import { passosTourAcervo, TOUR_ACERVO } from "../tour/passosAcervo";
import { marcarVisto, useTour } from "../tour/tour";
import { useSession } from "../stores/workspace";
import { DialogoExcluirPasta, DialogoPasta, NovaPastaCartao, PastaCartao } from "./acervo/Pastas";
import PostCard from "./acervo/PostCard";
import Publicar from "./acervo/Publicar";
import Visualizador from "./acervo/Visualizador";
import { aplicarRefino, extensaoDe, MARCAS, REFINO_PADRAO, refinoAtivo, type Refino } from "./acervo/formatos";
import { useAcervo, usePastas, usePodePublicar } from "./acervo/api";
import "./acervo/acervo.css";

type Filtro = "tudo" | "imagem" | "video";
/** Janelas por cima do app inteiro (fora da área rolável, que cortava a janela). Levam junto as cores do Acervo. */
const Fora = ({ children }: { children: ReactNode }) => createPortal(<div className="acervo ac-fora">{children}</div>, document.body);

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
  const [empresa, setEmpresa] = useState<string>("todas");
  const [busca, setBusca] = useState("");
  const [aberto, setAberto] = useState<number | null>(null);
  const [publicando, setPublicando] = useState(false);
  const [refino, setRefino] = useState<Refino>(REFINO_PADRAO);
  const [pastaAtual, setPastaAtual] = useState<number | null>(null);
  const [dialogoPasta, setDialogoPasta] = useState<"nova" | "renomear" | "excluir" | null>(null);
  const { data, isLoading, error, refetch, isFetching } = useAcervo();
  const { data: pastas = [], isSuccess: pastasOk } = usePastas();
  const { data: eu } = usePodePublicar();
  const podePublicar = !!eu?.podePublicar;
  const usuario = useSession((s) => s.user);
  const iniciarTour = useTour((s) => s.iniciar);
  const comecarTour = () => {
    if (usuario) marcarVisto(TOUR_ACERVO, usuario.id, "convite");
    setPastaAtual(null); setBusca(""); setFiltro("tudo");
    iniciarTour(TOUR_ACERVO, passosTourAcervo);
  };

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
  const pasta = pastas.find((f) => f.id === pastaAtual) ?? null;
  const buscando = busca.trim() !== "";
  // dentro de uma pasta, só o que é dela; na raiz, só o que está solto; a busca olha o Acervo inteiro
  const escopoPasta = useMemo(
    () => (buscando ? todos : todos.filter((p) => (pasta ? p.pastaId === pasta.id : p.pastaId == null || !pastas.some((f) => f.id === p.pastaId)))),
    [todos, buscando, pasta, pastas],
  );
  // abas por empresa: só aparecem as que têm publicação (e "Sem empresa" quando há as duas situações)
  const abasEmpresa = useMemo(() => {
    const com = MARCAS.filter((m) => escopoPasta.some((p) => p.marca === m.id));
    const sem = escopoPasta.some((p) => !p.marca);
    return com.length === 0 ? [] : [...com.map((m) => ({ id: m.id as string, nome: m.nome })), ...(sem ? [{ id: "sem", nome: "Sem empresa" }] : [])];
  }, [escopoPasta]);
  const empresaAtiva = empresa === "todas" || abasEmpresa.some((a) => a.id === empresa) ? empresa : "todas";
  const escopo = useMemo(
    () => (empresaAtiva === "todas" ? escopoPasta : escopoPasta.filter((p) => (empresaAtiva === "sem" ? !p.marca : p.marca === empresaAtiva))),
    [escopoPasta, empresaAtiva],
  );
  const visiveis = useMemo(() => {
    const q = sem(busca.trim());
    return aplicarRefino(escopo.filter((p) => (filtro === "tudo" || p.tipo === filtro) && (!q || sem(`${p.legenda} ${p.autor.nome}`).includes(q))), refino);
  }, [escopo, filtro, busca, refino]);
  const formatos = useMemo(() => [...new Set(escopo.filter((p) => filtro === "tudo" || p.tipo === filtro).map((p) => extensaoDe(p.nomeOriginal)))].sort(), [escopo, filtro]);
  const autores = useMemo(() => [...new Map(escopo.map((p) => [p.autor.id, p.autor.nome])).entries()], [escopo]);
  const set = <K extends keyof Refino>(k: K, v: Refino[K]) => setRefino((r) => ({ ...r, [k]: v }));
  const indiceAberto = aberto == null ? -1 : visiveis.findIndex((p) => p.id === aberto);
  const contagem = { imagem: escopo.filter((p) => p.tipo === "imagem").length, video: escopo.filter((p) => p.tipo === "video").length };

  // se a publicação aberta sumir (excluída), fecha o visualizador
  useEffect(() => { if (aberto != null && indiceAberto < 0) setAberto(null); }, [aberto, indiceAberto]);

  // a pasta aberta foi apagada (por outra pessoa): volta para o início
  useEffect(() => { if (pastaAtual != null && pastasOk && !pasta) setPastaAtual(null); }, [pastaAtual, pastasOk, pasta]);
  const abrirPasta = (id: number | null) => { setPastaAtual(id); setFiltro("tudo"); rolador?.scrollTo({ top: 0 }); };
  const mostrarPastas = !buscando && pastaAtual == null && (pastas.length > 0 || podePublicar);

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
          <div className="ac-topo-acoes">
            <button type="button" className="ac-botao suave" onClick={comecarTour}><Sparkles size={16} /> Ver o tour</button>
            {podePublicar && (
              <button type="button" className="ac-botao grande" data-tour="acervo-nova" onClick={() => setPublicando(true)}>
                <ImagePlus size={18} /> Nova publicação
              </button>
            )}
          </div>
        </header>

        {pasta && !buscando && (
          <nav className="ac-caminho" aria-label="Pasta atual">
            <button type="button" onClick={() => abrirPasta(null)}><FolderOpen size={15} /> Acervo</button>
            <ChevronRight size={16} aria-hidden="true" />
            <span className="atual">{pasta.nome}</span>
            {podePublicar && (
              <span className="ac-caminho-acoes">
                <button type="button" className="ac-icone" aria-label="Renomear pasta" title="Renomear pasta" onClick={() => setDialogoPasta("renomear")}><Pencil size={16} /></button>
                <button type="button" className="ac-icone" aria-label="Excluir pasta" title="Excluir pasta" onClick={() => setDialogoPasta("excluir")}><Trash2 size={16} /></button>
              </span>
            )}
          </nav>
        )}

        {mostrarPastas && (
          <section className="ac-pastas" aria-label="Pastas" data-tour="acervo-pastas">
            {pastas.map((f) => <PastaCartao key={f.id} pasta={f} aoAbrir={abrirPasta} />)}
            {podePublicar && <NovaPastaCartao aoClicar={() => setDialogoPasta("nova")} />}
          </section>
        )}

        {mostrarPastas && todos.some((p) => p.pastaId == null) && <h2 className="ac-subtitulo">Publicações</h2>}

        {abasEmpresa.length > 0 && (
          <div className="ac-empresas" role="tablist" aria-label="Empresa">
            {[{ id: "todas", nome: "Todas as empresas" }, ...abasEmpresa].map((a) => (
              <button key={a.id} type="button" role="tab" aria-selected={empresaAtiva === a.id} className={clsx(empresaAtiva === a.id && "on")} onClick={() => setEmpresa(a.id)}>
                {a.id !== "todas" && a.id !== "sem" && <Building2 size={14} />} {a.nome}
                <small>{a.id === "todas" ? escopoPasta.length : escopoPasta.filter((p) => (a.id === "sem" ? !p.marca : p.marca === a.id)).length}</small>
              </button>
            ))}
          </div>
        )}

        <div className="ac-barra" data-tour="acervo-barra">
          <div className="ac-filtros" role="tablist" aria-label="Tipo de mídia">
            {FILTROS.map(([id, nome, Icone]) => (
              <button key={id} type="button" role="tab" aria-selected={filtro === id} className={clsx(filtro === id && "on")} onClick={() => setFiltro(id)}>
                <Icone size={15} /> {nome}
                <small>{id === "tudo" ? escopo.length : contagem[id]}</small>
              </button>
            ))}
          </div>
          <label className="ac-busca">
            <Search size={16} aria-hidden="true" />
            <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder={pasta ? "Buscar no Acervo todo: legenda, #hashtag ou autor" : "Buscar por legenda, #hashtag ou autor"} aria-label="Buscar no Acervo" />
            {busca && <button type="button" aria-label="Limpar busca" onClick={() => setBusca("")}><X size={15} /></button>}
          </label>
          <button type="button" className="ac-icone" aria-label="Atualizar" title="Atualizar" onClick={() => void refetch()} disabled={isFetching}>
            <RefreshCw size={17} className={clsx(isFetching && "girar")} />
          </button>
        </div>

        {todos.length > 0 && (
          <div className="ac-refino" role="group" aria-label="Filtros" data-tour="acervo-refino">
            <label>Formato
              <select className="ac-sel" value={refino.formato} onChange={(e) => set("formato", e.target.value)}>
                <option value="">Todos</option>
                {formatos.map((f) => <option key={f} value={f}>{f.toUpperCase()}</option>)}
              </select>
            </label>
            <label>Período
              <select className="ac-sel" value={refino.periodo} onChange={(e) => set("periodo", e.target.value as Refino["periodo"])}>
                <option value="">Qualquer data</option><option value="hoje">Hoje</option><option value="7d">Últimos 7 dias</option><option value="30d">Últimos 30 dias</option>
              </select>
            </label>
            {autores.length > 1 && (
              <label>Autor
                <select className="ac-sel" value={refino.autor} onChange={(e) => set("autor", Number(e.target.value))}>
                  <option value={0}>Todos</option>
                  {autores.map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
                </select>
              </label>
            )}
            <label>Ordem
              <select className="ac-sel" value={refino.ordem} onChange={(e) => set("ordem", e.target.value as Refino["ordem"])}>
                <option value="recentes">Mais recentes</option><option value="antigas">Mais antigas</option><option value="curtidas">Mais curtidas</option>
              </select>
            </label>
            <button type="button" className={clsx("ac-chip", refino.fixadas && "on")} aria-pressed={refino.fixadas} onClick={() => set("fixadas", !refino.fixadas)}>Fixadas</button>
            <button type="button" className={clsx("ac-chip", refino.curtidas && "on")} aria-pressed={refino.curtidas} onClick={() => set("curtidas", !refino.curtidas)}>Curtidas por mim</button>
            {refinoAtivo(refino) && <button type="button" className="ac-chip limpar" onClick={() => setRefino(REFINO_PADRAO)}><X size={13} /> Limpar filtros</button>}
          </div>
        )}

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
        ) : visiveis.length === 0 && !buscando && !pasta && filtro === "tudo" && pastas.length > 0 ? null : visiveis.length === 0 ? (
          <div className="ac-vazio">
            <Orbit size={34} />
            {escopo.length === 0 && pasta ? (
              <>
                <h2>Esta pasta está vazia</h2>
                <p>{podePublicar ? "Publique uma arte aqui ou mova publicações existentes pelo menu “⋯” de cada uma." : "Quando o design colocar algo aqui, aparece nesta pasta."}</p>
                {podePublicar && <button type="button" className="ac-botao grande" onClick={() => setPublicando(true)}><ImagePlus size={18} /> Nova publicação</button>}
              </>
            ) : todos.length === 0 ? (
              <>
                <h2>{podePublicar ? "Publique a primeira arte" : "O Acervo ainda está vazio"}</h2>
                <p>{podePublicar ? "Suas imagens e vídeos aparecem aqui para toda a equipe ver e baixar." : "Quando o design publicar uma arte ou um vídeo, ele aparece aqui."}</p>
                {podePublicar && <button type="button" className="ac-botao grande" onClick={() => setPublicando(true)}><ImagePlus size={18} /> Nova publicação</button>}
              </>
            ) : (
              <>
                <h2>Nada encontrado</h2>
                <p>Nenhuma publicação combina com a busca ou o filtro escolhido.</p>
                <button type="button" className="ac-botao suave" onClick={() => { setBusca(""); setFiltro("tudo"); setRefino(REFINO_PADRAO); }}>Limpar busca e filtros</button>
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
        <Fora><Visualizador posts={visiveis} indice={indiceAberto} aoMudar={(i) => setAberto(visiveis[i]?.id ?? null)} aoFechar={() => setAberto(null)} aoTag={aoTag} /></Fora>
      )}
      {publicando && <Fora><Publicar aoFechar={() => setPublicando(false)} pastaInicial={pasta?.id ?? null} /></Fora>}
      {dialogoPasta === "nova" && <Fora><DialogoPasta aoFechar={() => setDialogoPasta(null)} aoSalvar={abrirPasta} /></Fora>}
      {dialogoPasta === "renomear" && pasta && <Fora><DialogoPasta pasta={pasta} aoFechar={() => setDialogoPasta(null)} /></Fora>}
      {dialogoPasta === "excluir" && pasta && <Fora><DialogoExcluirPasta pasta={pasta} aoFechar={() => setDialogoPasta(null)} aoExcluida={() => setPastaAtual(null)} /></Fora>}
    </div>
  );
}
