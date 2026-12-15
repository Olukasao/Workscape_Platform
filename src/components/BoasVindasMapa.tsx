import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useSession } from "../stores/workspace";
import { jaViu, marcarVisto, useTour } from "../tour/tour";
import { passosTourMapa, TOUR_MAPA } from "../tour/passosMapa";
import { TOUR_REDE } from "../tour/passosRede";

// Espera um pouco mais que os outros avisos: logo depois de atualizar aparecem a comemoração da versão e outros avisos.
const ATRASO_MS = 4000;
const REPETIR_MS = 2000;
// Avisos que ocupam o meio da tela: a apresentação só abre quando nenhum deles está aberto (duas checagens seguidas).
const OUTROS_AVISOS = ".atualizacao-camada, .comemoracao-fundo, .asn-fundo, .aaa-fundo, .lanc-app, .aviso-af, [role='dialog'][aria-modal='true']";

/**
 * Novidade da 0.7.57: logo que o Workspace abre depois de atualizar (uma única vez por pessoa), quem tem acesso à Rede vai
 * para Rede > Mapa e a apresentação abre no meio da tela. Espera qualquer outro aviso ou tour terminar antes; quem ainda vai
 * ver o tour completo da Rede não precisa desta (o tour da Rede já passa pelo Mapa).
 */
export default function BoasVindasMapa({ ativo }: { ativo: boolean }) {
  const usuario = useSession((s) => s.user);
  const iniciar = useTour((s) => s.iniciar);
  const navigate = useNavigate();
  const feito = useRef(false);
  const elegivel = ativo && !!usuario && !jaViu(TOUR_MAPA, usuario.id, "convite") && !jaViu(TOUR_MAPA, usuario.id, "visto");

  useEffect(() => {
    if (!elegivel || !usuario || feito.current) return;
    let t = 0;
    let livre = 0;
    const tentar = () => {
      if (feito.current) return;
      if (!jaViu(TOUR_REDE, usuario.id, "convite") && !jaViu(TOUR_REDE, usuario.id, "visto")) {
        // O tour completo da Rede ainda vai abrir e inclui o Mapa: espera ele começar e não abre o segundo.
        t = window.setTimeout(tentar, REPETIR_MS);
        return;
      }
      if (useTour.getState().ativo?.id === TOUR_REDE) { feito.current = true; marcarVisto(TOUR_MAPA, usuario.id, "convite"); return; }
      if (useTour.getState().ativo || document.querySelector(OUTROS_AVISOS)) { livre = 0; t = window.setTimeout(tentar, REPETIR_MS); return; }
      if (++livre < 2) { t = window.setTimeout(tentar, REPETIR_MS); return; }
      feito.current = true;
      marcarVisto(TOUR_MAPA, usuario.id, "convite");
      navigate("/rede");
      iniciar(TOUR_MAPA, passosTourMapa);
    };
    t = window.setTimeout(tentar, ATRASO_MS);
    return () => window.clearTimeout(t);
  }, [elegivel, usuario, navigate, iniciar]);

  return null;
}
