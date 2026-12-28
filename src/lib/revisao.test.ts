import { describe, expect, it } from "vitest";
import { ordenarParaRevisao } from "./revisao";

// Sem embaralhar, para a ordem ficar verificável.
const semMisturar = <T,>(xs: readonly T[]): T[] => [...xs];

describe("ordenarParaRevisao", () => {
  it("põe os erros na frente dos acertos", () => {
    const ordem = ordenarParaRevisao(
      [
        { question_id: "acertou-1", is_correct: true },
        { question_id: "errou-1", is_correct: false },
        { question_id: "acertou-2", is_correct: true },
        { question_id: "errou-2", is_correct: false },
      ],
      ["acertou-1", "acertou-2", "errou-1", "errou-2"],
      semMisturar,
    );
    expect(ordem).toEqual(["errou-1", "errou-2", "acertou-1", "acertou-2"]);
  });

  it("ignora questão que saiu do edital ou foi ocultada", () => {
    const ordem = ordenarParaRevisao(
      [
        { question_id: "viva", is_correct: false },
        { question_id: "despublicada", is_correct: false },
        { question_id: "apagada", is_correct: true },
      ],
      ["viva"],
      semMisturar,
    );
    expect(ordem).toEqual(["viva"]);
  });

  it("conta cada questão uma vez, pela tentativa que vier primeiro", () => {
    // fetchExamAttempts entrega a mais recente primeiro; aqui a questão foi
    // errada no passado e acertada depois, então vale como acerto.
    const ordem = ordenarParaRevisao(
      [
        { question_id: "q1", is_correct: true },
        { question_id: "q1", is_correct: false },
        { question_id: "q2", is_correct: false },
      ],
      ["q1", "q2"],
      semMisturar,
    );
    expect(ordem).toEqual(["q2", "q1"]);
  });

  it("devolve vazio para quem ainda não respondeu nada", () => {
    expect(ordenarParaRevisao([], ["q1", "q2"], semMisturar)).toEqual([]);
  });

  it("devolve vazio quando o edital não tem mais nenhuma das respondidas", () => {
    expect(ordenarParaRevisao([{ question_id: "q1", is_correct: false }], [], semMisturar)).toEqual([]);
  });
});
