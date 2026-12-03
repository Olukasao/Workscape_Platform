import { useCallback, useEffect, useRef } from "react";
import { clsx } from "clsx";
import { ChevronLeft, ChevronRight, Download, Heart, X } from "lucide-react";
import { dataCompleta, iniciais, matizDe, partesDaLegenda, tamanhoLegivel, urlMidia, useCurtir, type PostAcervo } from "./api";

/** Mídia em tamanho grande, com setas e teclado. Vídeo com controles (tela cheia incluída). */
export default function Visualizador({ posts, indice, aoMudar, aoFechar, aoTag }: {
  posts: PostAcervo[]; indice: number; aoMudar: (i: number) => void; aoFechar: () => void; aoTag: (tag: string) => void;
}) {
  const post = posts[indice];
  const curtir = useCurtir();
  const caixa = useRef<HTMLDivElement>(null);
  const anterior = useRef<Element | null>(null);

  const ir = useCallback((d: number) => {
    const n = indice + d;
    if (n >= 0 && n < posts.length) aoMudar(n);
  }, [indice, posts.length, aoMudar]);

  useEffect(() => {
    anterior.current = document.activeElement;
    caixa.current?.focus();
    const antes = document.body.style.overflow;
    return () => {
      document.body.style.overflow = antes;
      if (anterior.current instanceof HTMLElement) anterior.current.focus();
    };
  }, []);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") aoFechar();
      else if (e.key === "ArrowLeft") ir(-1);
      else if (e.key === "ArrowRight") ir(1);
      else if (e.key === "Tab" && caixa.current) {
        const f = Array.from(caixa.current.querySelectorAll<HTMLElement>('button, a[href], video[controls], [tabindex]:not([tabindex="-1"])'));
        if (!f.length) return;
        const primeiro = f[0]!, ultimo = f[f.length - 1]!;
        if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
        else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
      }
    };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [ir, aoFechar]);

  if (!post) return null;
  return (
    <div className="ac-viz" role="dialog" aria-modal="true" aria-label="Visualizar publicação" onMouseDown={(e) => { if (e.target === e.currentTarget) aoFechar(); }}>
      <div className="ac-viz-caixa" ref={caixa} tabIndex={-1}>
        <div className="ac-viz-palco">
          {post.tipo === "video" ? (
            <video key={post.id} src={urlMidia(post.url)} controls autoPlay playsInline preload="auto" />
          ) : (
            <img key={post.id} src={urlMidia(post.url)} alt={post.legenda ? post.legenda.slice(0, 120) : `Arte de ${post.autor.nome}`} />
          )}
          {indice > 0 && <button type="button" className="ac-seta esq" aria-label="Publicação anterior" onClick={() => ir(-1)}><ChevronLeft size={26} /></button>}
          {indice < posts.length - 1 && <button type="button" className="ac-seta dir" aria-label="Próxima publicação" onClick={() => ir(1)}><ChevronRight size={26} /></button>}
        </div>
        <aside className="ac-viz-lado">
          <button type="button" className="ac-fechar" aria-label="Fechar" onClick={aoFechar}><X size={20} /></button>
          <div className="ac-autor">
            <span className="ac-avatar" style={{ ["--hue" as string]: matizDe(post.autor.nome) }} aria-hidden="true">{post.autor.avatar ? <img src={post.autor.avatar} alt="" /> : iniciais(post.autor.nome)}</span>
            <div className="ac-autor-txt"><strong>{post.autor.nome}</strong><time dateTime={post.criadoEm}>{dataCompleta(post.criadoEm)}</time></div>
          </div>
          {post.legenda ? (
            <p className="ac-viz-legenda">
              {partesDaLegenda(post.legenda).map((p, i) =>
                p.tag ? <button key={i} type="button" className="ac-tag" onClick={() => { aoTag(p.tag!); aoFechar(); }}>{p.t}</button> : <span key={i}>{p.t}</span>,
              )}
            </p>
          ) : <p className="ac-viz-legenda vazia">Sem legenda.</p>}
          <dl className="ac-viz-info">
            <div><dt>Arquivo</dt><dd title={post.nomeOriginal}>{post.nomeOriginal}</dd></div>
            <div><dt>Tamanho</dt><dd>{tamanhoLegivel(post.tamanho)}{post.largura && post.altura ? ` · ${post.largura}×${post.altura}` : ""}</dd></div>
          </dl>
          <div className="ac-viz-botoes">
            <button type="button" className={clsx("ac-curtir", post.curtiu && "on")} aria-pressed={post.curtiu} onClick={() => curtir.mutate(post.id)}>
              <Heart size={19} fill={post.curtiu ? "currentColor" : "none"} /> <span>{post.curtidas > 0 ? post.curtidas : "Curtir"}</span>
            </button>
            <a className="ac-botao" href={urlMidia(post.urlDownload)} download={post.nomeOriginal}><Download size={16} /> Baixar original</a>
          </div>
          <p className="ac-viz-contagem">{indice + 1} de {posts.length}</p>
        </aside>
      </div>
    </div>
  );
}
