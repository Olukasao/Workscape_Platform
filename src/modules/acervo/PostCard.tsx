import { memo, useEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import { Building2, Check, Copy, Download, Heart, Maximize2, FolderInput, FolderOpen, MoreHorizontal, Pencil, Pin, PinOff, Play, Trash2, X } from "lucide-react";
import { MARCAS, nomeDaMarca } from "./formatos";
import { dataCompleta, iniciais, matizDe, midiasDe, partesDaLegenda, tempoRelativo, urlMidia, useCurtir, useEditar, useExcluir, usePastas, type PostAcervo } from "./api";

/** Proporção da arte, com limites para que uma imagem muito alta ou muito larga não quebre a coluna. */
const LIM_MIN = 0.6;
const LIM_MAX = 1.9;
const proporcaoReal = (p: PostAcervo, medida: number | null) => {
  if (p.largura && p.altura) return p.largura / p.altura;
  if (medida) return medida;
  return p.tipo === "video" ? 16 / 9 : 4 / 5;
};
const proporcao = (p: PostAcervo, medida: number | null) => Math.min(LIM_MAX, Math.max(LIM_MIN, proporcaoReal(p, medida)));

function Legenda({ texto, aoTag }: { texto: string; aoTag: (tag: string) => void }) {
  const [aberta, setAberta] = useState(false);
  const longa = texto.length > 140 || texto.split("\n").length > 3;
  return (
    <div className="ac-legenda">
      <p className={clsx(longa && !aberta && "curta")}>
        {partesDaLegenda(texto).map((p, i) =>
          p.tag ? <button key={i} type="button" className="ac-tag" onClick={() => aoTag(p.tag!)}>{p.t}</button> : <span key={i}>{p.t}</span>,
        )}
      </p>
      {longa && <button type="button" className="ac-mais" onClick={() => setAberta((v) => !v)}>{aberta ? "ver menos" : "ver mais"}</button>}
    </div>
  );
}

function PostCard({ post, indice, aoAbrir, aoTag }: { post: PostAcervo; indice: number; aoAbrir: (p: PostAcervo) => void; aoTag: (tag: string) => void }) {
  const curtir = useCurtir();
  const editar = useEditar();
  const excluir = useExcluir();
  const [menu, setMenu] = useState(false);
  const [editando, setEditando] = useState(false);
  const [rascunho, setRascunho] = useState(post.legenda);
  const [confirma, setConfirma] = useState(false);
  const [mover, setMover] = useState(false);
  const [empresa, setEmpresa] = useState(false);
  const { data: pastas = [] } = usePastas();
  const menuRef = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  // Artes antigas sem largura/altura gravadas: a proporção real vem da própria imagem quando carrega.
  const [medida, setMedida] = useState<number | null>(null);
  const hue = matizDe(post.autor.nome);
  const total = midiasDe(post).length;
  const ocupado = editar.isPending || excluir.isPending;

  useEffect(() => {
    if (!menu) return;
    const fora = (e: MouseEvent) => { if (!menuRef.current?.contains(e.target as Node)) { setMenu(false); setMover(false); setEmpresa(false); } };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setMenu(false); setMover(false); setEmpresa(false); } };
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", fora); document.removeEventListener("keydown", esc); };
  }, [menu]);

  const salvar = () => {
    editar.mutate({ id: post.id, legenda: rascunho.trim() }, { onSuccess: () => setEditando(false) });
  };

  return (
    <article data-tour={indice === 0 ? "acervo-post" : undefined} className={clsx("ac-card", post.fixado && "fixado")} style={{ ["--i" as string]: Math.min(indice, 11) }}>
      <header className="ac-autor">
        <span className="ac-avatar" style={{ ["--hue" as string]: hue }} aria-hidden="true">{post.autor.avatar ? <img src={post.autor.avatar} alt="" /> : iniciais(post.autor.nome)}</span>
        <div className="ac-autor-txt">
          <strong>{post.autor.nome}</strong>
          <time dateTime={post.criadoEm} title={dataCompleta(post.criadoEm)}>{tempoRelativo(post.criadoEm)}</time>
        </div>
        {post.fixado && <span className="ac-fixo" title="Fixada no topo"><Pin size={13} /> Fixada</span>}
        {post.podeEditar && (
          <div className="ac-menu" ref={menuRef}>
            <button type="button" className="ac-icone" aria-label="Opções da publicação" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((v) => !v)}>
              <MoreHorizontal size={18} />
            </button>
            {menu && (
              <div className="ac-popover" role="menu">
                {empresa ? (
                  <>
                    <p className="ac-popover-titulo">Empresa</p>
                    <button role="menuitem" type="button" disabled={!post.marca} onClick={() => { setMenu(false); setEmpresa(false); editar.mutate({ id: post.id, marca: null }); }}>
                      <Building2 size={15} /> Sem empresa{!post.marca && <Check size={14} className="ac-atual" />}
                    </button>
                    {MARCAS.map((m) => (
                      <button key={m.id} role="menuitem" type="button" disabled={post.marca === m.id} onClick={() => { setMenu(false); setEmpresa(false); editar.mutate({ id: post.id, marca: m.id }); }}>
                        <Building2 size={15} /> <span className="ac-popover-nome">{m.nome}</span>{post.marca === m.id && <Check size={14} className="ac-atual" />}
                      </button>
                    ))}
                  </>
                ) : mover ? (
                  <>
                    <p className="ac-popover-titulo">Mover para</p>
                    <button role="menuitem" type="button" disabled={post.pastaId == null} onClick={() => { setMenu(false); setMover(false); editar.mutate({ id: post.id, pastaId: null }); }}>
                      <FolderOpen size={15} /> Sem pasta{post.pastaId == null && <Check size={14} className="ac-atual" />}
                    </button>
                    {pastas.map((f) => (
                      <button key={f.id} role="menuitem" type="button" disabled={post.pastaId === f.id} onClick={() => { setMenu(false); setMover(false); editar.mutate({ id: post.id, pastaId: f.id }); }}>
                        <FolderOpen size={15} /> <span className="ac-popover-nome">{f.nome}</span>{post.pastaId === f.id && <Check size={14} className="ac-atual" />}
                      </button>
                    ))}
                    {pastas.length === 0 && <p className="ac-popover-vazio">Crie uma pasta no topo da página.</p>}
                  </>
                ) : (<>
                <button role="menuitem" type="button" onClick={() => { setMenu(false); setRascunho(post.legenda); setEditando(true); }}><Pencil size={15} /> Editar legenda</button>
                <button role="menuitem" type="button" onClick={() => { setMenu(false); editar.mutate({ id: post.id, fixado: !post.fixado }); }}>
                  {post.fixado ? <><PinOff size={15} /> Desafixar</> : <><Pin size={15} /> Fixar no topo</>}
                </button>
                <button role="menuitem" type="button" onClick={() => setMover(true)}><FolderInput size={15} /> Mover para pasta…</button>
                <button role="menuitem" type="button" onClick={() => setEmpresa(true)}><Building2 size={15} /> Empresa…</button>
                <button role="menuitem" type="button" className="perigo" onClick={() => { setMenu(false); setConfirma(true); }}><Trash2 size={15} /> Excluir</button>
                </>)}
              </div>
            )}
          </div>
        )}
      </header>

      <button
        type="button"
        className={clsx("ac-midia", proporcaoReal(post, medida) < LIM_MIN - 0.02 || proporcaoReal(post, medida) > LIM_MAX + 0.02 ? "inteira" : "")}
        style={{ aspectRatio: String(proporcao(post, medida)), ["--ac-fundo" as string]: post.tipo === "imagem" ? `url("${urlMidia(post.url)}")` : undefined }}
        onClick={() => aoAbrir(post)}
        onPointerEnter={() => { void video.current?.play().catch(() => {}); }}
        onPointerLeave={() => { video.current?.pause(); }}
        aria-label={`Abrir ${post.tipo === "video" ? "vídeo" : "imagem"} de ${post.autor.nome}${post.legenda ? `: ${post.legenda.slice(0, 80)}` : ""}`}
      >
        {post.tipo === "video" ? (
          <>
            <video ref={video} src={`${urlMidia(post.url)}#t=0.1`} muted loop playsInline preload="metadata" />
            <span className="ac-play" aria-hidden="true"><Play size={22} fill="currentColor" /></span>
          </>
        ) : (
          <img src={urlMidia(post.url)} alt={post.legenda ? post.legenda.slice(0, 120) : `Arte de ${post.autor.nome}`} loading="lazy" decoding="async" onLoad={(e) => { if (!post.largura || !post.altura) setMedida(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight); }} />
        )}
        {total > 1 && <span className="ac-carrossel" title={`${total} imagens nesta publicação`}><Copy size={13} aria-hidden="true" /> {total}</span>}
        <span className="ac-ampliar" aria-hidden="true"><Maximize2 size={15} /></span>
      </button>

      <div className="ac-acoes">
        <button
          type="button"
          className={clsx("ac-curtir", post.curtiu && "on")}
          aria-pressed={post.curtiu}
          aria-label={post.curtiu ? "Remover curtida" : "Curtir"}
          onClick={() => curtir.mutate(post.id)}
        >
          <Heart size={19} fill={post.curtiu ? "currentColor" : "none"} />
          <span>{post.curtidas > 0 ? post.curtidas : "Curtir"}</span>
        </button>
        <a className="ac-baixar" href={urlMidia(total > 1 && post.urlZip ? post.urlZip : post.urlDownload)} download={total > 1 ? `acervo-${post.id}.zip` : post.nomeOriginal} aria-label={total > 1 ? `Baixar as ${total} imagens` : `Baixar ${post.nomeOriginal}`}>
          <Download size={18} /> <span>{total > 1 ? `Baixar ${total}` : "Baixar"}</span>
        </a>
      </div>

      {editando ? (
        <div className="ac-edicao">
          <textarea value={rascunho} onChange={(e) => setRascunho(e.target.value)} maxLength={2200} rows={4} aria-label="Legenda" autoFocus />
          <div className="ac-edicao-botoes">
            <button type="button" className="ac-botao suave" onClick={() => setEditando(false)} disabled={ocupado}><X size={15} /> Cancelar</button>
            <button type="button" className="ac-botao" onClick={salvar} disabled={ocupado}><Check size={15} /> Salvar</button>
          </div>
          {editar.isError && <p className="ac-erro" role="alert">Não foi possível salvar a legenda.</p>}
        </div>
      ) : post.legenda ? (
        <Legenda texto={post.legenda} aoTag={aoTag} />
      ) : null}

      {confirma && (
        <div className="ac-confirma" role="alertdialog" aria-label="Confirmar exclusão">
          <p>Excluir esta publicação? O arquivo some do Acervo para todos.</p>
          <div>
            <button type="button" className="ac-botao suave" onClick={() => setConfirma(false)} disabled={ocupado}>Manter</button>
            <button type="button" className="ac-botao perigo" onClick={() => excluir.mutate(post.id)} disabled={ocupado}>{excluir.isPending ? "Excluindo…" : "Excluir"}</button>
          </div>
          {excluir.isError && <p className="ac-erro" role="alert">Não foi possível excluir. Tente de novo.</p>}
        </div>
      )}
    </article>
  );
}

export default memo(PostCard);
