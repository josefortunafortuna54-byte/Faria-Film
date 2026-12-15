import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { defaultLocale, isLocale, locales } from "../src/i18n/config.ts";
import { localePath } from "../src/i18n/paths.ts";

describe("isLocale", () => {
  it("aceita locales suportados", () => {
    assert.equal(isLocale("pt"), true);
    assert.equal(isLocale("en"), true);
    assert.equal(isLocale("es"), true);
    assert.equal(isLocale("fr"), true);
  });

  it("rejeita locales inválidos", () => {
    assert.equal(isLocale("de"), false);
    assert.equal(isLocale(""), false);
    assert.equal(isLocale("PT"), false);
  });
});

describe("locales / defaultLocale", () => {
  it("inclui pt, en, es e fr", () => {
    assert.deepEqual([...locales], ["pt", "en", "es", "fr"]);
    assert.equal(defaultLocale, "pt");
  });
});

describe("localePath", () => {
  it("prefixa o locale", () => {
    assert.equal(localePath("pt", "/filmes"), "/pt/filmes");
    assert.equal(localePath("en", "/series"), "/en/series");
    assert.equal(localePath("es", "/livros"), "/es/livros");
    assert.equal(localePath("fr", "/premium"), "/fr/premium");
  });

  it("normaliza caminho sem barra inicial", () => {
    assert.equal(localePath("pt", "livros"), "/pt/livros");
  });

  it("trata a raiz", () => {
    assert.equal(localePath("pt", "/"), "/pt");
    assert.equal(localePath("en", ""), "/en");
  });

  it("preserva query string", () => {
    assert.equal(
      localePath("pt", "/pesquisa?q=teste"),
      "/pt/pesquisa?q=teste",
    );
  });
});
