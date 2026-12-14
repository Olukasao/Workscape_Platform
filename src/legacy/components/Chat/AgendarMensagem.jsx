// "Enviar mais tarde": botão de relógio ao lado do Enviar, lista das agendadas da conversa
// e aviso da situação de quem vai receber ("Em almoço até 13:00 · Volto logo").
import { useCallback, useEffect, useRef, useState } from 'react';
import { AlarmClock, Clock3, X } from 'lucide-react';
import api from '../../services/api';

const doisDigitos = (n) => String(n).padStart(2, '0');

/** "Hoje, 18:00" / "Amanhã, 08:00" / "seg. 16/12, 08:00" */
export function rotuloHorario(valor) {
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return '';
  const hora = `${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`;
  const hoje = new Date();
  const amanha = new Date();
  amanha.setDate(hoje.getDate() + 1);
  const mesmoDia = (a, b) => a.toDateString() === b.toDateString();
  if (mesmoDia(d, hoje)) return `Hoje, ${hora}`;
  if (mesmoDia(d, amanha)) return `Amanhã, ${hora}`;
  const dia = d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
  return `${dia}, ${hora}`;
}

function emHorario(dias, h, m = 0) {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  d.setHours(h, m, 0, 0);
  return d;
}

/** Atalhos que fazem sentido agora (só horários no futuro). */
function atalhos() {
  const agora = Date.now();
  const lista = [{ rotulo: 'Daqui a 1 hora', quando: new Date(agora + 60 * 60000) }];
  const hoje18 = emHorario(0, 18);
  if (hoje18.getTime() - agora > 10 * 60000) lista.push({ rotulo: 'Hoje às 18:00', quando: hoje18 });
  lista.push({ rotulo: 'Amanhã às 08:00', quando: emHorario(1, 8) });
  const diaSemana = new Date().getDay(); // 5 = sexta, 6 = sábado, 0 = domingo
  if (diaSemana === 5 || diaSemana === 6 || diaSemana === 0) {
    const ateSegunda = (8 - diaSemana) % 7 || 7;
    if (ateSegunda > 1) lista.push({ rotulo: 'Segunda às 08:00', quando: emHorario(ateSegunda, 8) });
  }
  return lista;
}

function valorLocal(d) {
  return `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}T${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`;
}

/** Mensagens agendadas pela própria pessoa nesta conversa/grupo. */
export function useAgendadas({ token, destinoTipo, destinoId }) {
  const [itens, setItens] = useState([]);
  const carregar = useCallback(async () => {
    if (!destinoId) { setItens([]); return; }
    try {
      const res = await api.get('/chat/agendadas', {
        params: { destino_tipo: destinoTipo, destino_id: destinoId },
        headers: { Authorization: `Bearer ${token}` },
      });
      setItens(Array.isArray(res.data?.itens) ? res.data.itens : []);
    } catch {
      /* sem conexão: mantém a lista que já tinha */
    }
  }, [token, destinoTipo, destinoId]);

  useEffect(() => {
    setItens([]);
    void carregar();
    // As que já saíram somem sozinhas da lista.
    const t = setInterval(carregar, 30000);
    return () => clearInterval(t);
  }, [carregar]);

  const agendar = useCallback(async (mensagem, quando) => {
    const res = await api.post('/chat/agendadas', {
      destino_tipo: destinoTipo,
      destino_id: destinoId,
      mensagem,
      enviar_em: quando.toISOString(),
    }, { headers: { Authorization: `Bearer ${token}` } });
    setItens((atual) => [...atual, res.data].sort((a, b) => new Date(a.enviar_em) - new Date(b.enviar_em)));
    return res.data;
  }, [token, destinoTipo, destinoId]);

  const cancelar = useCallback(async (id) => {
    await api.delete(`/chat/agendadas/${id}`, { headers: { Authorization: `Bearer ${token}` } });
    setItens((atual) => atual.filter((i) => i.id !== id));
  }, [token]);

  return { itens, agendar, cancelar, recarregar: carregar };
}

