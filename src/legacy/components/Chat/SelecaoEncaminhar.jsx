import { useCallback, useEffect, useState } from 'react';
import { Check, Forward, X } from 'lucide-react';

export const MAX_MENSAGENS_ENCAMINHAR = 30;

/**
 * Modo de seleção de várias mensagens para encaminhar de uma vez (como no WhatsApp).
 * Guarda as mensagens escolhidas na ordem da conversa; Esc cancela.
 */
export function useSelecaoEncaminhar(conversaChave) {
  const [ativo, setAtivo] = useState(false);
  const [escolhidas, setEscolhidas] = useState(() => new Map());

  const cancelar = useCallback(() => {
    setAtivo(false);
    setEscolhidas(new Map());
  }, []);

  // Trocar de conversa sai do modo de seleção.
  useEffect(() => { cancelar(); }, [conversaChave, cancelar]);

  useEffect(() => {
    if (!ativo) return undefined;
    const tecla = (e) => { if (e.key === 'Escape') cancelar(); };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [ativo, cancelar]);

  const iniciar = useCallback((msg) => {
    setAtivo(true);
    setEscolhidas(msg?.id ? new Map([[msg.id, msg]]) : new Map());
  }, []);

  const alternar = useCallback((msg) => {
    if (!msg?.id) return;
    setEscolhidas((atual) => {
      const novo = new Map(atual);
      if (novo.has(msg.id)) novo.delete(msg.id);
      else if (novo.size < MAX_MENSAGENS_ENCAMINHAR) novo.set(msg.id, msg);
      return novo;
    });
  }, []);

  /** Mensagens escolhidas, na ordem em que aparecem na conversa. */
  const emOrdem = useCallback(
    (lista) => (lista || []).filter((m) => m?.id && escolhidas.has(m.id)),
    [escolhidas],
  );

  return { ativo, escolhidas, total: escolhidas.size, iniciar, alternar, cancelar, emOrdem, tem: (id) => escolhidas.has(id) };
}

/** Caixinha de marcar mostrada ao lado de cada mensagem no modo de seleção. */
export function CaixaSelecao({ marcada }) {
  return (
    <span className={`chat-sel-caixa${marcada ? ' on' : ''}`} aria-hidden="true">
      {marcada ? <Check size={13} strokeWidth={3} /> : null}
    </span>
  );
}

/** Barra que substitui a caixa de texto enquanto a pessoa escolhe as mensagens. */
export function BarraSelecao({ total, onCancelar, onEncaminhar }) {
  const cheio = total >= MAX_MENSAGENS_ENCAMINHAR;
  return (
    <div className="chat-sel-barra" role="toolbar" aria-label="Mensagens selecionadas">
      <button type="button" className="chat-sel-cancelar" onClick={onCancelar} title="Cancelar (Esc)" aria-label="Cancelar seleção">
        <X size={18} />
      </button>
      <span className="chat-sel-total" aria-live="polite">
        {total === 0 ? 'Toque nas mensagens para escolher' : `${total} ${total === 1 ? 'mensagem selecionada' : 'mensagens selecionadas'}`}
        {cheio ? ` (máx. ${MAX_MENSAGENS_ENCAMINHAR})` : ''}
      </span>
      <button type="button" className="chat-sel-encaminhar" disabled={!total} onClick={onEncaminhar}>
        <Forward size={16} /> Encaminhar
      </button>
    </div>
  );
}
