import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  contentTranslations,
  localizeContent,
  localizeContentList,
  localizeGenres,
  localizedGenreName,
  localizedSynopsis,
  localizedTitle,
} from "../src/i18n/content.ts";

const messagesDir = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "src",
  "messages",
);

function loadDictionary(locale: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(messagesDir, `${locale}.json`), "utf8"));
}

const LOCALES = ["pt", "en", "es", "fr"];

const MOVIE_SLUGS = [
  "a-virgem-princesa-africana",
  "top-mais-queridos-semba-campeonato-oracao",
  "geracao-oracao-a-zungueira-maweza",
  "romance-na-sanzala",
  "filme-angola-completo",
  "somos-todos-criancas-para-sempre",
  "caravana-da-alegria",
  "um-filme-final-edits-1",
];

const BOOK_SLUGS = [
  "polyglots-bible-study-book-of-mark",
  "40-days-nights-prayer-fast-full-moon",
  "wedding-day-of-the-most-romantic-man",
  "last-virgin-of-the-world",
  "marry-virgin-in-your-twenties",
  "learn-abc-countries-and-bible-sentences",
  "fixing-women",
  "threesome-god-husband-and-wife",
  "god-against-mankind-against-machine",
  "osanda-a-princesa-bantu-africana",
  "jesus-manual-of-life-family-unite",
  "lets-have-a-baby-children-special",
  "the-ultimate-shortcut-to-heaven",
];

const GENRE_SLUGS = [
  "acao",
  "animacao",
  "aventura",
  "comedia",
  "documentario",
  "drama",
  "familia",
  "ficcao-cientifica",
  "infantil",
  "religioso",
  "romance",
  "suspense",
  "teatro",
  "terror",
];

// ---------------------------------------------------------------------------
// Dicionários: paridade de chaves e secção "genres"
// ---------------------------------------------------------------------------

describe("dicionários de mensagens", () => {
  it("pt, en, es e fr têm exatamente as mesmas chaves", () => {
    const dictionaries = LOCALES.map((locale) => loadDictionary(locale));
    const flattenKeys = (value: unknown, prefix = ""): string[] =>
      Object.entries(value as Record<string, unknown>).flatMap(([key, v]) =>
        v !== null && typeof v === "object"
          ? flattenKeys(v, `${prefix}${key}.`)
          : [`${prefix}${key}`],
      );

    const reference = flattenKeys(dictionaries[0]).sort();
    for (let i = 1; i < dictionaries.length; i += 1) {
      assert.deepEqual(flattenKeys(dictionaries[i]).sort(), reference);
    }
  });

  it("todas as secções top-level incluem 'genres'", () => {
    for (const locale of LOCALES) {
      const dictionary = loadDictionary(locale);
      assert.ok("genres" in dictionary, `falta "genres" em ${locale}.json`);
    }
  });

  it("a secção genres cobre os 14 slugs com valores não vazios", () => {
    for (const locale of LOCALES) {
      const dictionary = loadDictionary(locale) as {
        genres: Record<string, string>;
      };
      assert.deepEqual(Object.keys(dictionary.genres).sort(), [
        ...GENRE_SLUGS,
      ].sort());
      for (const slug of GENRE_SLUGS) {
        assert.ok(
          dictionary.genres[slug].trim().length > 0,
          `género "${slug}" vazio em ${locale}.json`,
        );
      }
    }
  });

  it("os nomes de género diferem entre idiomas (não é o mesmo texto)", () => {
    const pt = loadDictionary("pt") as { genres: Record<string, string> };
    const en = loadDictionary("en") as { genres: Record<string, string> };
    assert.notEqual(pt.genres.acao, en.genres.acao);
    assert.notEqual(pt.genres.terror, en.genres.terror);
  });
});

// ---------------------------------------------------------------------------
// Mapa de traduções de conteúdo
// ---------------------------------------------------------------------------

describe("contentTranslations", () => {
  it("cobre exatamente os 8 filmes e 13 livros do catálogo", () => {
    assert.deepEqual(
      Object.keys(contentTranslations).sort(),
      [...MOVIE_SLUGS, ...BOOK_SLUGS].sort(),
    );
  });

  it("filmes têm título e sinopse em en, es e fr", () => {
    for (const slug of MOVIE_SLUGS) {
      for (const locale of ["en", "es", "fr"] as const) {
        const fields = contentTranslations[slug]?.[locale];
        assert.ok(fields, `falta tradução ${locale} de "${slug}"`);
        assert.ok(fields.title?.trim(), `falta título ${locale} de "${slug}"`);
        assert.ok(
          fields.synopsis?.trim(),
          `falta sinopse ${locale} de "${slug}"`,
        );
      }
    }
  });

  it("livros têm título em pt, es e fr e sinopse em en, es e fr", () => {
    for (const slug of BOOK_SLUGS) {
      for (const locale of ["pt", "es", "fr"] as const) {
        const fields = contentTranslations[slug]?.[locale];
        assert.ok(fields, `falta tradução ${locale} de "${slug}"`);
        assert.ok(
          fields.title?.trim(),
          `falta título ${locale} de "${slug}"`,
        );
      }
      for (const locale of ["en", "es", "fr"] as const) {
        const fields = contentTranslations[slug]?.[locale];
        assert.ok(fields, `falta tradução ${locale} de "${slug}"`);
        assert.ok(
          fields.synopsis?.trim(),
          `falta sinopse ${locale} de "${slug}"`,
        );
      }
    }
  });
});

