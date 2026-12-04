/** Enfeites de Natal valem de 1º de dezembro até o Dia de Reis (6 de janeiro). */
export function epocaDeNatal(d = new Date()) {
  const m = d.getMonth(), dia = d.getDate();
  return m === 11 || (m === 0 && dia <= 6);
}
