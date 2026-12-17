// Quem é o dono das Pegadinhas (o Lucas). Mesmo critério do dono dos efeitos sonoros:
// o primeiro nome é "lucas". O servidor confere de novo a cada envio (admin:play-prank-effect).
const semAcento = (s: string | null | undefined) =>
  String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export const ehDonoPegadinhas = (nome?: string | null): boolean =>
  semAcento(nome).trim().split(/\s+/)[0] === "lucas";
