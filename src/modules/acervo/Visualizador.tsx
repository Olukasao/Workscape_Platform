import { useCallback, useEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import { ChevronLeft, ChevronRight, Download, Heart, Package, Play, X } from "lucide-react";
import { dataCompleta, iniciais, matizDe, midiasDe, partesDaLegenda, tamanhoLegivel, urlMidia, useCurtir, type PostAcervo } from "./api";

/** Mídia em tamanho grande, com setas e teclado. Vídeo com controles (tela cheia incluída). */
export default function Visualizador({ posts, indice, aoMudar, aoFechar, aoTag }: {
  posts: PostAcervo[]; indice: number; aoMudar: (i: number) => void; aoFechar: () => void; aoTag: (tag: string) => void;
}) {
  const post = posts[indice];
  const curtir = useCurtir();
  const caixa = useRef<HTMLDivElement>(null);
  const anterior = useRef<Element | null>(null);
  // slide atual do carrossel; ao trocar de publicação volta para o primeiro
  const [slideEm, setSlideEm] = useState({ id: 0, n: 0 });
  const midias = post ? midiasDe(post) : [];
  const slide = post && slideEm.id === post.id ? Math.min(slideEm.n, midias.length - 1) : 0;
  const midia = midias[slide];
  const varias = midias.length > 1;

  const irPost = useCallback((d: number) => {
    const n = indice + d;
    if (n >= 0 && n < posts.length) aoMudar(n);
  }, [indice, posts.length, aoMudar]);
  const irSlide = useCallback((n: number) => { if (post) setSlideEm({ id: post.id, n }); }, [post]);
  // setas do teclado: passam as imagens da publicação e, nas pontas, vão para a publicação vizinha
  const ir = useCallback((d: number) => {
    const n = slide + d;
    if (varias && n >= 0 && n < midias.length) irSlide(n);
    else irPost(d);
  }, [slide, varias, midias.length, irSlide, irPost]);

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

  if (!post || !midia) return null;
  return (
    <div className="ac-viz" role="dialog" aria-modal="true" aria-label="Visualizar publicação" onMouseDown={(e) => { if (e.target === e.currentTarget) aoFechar(); }}>
      <div className="ac-viz-caixa" ref={caixa} tabIndex={-1}>
        <div className="ac-viz-palco">
          {midia.tipo === "video" ? (
            <video key={`${post.id}-${slide}`} src={urlMidia(midia.url)} controls autoPlay playsInline preload="auto" />
          ) : (
            <img key={`${post.id}-${slide}`} src={urlMidia(midia.url)} alt={post.legenda ? post.legenda.slice(0, 120) : `Arte de ${post.autor.nome}`} />
          )}
          {varias ? (
            <>
              {slide > 0 && <button type="button" className="ac-seta esq" aria-label="Imagem anterior" onClick={() => irSlide(slide - 1)}><ChevronLeft size={26} /></button>}
              {slide < midias.length - 1 && <button type="button" className="ac-seta dir" aria-label="Próxima imagem" onClick={() => irSlide(slide + 1)}><ChevronRight size={26} /></button>}
              <span className="ac-slide-num" aria-live="polite">{slide + 1}/{midias.length}</span>
              <div className="ac-pontos" role="tablist" aria-label="Imagens da publicação">
                {midias.map((_, i) => <button key={i} type="button" role="tab" aria-selected={i === slide} aria-label={`Imagem ${i + 1} de ${midias.length}`} className={clsx(i === slide && "on")} onClick={() => irSlide(i)} />)}
              </div>
            </>
          ) : (
            <>
              {indice > 0 && <button type="button" className="ac-seta esq" aria-label="Publicação anterior" onClick={() => irPost(-1)}><ChevronLeft size={26} /></button>}
              {indice < posts.length - 1 && <button type="button" className="ac-seta dir" aria-label="Próxima publicação" onClick={() => irPost(1)}><ChevronRight size={26} /></button>}
            </>
          )}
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
          {varias && (
            <div className="ac-miniaturas" role="group" aria-label="Escolher imagem">
              {midias.map((m, i) => (
                <button key={m.id} type="button" className={clsx(i === slide && "on")} aria-label={`Ver imagem ${i + 1}`} aria-current={i === slide} onClick={() => irSlide(i)}>
                  {m.tipo === "video" ? <><video src={`${urlMidia(m.url)}#t=0.1`} muted preload="metadata" /><Play size={14} className="ac-mini-v" aria-hidden="true" /></> : <img src={urlMidia(m.url)} alt="" loading="lazy" decoding="async" />}
                  <span>{i + 1}</span>
                </button>
              ))}
            </div>
          )}
          <dl className="ac-viz-info">
            <div><dt>Arquivo</dt><dd title={midia.nomeOriginal}>{midia.nomeOriginal}</dd></div>
            <div><dt>Tamanho</dt><dd>{tamanhoLegivel(midia.tamanho)}{midia.largura && midia.altura ? ` · ${midia.largura}×${midia.altura}` : ""}</dd></div>
          </dl>
          <div className="ac-viz-botoes">
            <button type="button" className={clsx("ac-curtir", post.curtiu && "on")} aria-pressed={post.curtiu} onClick={() => curtir.mutate(post.id)}>
              <Heart size={19} fill={post.curtiu ? "currentColor" : "none"} /> <span>{post.curtidas > 0 ? post.curtidas : "Curtir"}</span>
            </button>
            <a className="ac-botao" href={urlMidia(midia.urlDownload)} download={midia.nomeOriginal}><Download size={16} /> {varias ? `Baixar esta (${slide + 1})` : "Baixar original"}</a>
            {varias && post.urlZip && <a className="ac-botao suave" href={urlMidia(post.urlZip)} download={`acervo-${post.id}.zip`}><Package size={16} /> Baixar todas ({midias.length})</a>}
          </div>
          <div className="ac-viz-contagem">
            {varias && indice > 0 && <button type="button" className="ac-link" onClick={() => irPost(-1)}>‹ Publicação anterior</button>}
            <span>{indice + 1} de {posts.length}</span>
            {varias && indice < posts.length - 1 && <button type="button" className="ac-link" onClick={() => irPost(1)}>Próxima publicação ›</button>}
          </div>
        </aside>
      </div>
    </div>
  );
}