/** Botão de relógio: escolhe quando enviar o texto que está na caixa. */
export function BotaoAgendar({ disabled, onAgendar }) {
  const [aberto, setAberto] = useState(false);
  const [personalizado, setPersonalizado] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const raiz = useRef(null);

  useEffect(() => {
    if (!aberto) return undefined;
    setErro('');
    setPersonalizado(valorLocal(emHorario(1, 8)));
    const fora = (e) => { if (!raiz.current?.contains(e.target)) setAberto(false); };
    const esc = (e) => { if (e.key === 'Escape') setAberto(false); };
    document.addEventListener('pointerdown', fora);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', fora);
      document.removeEventListener('keydown', esc);
    };
  }, [aberto]);

  const escolher = async (quando) => {
    if (!quando || Number.isNaN(quando.getTime())) { setErro('Escolha um dia e horário.'); return; }
    if (quando.getTime() < Date.now() + 60000) { setErro('Escolha um horário pelo menos 1 minuto à frente.'); return; }
    setEnviando(true);
    setErro('');
    try {
      await onAgendar(quando);
      setAberto(false);
    } catch (e) {
      setErro(e?.response?.data?.error || 'Não foi possível agendar.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="chat-agendar" ref={raiz}>
      <button
        type="button"
        className="chat-agendar-botao"
        title={disabled ? 'Escreva uma mensagem para agendar' : 'Enviar mais tarde'}
        aria-label="Enviar mais tarde"
        aria-haspopup="dialog"
        aria-expanded={aberto}
        disabled={disabled}
        onClick={() => setAberto((v) => !v)}
      >
        <AlarmClock size={17} />
      </button>
      {aberto ? (
        <div className="chat-agendar-menu" role="dialog" aria-label="Enviar mais tarde">
          <strong>Enviar mais tarde</strong>
          {atalhos().map((a) => (
            <button key={a.rotulo} type="button" disabled={enviando} onClick={() => escolher(a.quando)}>
              <span>{a.rotulo}</span>
              <small>{rotuloHorario(a.quando)}</small>
            </button>
          ))}
          <div className="chat-agendar-outro">
            <input
              type="datetime-local"
              value={personalizado}
              min={valorLocal(new Date(Date.now() + 60000))}
              onChange={(e) => setPersonalizado(e.target.value)}
              aria-label="Outro dia e horário"
            />
            <button type="button" disabled={enviando || !personalizado} onClick={() => escolher(new Date(personalizado))}>
              Agendar
            </button>
          </div>
          {erro ? <p className="chat-agendar-erro" role="alert">{erro}</p> : null}
          <small className="chat-agendar-dica">Só texto. A mensagem sai em seu nome no horário escolhido, mesmo com o Workspace fechado.</small>
        </div>
      ) : null}
    </div>
  );
}

/** Faixa acima da caixa de texto com as agendadas desta conversa (dá para cancelar). */
export function ListaAgendadas({ itens, onCancelar }) {
  const [aberta, setAberta] = useState(false);
  if (!itens.length) return null;
  const falhas = itens.filter((i) => i.status === 'falhou').length;
  return (
    <div className="chat-agendadas">
      <button type="button" className="chat-agendadas-resumo" aria-expanded={aberta} onClick={() => setAberta((v) => !v)}>
        <Clock3 size={14} />
        <span>
          {itens.length === 1 ? '1 mensagem agendada' : `${itens.length} mensagens agendadas`}
          {falhas ? ` · ${falhas} não ${falhas === 1 ? 'saiu' : 'saíram'}` : ` · próxima: ${rotuloHorario(itens[0].enviar_em)}`}
        </span>
        <small>{aberta ? 'Esconder' : 'Ver'}</small>
      </button>
      {aberta ? (
        <ul>
          {itens.map((i) => (
            <li key={i.id} className={i.status === 'falhou' ? 'falhou' : ''}>
              <time>{i.status === 'falhou' ? 'Não saiu' : rotuloHorario(i.enviar_em)}</time>
              <span title={i.mensagem}>{i.status === 'falhou' && i.erro ? `${i.erro} — ` : ''}{i.mensagem}</span>
              <button type="button" title={i.status === 'falhou' ? 'Dispensar' : 'Cancelar envio'} aria-label="Cancelar envio" onClick={() => onCancelar(i.id)}>
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** "Alexandre está em almoço até 13:00 · Volto logo" acima da caixa de texto da conversa direta. */
export function AvisoSituacaoContato({ nome, detalhe }) {
  if (!detalhe) return null;
  const primeiroNome = String(nome || '').split(' ')[0] || 'A pessoa';
  return (
    <div className="chat-situacao-aviso" role="status">
      <span className="chat-situacao-ponto" aria-hidden="true" />
      <span>
        <strong>{primeiroNome}</strong> está {detalhe.rotulo.toLowerCase()}
        {detalhe.ate ? ` até ${detalhe.ate}` : ''}
        {detalhe.recado ? <em> · {detalhe.recado}</em> : null}
      </span>
    </div>
  );
}
