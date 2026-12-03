import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useSession } from "../stores/workspace";
import { jaViu, marcarVisto, useTour } from "../tour/tour";
import { passosTourAcervo, TOUR_ACERVO } from "../tour/passosAcervo";

const ATRASO_MS = 1500;
const REPETIR_MS = 2000;

/** Tours de novidade que podem estar na frente: o Acervo espera cada um terminar, para não abrir duas coisas ao mesmo tempo. */
export interface TourPendente { tour: string; ativo: boolean }

/**
 * Novidade: logo que o Workspace abre depois de atualizar (uma única vez por pessoa), quem tem o Acervo é levado direto
 * para a tela e o passo a passo abre sozinho.
 */
export default function BoasVindasAcervo({ ativo, antes }: { ativo: boolean; antes: TourPendente[] }) {
  const usuario = useSession((s) => s.user);
  const iniciar = useTour((s) => s.iniciar);
  const navigate = useNavigate();
  const feito = useRef(false);
  const antesRef = useRef(antes);
  antesRef.current = antes;
  const elegivel = ativo && !!usuario && !jaViu(TOUR_ACERVO, usuario.id, "convite") && !jaViu(TOUR_ACERVO, usuario.id, "visto");

  useEffect(() => {
    if (!elegivel || !usuario || feito.current) return;
    let t = 0;
    const tentar = () => {
      if (feito.current) return;
      const pendente = antesRef.current.some((a) => a.ativo && !jaViu(a.tour, usuario.id, "convite") && !jaViu(a.tour, usuario.id, "visto"));
      if (useTour.getState().ativo || pendente || document.querySelector(".aviso-af, .lanc-app")) { t = window.setTimeout(tentar, REPETIR_MS); return; }
      feito.current = true;
      marcarVisto(TOUR_ACERVO, usuario.id, "convite");
      navigate("/acervo");
      iniciar(TOUR_ACERVO, passosTourAcervo);
    };
    t = window.setTimeout(tentar, ATRASO_MS);
    return () => window.clearTimeout(t);
  }, [elegivel, usuario, navigate, iniciar]);

  return null;
}
