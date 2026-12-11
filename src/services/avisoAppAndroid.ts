// Aviso "app Android da Central do Assinante": cada pessoa (usuário do Workspace) vê uma única vez, neste computador.
// Para atualizar o número, troque QTD_PESSOAS_APP (e o ID, se quiser que todos vejam de novo).
export const ID_AVISO_APP_ANDROID = "app-android-45";
export const QTD_PESSOAS_APP = 45;
export const chaveAvisoAppAndroid = (usuarioId: string | number) => `workspace:aviso:${ID_AVISO_APP_ANDROID}:${usuarioId}`;
export const jaViuAvisoAppAndroid = (usuarioId: string | number) => {
  try { return localStorage.getItem(chaveAvisoAppAndroid(usuarioId)) === "1"; } catch { return true; }
};
export const marcarAvisoAppAndroid = (usuarioId: string | number) => {
  try { localStorage.setItem(chaveAvisoAppAndroid(usuarioId), "1"); } catch { /* só não lembra entre sessões */ }
};
