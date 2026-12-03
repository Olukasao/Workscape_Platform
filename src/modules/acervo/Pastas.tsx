import { useEffect, useRef, useState } from "react";
import { Folder, FolderPlus, Loader2, Play } from "lucide-react";
import { errorMessage } from "../../services/api";
import { urlMidia, useCriarPasta, useExcluirPasta, useRenomearPasta, type PastaAcervo } from "./api";

/** Cartão de uma pasta: a capa é a publicação mais recente (ou fixada) dela. */
export function PastaCartao({ pasta, aoAbrir }: { pasta: PastaAcervo; aoAbrir: (id: number) => void }) {
  return (
    <button type="button" className="ac-pasta" onClick={() => aoAbrir(pasta.id)} aria-label={`Abrir a pasta ${pasta.nome}, ${pasta.total} ${pasta.total === 1 ? "item" : "itens"}`}>
      <span className="ac-pasta-capa" aria-hidden="true">
        {pasta.capa ? (
          pasta.capa.tipo === "video"
            ? <><video src={`${urlMidia(pasta.capa.url)}#t=0.1`} muted preload="metadata" /><Play size={16} fill="currentColor" className="ac-pasta-play" /></>
            : <img src={urlMidia(pasta.capa.url)} alt="" loading="lazy" decoding="async" />
        ) : <Folder size={30} />}
      </span>
      <span className="ac-pasta-txt">
        <strong title={pasta.nome}>{pasta.nome}</strong>
        <small>{pasta.total === 0 ? "Vazia" : `${pasta.total} ${pasta.total === 1 ? "item" : "itens"}`}</small>
      </span>
    </button>
  );
}

export function NovaPastaCartao({ aoClicar }: { aoClicar: () => void }) {
  return (
    <button type="button" className="ac-pasta nova" onClick={aoClicar}>
      <span className="ac-pasta-capa" aria-hidden="true"><FolderPlus size={26} /></span>
      <span className="ac-pasta-txt"><strong>Nova pasta</strong><small>Organize as artes por tema</small></span>
    </button>
  );
}

/** Janela para criar ou renomear uma pasta. */
export function DialogoPasta({ pasta, aoFechar, aoSalvar }: { pasta?: PastaAcervo; aoFechar: () => void; aoSalvar?: (id: number) => void }) {
  const criar = useCriarPasta();
  const renomear = useRenomearPasta();
  const [nome, setNome] = useState(pasta?.nome ?? "");
  const campo = useRef<HTMLInputElement>(null);
  const op = pasta ? renomear : criar;

  useEffect(() => {
    campo.current?.focus();
    campo.current?.select();
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") aoFechar(); };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [aoFechar]);

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    const n = nome.trim();
    if (!n || op.isPending) return;
    if (pasta) renomear.mutate({ id: pasta.id, nome: n }, { onSuccess: () => aoFechar() });
    else criar.mutate(n, { onSuccess: (nova) => { aoFechar(); aoSalvar?.(nova.id); } });
  };

  return (
    <div className="ac-viz ac-publicar" role="dialog" aria-modal="true" aria-labelledby="ac-pasta-titulo" onMouseDown={(e) => { if (e.target === e.currentTarget) aoFechar(); }}>
      <form className="ac-pub-caixa ac-pequena" onSubmit={enviar}>
        <header><h2 id="ac-pasta-titulo">{pasta ? "Renomear pasta" : "Nova pasta"}</h2></header>
        <label className="ac-campo">
          <span>Nome da pasta</span>
          <input ref={campo} className="ac-entrada" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} placeholder="Ex.: Campanha de Natal" />
        </label>
        {op.isError && <p className="ac-erro" role="alert">{errorMessage(op.error)}</p>}
        <footer>
          <button type="button" className="ac-botao suave" onClick={aoFechar}>Cancelar</button>
          <button type="submit" className="ac-botao" disabled={!nome.trim() || op.isPending}>
            {op.isPending ? <Loader2 size={16} className="girar" /> : null}{pasta ? "Salvar nome" : "Criar pasta"}
          </button>
        </footer>
      </form>
    </div>
  );
}

/** Confirmação antes de apagar uma pasta (as publicações não somem: voltam para o início). */
export function DialogoExcluirPasta({ pasta, aoFechar, aoExcluida }: { pasta: PastaAcervo; aoFechar: () => void; aoExcluida: () => void }) {
  const excluir = useExcluirPasta();
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") aoFechar(); };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [aoFechar]);
  return (
    <div className="ac-viz ac-publicar" role="alertdialog" aria-modal="true" aria-labelledby="ac-exc-titulo" onMouseDown={(e) => { if (e.target === e.currentTarget) aoFechar(); }}>
      <div className="ac-pub-caixa ac-pequena">
        <header><h2 id="ac-exc-titulo">Excluir a pasta “{pasta.nome}”?</h2></header>
        <p className="ac-aviso-texto">
          {pasta.total > 0 ? `As ${pasta.total} publicações dela não são apagadas: voltam para o início do Acervo.` : "A pasta está vazia."}
        </p>
        {excluir.isError && <p className="ac-erro" role="alert">{errorMessage(excluir.error)}</p>}
        <footer>
          <button type="button" className="ac-botao suave" onClick={aoFechar} disabled={excluir.isPending}>Manter</button>
          <button type="button" className="ac-botao perigo" disabled={excluir.isPending} onClick={() => excluir.mutate(pasta.id, { onSuccess: () => { aoFechar(); aoExcluida(); } })}>
            {excluir.isPending ? "Excluindo…" : "Excluir pasta"}
          </button>
        </footer>
      </div>
    </div>
  );
}
