import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  daysUntil,
  escapeLikeValue,
  extractYouTubeId,
  formatDate,
  formatKz,
  formatMinutes,
  formatMoney,
  formatProgress,
  formatUsd,
  parsePage,
  previewSource,
  slugify,
} from "../src/lib/format.ts";

describe("formatKz", () => {
  it("formata kwanzas sem decimais", () => {
    const result = formatKz(2500);
    assert.match(result, /2[\s.,]?500/);
    assert.ok(!result.includes(",00"));
  });
});

describe("formatUsd", () => {
  it("formata dólares com 2 decimais", () => {
    assert.equal(formatUsd(9.99), "$9.99");
  });
});

describe("formatMoney", () => {
  it("usa AOA para AOA e USD para USD", () => {
    assert.equal(formatMoney(1000, "AOA"), formatKz(1000));
    assert.equal(formatMoney(5, "USD"), "$5.00");
  });
});

describe("formatMinutes", () => {
  it("devolve string vazia para valores inválidos", () => {
    assert.equal(formatMinutes(null), "");
    assert.equal(formatMinutes(0), "");
    assert.equal(formatMinutes(-5), "");
  });

  it("formata minutos abaixo de 60", () => {
    assert.equal(formatMinutes(45), "45 min");
  });

  it("formata horas e minutos", () => {
    assert.equal(formatMinutes(90), "1h 30min");
    assert.equal(formatMinutes(120), "2h");
  });
});

describe("formatProgress", () => {
  it("limita entre 0 e 100", () => {
    assert.equal(formatProgress(-10), "0%");
    assert.equal(formatProgress(150), "100%");
    assert.equal(formatProgress(42.4), "42%");
    assert.equal(formatProgress(42.6), "43%");
  });
});

describe("formatDate", () => {
  it("formata data em pt-AO por omissão", () => {
    const result = formatDate("2026-01-15T12:00:00.000Z", "pt");
    assert.match(result, /15/);
    assert.match(result, /2026/);
  });

  it("formata data em en-GB", () => {
    const result = formatDate("2026-01-15T12:00:00.000Z", "en");
    assert.match(result, /15/);
    assert.match(result, /2026/);
  });
});

describe("daysUntil", () => {
  it("nunca retorna negativo", () => {
    const past = new Date(Date.now() - 86_400_000).toISOString();
    assert.equal(daysUntil(past), 0);
  });

  it("arredonda para cima", () => {
    const future = new Date(Date.now() + 36 * 3600 * 1000).toISOString();
    assert.equal(daysUntil(future), 2);
  });
});

describe("slugify", () => {
  it("remove acentos e normaliza", () => {
    assert.equal(slugify("Coração de África"), "coracao-de-africa");
  });

  it("remove caracteres especiais e espaços", () => {
    assert.equal(slugify("  Hello, World!  "), "hello-world");
  });

  it("remove hífens nas extremidades", () => {
    assert.equal(slugify("---test---"), "test");
  });

  it("devolve vazio para valores sem caracteres válidos", () => {
    assert.equal(slugify("!!!"), "");
  });
});

describe("escapeLikeValue", () => {
  it("escapa caracteres de wildcard do PostgREST", () => {
    assert.equal(escapeLikeValue("100%"), "100\\%");
    assert.equal(escapeLikeValue("a_b"), "a\\_b");
    assert.equal(escapeLikeValue("a\\b"), "a\\\\b");
  });

  it("remove parênteses e vírgulas usados em .or()", () => {
    assert.equal(escapeLikeValue("foo,bar(baz)"), "foo bar baz");
  });

  it("limita o comprimento a 120 caracteres", () => {
    assert.equal(escapeLikeValue("x".repeat(200)).length, 120);
  });

  it("faz trim", () => {
    assert.equal(escapeLikeValue("  abc  "), "abc");
  });
});

describe("parsePage", () => {
  it("devolve 1 para valores ausentes ou inválidos", () => {
    assert.equal(parsePage(undefined), 1);
    assert.equal(parsePage(""), 1);
    assert.equal(parsePage("abc"), 1);
    assert.equal(parsePage("0"), 1);
    assert.equal(parsePage("-3"), 1);
    assert.equal(parsePage("1.5"), 1);
  });

  it("devolve o inteiro positivo", () => {
    assert.equal(parsePage("1"), 1);
    assert.equal(parsePage("7"), 7);
    assert.equal(parsePage(" 12 "), 12);
  });

  it("usa o primeiro valor quando é array", () => {
    assert.equal(parsePage(["3", "9"]), 3);
  });

  it("faz clamp ao máximo", () => {
    assert.equal(parsePage("999"), 100);
    assert.equal(parsePage("999", 10), 10);
    assert.equal(parsePage("10", 10), 10);
  });
});

describe("extractYouTubeId", () => {
  it("extrai de youtube.com/watch", () => {
    assert.equal(
      extractYouTubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
      "dQw4w9WgXcQ",
    );
  });

  it("extrai de youtu.be", () => {
    assert.equal(
      extractYouTubeId("https://youtu.be/dQw4w9WgXcQ"),
      "dQw4w9WgXcQ",
    );
  });

  it("extrai de embed", () => {
    assert.equal(
      extractYouTubeId("https://www.youtube.com/embed/dQw4w9WgXcQ"),
      "dQw4w9WgXcQ",
    );
  });

  it("extrai de shorts", () => {
    assert.equal(
      extractYouTubeId("https://www.youtube.com/shorts/dQw4w9WgXcQ"),
      "dQw4w9WgXcQ",
    );
  });

  it("aceita ID puro de 11 caracteres", () => {
    assert.equal(extractYouTubeId("dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  });

  it("devolve null para URLs inválidas", () => {
    assert.equal(extractYouTubeId("https://example.com/video"), null);
    assert.equal(extractYouTubeId(""), null);
    assert.equal(extractYouTubeId("tooshort"), null);
  });

  it("extrai quando o id não é o primeiro parâmetro", () => {
    assert.equal(
      extractYouTubeId("https://www.youtube.com/watch?feature=share&v=dQw4w9WgXcQ"),
      "dQw4w9WgXcQ",
    );
  });

  it("extrai de youtube-nocookie.com e m.youtube.com", () => {
    assert.equal(
      extractYouTubeId("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"),
      "dQw4w9WgXcQ",
    );
    assert.equal(
      extractYouTubeId("https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=42"),
      "dQw4w9WgXcQ",
    );
  });
});

describe("previewSource", () => {
  it("prefere o trailer oficial", () => {
    assert.equal(
      previewSource({
        trailer_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        youtube_url: "https://youtu.be/abcdefghijk",
      }),
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    );
  });

  it("usa o vídeo do título quando não há trailer", () => {
    assert.equal(
      previewSource({ trailer_url: null, youtube_url: "https://youtu.be/abcdefghijk" }),
      "https://youtu.be/abcdefghijk",
    );
  });

  it("devolve null quando não há nenhuma fonte", () => {
    assert.equal(previewSource({}), null);
    assert.equal(previewSource({ trailer_url: null, youtube_url: null }), null);
  });
});
