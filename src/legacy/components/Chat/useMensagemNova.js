import { useRef } from 'react';

/**
 * Diz se uma mensagem acabou de chegar (para a animação de entrada).
 * O que já estava na conversa quando ela terminou de carregar nunca anima; só entra com mola o que chega depois.
 * "Nova" vale por 700 ms, para a animação não ser cortada por uma atualização da tela.
 */
export function useMensagemNova(mensagens, chaveConversa, pronto) {
  const vistas = useRef(new Map());
  const chave = useRef(chaveConversa);
  const semeada = useRef(false);
  if (chave.current !== chaveConversa) {
    chave.current = chaveConversa;
    vistas.current = new Map();
    semeada.current = false;
  }
  if (pronto && !semeada.current) {
    semeada.current = true;
    mensagens.forEach((m) => { if (m?.id != null) vistas.current.set(m.id, 0); });
  }
  return (id) => {
    if (!semeada.current || id == null) return false;
    if (!vistas.current.has(id)) vistas.current.set(id, Date.now());
    return Date.now() - vistas.current.get(id) < 700;
  };
}
