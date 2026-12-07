import type { BrowserSite } from "../../electron/browserTabs";

/** Pede ao Navegador do Workspace que mude para um site (a tela escuta este evento e troca a aba). */
export const EVENTO_SITE_NAVEGADOR = "workspace:navegador-site";

/** Pré-cadastro do SGP (Pessoa física / Pessoa jurídica): usado na barra do Navegador e nas abas laterais. */
export const PRECADASTRO = [
  { id: "F", rotulo: "Pessoa física", curto: "PF", url: "https://acessanet.sgp.net.br/public/precadastro/F/" },
  { id: "J", rotulo: "Pessoa jurídica", curto: "PJ", url: "https://acessanet.sgp.net.br/public/precadastro/J/" },
] as const;

/**
 * Abre uma página do SGP dentro do próprio Workspace (Navegador > SGP). Fora do app Windows, ou se algo falhar,
 * cai no comportamento antigo: abre no navegador do computador.
 */
export async function abrirSgpNoWorkspace(url: string, navigate: (caminho: string) => void) {
  const desktop = window.desktop;
  if (!desktop) return;
  try {
    await desktop.browserOpenSgp(url);
    window.dispatchEvent(new CustomEvent<BrowserSite>(EVENTO_SITE_NAVEGADOR, { detail: "sgp" }));
    navigate("/navegador");
  } catch {
    await desktop.openSgpLink(url);
  }
}
