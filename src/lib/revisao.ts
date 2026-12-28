// Seleção da revisão: o aluno escolhe refazer o que já respondeu no edital.
//
// Diferente do treino, que busca o que ainda não foi visto, aqui a fonte é o
// histórico. A ordem não é aleatória: erros primeiro. Revisar o que já se
// acertou de primeira rende pouco, e quem abre a revisão quer justamente
// reencontrar o que o derrubou. Os acertos vêm na sequência porque acerto por
// chute também precisa voltar — só não precisa vir antes.

export type TentativaResumo = { question_id: string; is_correct: boolean };

/** Fisher–Yates, igual ao sorteio do treino. */
export const embaralhar = <T,>(xs: readonly T[]): T[] => {
  const arr = [...xs];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

/**
 * Ordena para a revisão as questões já respondidas: erros primeiro, acertos
 * depois, embaralhados dentro de cada grupo.
 *
 * `tentativas` deve vir com uma entrada por questão (a mais recente), como
 * fetchExamAttempts já devolve — assim uma questão errada há meses e acertada
 * ontem conta como acerto, e não volta na frente da fila.
 *
 * `publicadas` filtra o histórico pelo que ainda existe e está visível no
 * edital: questão despublicada ou apagada não deve reaparecer na revisão.
 */
export const ordenarParaRevisao = (
  tentativas: readonly TentativaResumo[],
  publicadas: Iterable<string>,
  misturar: <T>(xs: readonly T[]) => T[] = embaralhar,
): string[] => {
  const validas = new Set(publicadas);
  const vistas = new Set<string>();
  const erros: string[] = [];
  const acertos: string[] = [];

  for (const t of tentativas) {
    if (!t?.question_id) continue;
    if (!validas.has(t.question_id)) continue;
    if (vistas.has(t.question_id)) continue;
    vistas.add(t.question_id);
    (t.is_correct ? acertos : erros).push(t.question_id);
  }

  return [...misturar(erros), ...misturar(acertos)];
};
