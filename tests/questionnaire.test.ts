import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { questionnaireSchema } from "../src/lib/questionnaire.ts";

function validAnswers(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    q1: "no",
    q2: "no",
    q3: "no",
    q4: "no",
    q5: "no",
    q6: "no",
    q7: "yes",
    declaration: true,
    ...overrides,
  };
}

describe("questionnaireSchema", () => {
  it("aceita respostas completas e declaração aceite", () => {
    const result = questionnaireSchema.safeParse(validAnswers());
    assert.equal(result.success, true);
  });

  it("aceita Sim nas perguntas 1–6 (só alerta o admin)", () => {
    const result = questionnaireSchema.safeParse(
      validAnswers({ q1: "yes", q4: "yes", q6: "yes" }),
    );
    assert.equal(result.success, true);
  });

  it("rejeita questionário em falta", () => {
    const result = questionnaireSchema.safeParse(undefined);
    assert.equal(result.success, false);
  });

  it("rejeita respostas em falta", () => {
    const answers = validAnswers();
    delete (answers as Record<string, unknown>).q3;
    const result = questionnaireSchema.safeParse(answers);
    assert.equal(result.success, false);
  });

  it("rejeita pergunta 7 = no (confirmação obrigatória)", () => {
    const result = questionnaireSchema.safeParse(validAnswers({ q7: "no" }));
    assert.equal(result.success, false);
  });

  it("rejeita declaração não aceite", () => {
    const result = questionnaireSchema.safeParse(
      validAnswers({ declaration: false }),
    );
    assert.equal(result.success, false);
  });

  it("rejeita valores fora de yes/no", () => {
    const result = questionnaireSchema.safeParse(validAnswers({ q2: "maybe" }));
    assert.equal(result.success, false);
  });

  it("rejeita chaves extra (strict)", () => {
    const result = questionnaireSchema.safeParse(
      validAnswers({ extra: "x" }),
    );
    assert.equal(result.success, false);
  });
});
