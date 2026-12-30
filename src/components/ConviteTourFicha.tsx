import { useEffect, useState } from "react";
import { IdCard } from "lucide-react";
import { usePhone } from "../stores/phone";
import { useSession } from "../stores/workspace";
import { abrirTutorialFicha } from "../services/clienteLigacao";
import { jaViu, marcarVisto, useTour } from "../tour/tour";
import { TOUR_FICHA } from "../tour/passosFicha";

const REPETIR_MS = 2000;
const OUTROS_AVISOS = ".tour-convite, .atualizacao-camada, .comemoracao-fundo, .novidade-fundo, .asn-fundo, .aaa-fundo, .lanc-app, .aviso-af, [role='dialog'][aria-modal='true']";

/** Convida quem atende cliente a ver o tutorial da ficha. Uma vez por pessoa, nunca durante uma ligação nem por cima de outro aviso. */
export default function ConviteTourFicha({ ativo }: { ativo: boolean }) {
  const usuario = useSession((s) => s.user);
  const emTour = useTour((s) => !!s.ativo);
  const emLigacao = usePhone((s) => s.snapshot.chamadas.some((c) => c.estado !== "encerrada"));
  const [aberto, setAberto] = useState(false);
  const elegivel = ativo && !!usuario && !!window.desktop?.fichaAbrir && !jaViu(TOUR_FICHA, usuario.id, "convite");

  useEffect(() => {
    if (!elegivel || aberto) return;
    let t = 0;
    const tentar = () => {
      const ocupado = useTour.getState().ativo || usePhone.getState().snapshot.chamadas.some((c) => c.estado !== "encerrada") || document.querySelector(OUTROS_AVISOS);
      if (ocupado) t = window.setTimeout(tentar, REPETIR_MS); else setAberto(true);
    };
    t = window.setTimeout(tentar, 10_000);
    return () => window.clearTimeout(t);
  }, [elegivel, aberto]);

  if (!aberto || !usuario || emTour || emLigacao) return null;
  const fechar = () => { marcarVisto(TOUR_FICHA, usuario.id, "convite"); setAberto(false); };
  return (
    <aside className="tour-convite" role="complementary" aria-label="Convite para o tutorial da ficha do cliente">
      <span className="tour-convite-icone" aria-hidden="true"><IdCard size={20} /></span>
      <div>
        <strong>Novo na ficha do cliente</strong>
        <p>PIX e boleto, histórico do contato, lembrete da equipe e mais. Veja como usar no tutorial de 1 minuto.</p>
        <div className="tour-convite-acoes">
          <button type="button" className="tour-proximo" onClick={() => { fechar(); abrirTutorialFicha(); }}>Ver o tutorial</button>
          <button type="button" className="tour-pular" onClick={fechar}>Agora não</button>
        </div>
      </div>
    </aside>
  );
}
