// Aviso "site novo de Natal": cada pessoa (usuário do Workspace) vê uma única vez. O "visto" fica neste computador,
// separado por usuário, como nos tours. Para anunciar outra coisa, troque ID e o texto em AvisoSiteNatal.tsx.
export const ID_AVISO_SITE_NATAL = "site-natal-2026";
export const chaveAvisoSiteNatal = (usuarioId: string | number) => `workspace:aviso:${ID_AVISO_SITE_NATAL}:${usuarioId}`;
export const jaViuAvisoSiteNatal = (usuarioId: string | number) => {
  try { return localStorage.getItem(chaveAvisoSiteNatal(usuarioId)) === "1"; } catch { return true; /* sem armazenamento: não insiste */ }
};
export const marcarAvisoSiteNatal = (usuarioId: string | number) => {
  try { localStorage.setItem(chaveAvisoSiteNatal(usuarioId), "1"); } catch { /* só não lembra entre sessões */ }
};
