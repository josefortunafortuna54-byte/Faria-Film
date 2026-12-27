import { z } from "zod";

/** Número de perguntas Sim/Não do questionário de avaliação de conteúdo. */
export const QUESTION_COUNT = 7;

const answer = z.enum(["yes", "no"]);

/**
 * Respostas do questionário de avaliação de conteúdo.
 * - `q1`–`q6`: temas de alerta (Sim apenas sinaliza o admin, não bloqueia);
 * - `q7`: confirmação de veracidade — tem de ser "yes";
 * - `declaration`: declaração do criador — tem de ser aceite.
 */
export const questionnaireSchema = z
  .strictObject({
    q1: answer,
    q2: answer,
    q3: answer,
    q4: answer,
    q5: answer,
    q6: answer,
    q7: z.literal("yes"),
    declaration: z.literal(true),
  });

export type QuestionnaireAnswers = z.infer<typeof questionnaireSchema>;