// ---------------------------------------------------------------------------
// Helpers de localização
// ---------------------------------------------------------------------------

describe("localizeContent / localizedTitle / localizedSynopsis", () => {
  const movie = {
    slug: "romance-na-sanzala",
    title: "Romance na sanzala",
    synopsis: "Filme em kimbundu «Romance na sanzala» (Turma dos bonecos).",
  };

  it("traduz título e sinopse no locale com entrada", () => {
    const localized = localizeContent(movie, "en");
    assert.equal(localized.title, "Romance in the Sanzala");
    assert.match(localized.synopsis ?? "", /Kimbundu film/);
    assert.equal(localized.slug, movie.slug);
  });

  it("mantém o original quando o locale não tem entrada (pt)", () => {
    const localized = localizeContent(movie, "pt");
    assert.equal(localized.title, movie.title);
    assert.equal(localized.synopsis, movie.synopsis);
  });

  it("devolve o mesmo objeto sem locale", () => {
    assert.equal(localizeContent(movie), movie);
  });

  it("não altera o objeto original", () => {
    localizeContent(movie, "en");
    assert.equal(movie.title, "Romance na sanzala");
  });

  it("localizedTitle e localizedSynopsis fazem fallback", () => {
    assert.equal(localizedTitle(movie, "fr"), "Romance dans la sanzala");
    assert.equal(localizedTitle(movie, "pt"), movie.title);
    assert.equal(localizedTitle(movie), movie.title);
    assert.match(localizedSynopsis(movie, "es") ?? "", /Película en kimbundu/);
    assert.equal(localizedSynopsis(movie, "pt"), movie.synopsis);
  });

  it("slugs desconhecidos caem no original", () => {
    const unknown = { slug: "nao-existe", title: "Original", synopsis: "Sinopse" };
    assert.equal(localizeContent(unknown, "en").title, "Original");
    assert.equal(localizedTitle(unknown, "en"), "Original");
    assert.equal(localizedSynopsis(unknown, "en"), "Sinopse");
  });

  it("localizeContentList localiza todos os itens", () => {
    const items = [
      movie,
      { slug: "filme-angola-completo", title: "Filme Angola (Completo)", synopsis: "Filme Angola completo — Turma dos bonecos." },
      { slug: "desconhecido", title: "Outro", synopsis: null },
    ];

    const localized = localizeContentList(items, "en");
    assert.equal(localized[0].title, "Romance in the Sanzala");
    assert.equal(localized[1].title, "Angola Film (Full)");
    assert.equal(localized[2].title, "Outro");
    assert.equal(localized.length, 3);
  });

  it("sinopse null sem tradução permanece null", () => {
    const item = { slug: "sem-sinopse", title: "T", synopsis: null };
    assert.equal(localizedSynopsis(item, "en"), null);
  });
});

// ---------------------------------------------------------------------------
// Géneros
// ---------------------------------------------------------------------------

describe("localizeGenres / localizedGenreName", () => {
  const names = {
    acao: "Action",
    terror: "Horror",
  };

  const genres = [
    { id: "1", slug: "acao", name: "Ação" },
    { id: "2", slug: "terror", name: "Terror" },
    { id: "3", slug: "novo-genero", name: "Novo Género" },
  ];

  it("traduz os nomes conhecidos e mantém os desconhecidos", () => {
    const localized = localizeGenres(genres, names);
    assert.equal(localized[0].name, "Action");
    assert.equal(localized[1].name, "Horror");
    assert.equal(localized[2].name, "Novo Género");
  });

  it("mantém os originais sem dicionário", () => {
    assert.deepEqual(localizeGenres(genres), genres);
  });

  it("não altera a lista original", () => {
    localizeGenres(genres, names);
    assert.equal(genres[0].name, "Ação");
  });

  it("localizedGenreName faz fallback para o nome da BD", () => {
    assert.equal(localizedGenreName(genres[0], names), "Action");
    assert.equal(localizedGenreName(genres[2], names), "Novo Género");
    assert.equal(localizedGenreName(genres[0]), "Ação");
  });

  it("os 14 slugs do dicionário coincidem com os géneros da BD", () => {
    for (const locale of LOCALES) {
      const dictionary = loadDictionary(locale) as {
        genres: Record<string, string>;
      };
      for (const slug of GENRE_SLUGS) {
        assert.equal(
          localizedGenreName({ slug, name: "BD" }, dictionary.genres),
          dictionary.genres[slug],
        );
      }
    }
  });
});
