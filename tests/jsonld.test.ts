import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import * as nodeModule from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

// Os módulos de src usam o alias de tsconfig `@/*`; o node --test não o
// resolve, por isso registamos um resolver síncrono antes do import dinâmico.
// (@types/node do projeto é v20 e não expõe `registerHooks`, que existe no
// runtime — por isso o cast.)
type ResolveHook = (
  specifier: string,
  context: object,
  nextResolve: (specifier: string, context?: object) => { url: string },
) => { url: string };

const { registerHooks } = nodeModule as unknown as {
  registerHooks: (hooks: { resolve: ResolveHook }) => void;
};

const root = path.resolve(import.meta.dirname, "..");
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const base = path.join(root, "src", specifier.slice(2));
      for (const candidate of [`${base}.ts`, `${base}.tsx`, base]) {
        if (existsSync(candidate) && statSync(candidate).isFile()) {
          return nextResolve(pathToFileURL(candidate).href, context);
        }
      }
    }
    return nextResolve(specifier, context);
  },
});

const {
  breadcrumbJsonLd,
  bookJsonLd,
  isoDuration,
  movieJsonLd,
  tvSeriesJsonLd,
} = await import("../src/lib/jsonld.ts");

describe("isoDuration", () => {
  it("formata minutos em ISO 8601", () => {
    assert.equal(isoDuration(45), "PT45M");
    assert.equal(isoDuration(90), "PT1H30M");
    assert.equal(isoDuration(120), "PT2H");
    assert.equal(isoDuration(60), "PT1H");
  });
});

describe("breadcrumbJsonLd", () => {
  it("gera ListItem com posições e URLs absolutas", () => {
    const data = breadcrumbJsonLd("pt", [
      { name: "Início", path: "/" },
      { name: "Filmes", path: "/filmes" },
      { name: "Título", path: "/filmes/abc" },
    ]) as Record<string, unknown> & { itemListElement: Record<string, unknown>[] };
    assert.equal(data["@type"], "BreadcrumbList");
    assert.equal(data.itemListElement.length, 3);
    assert.deepEqual(
      data.itemListElement.map((item) => item.position),
      [1, 2, 3],
    );
    assert.equal(data.itemListElement[2].item, "http://localhost:3000/pt/filmes/abc");
    assert.equal(data.itemListElement[0].name, "Início");
  });
});

describe("movieJsonLd", () => {
  const input = {
    locale: "pt" as const,
    slug: "abc",
    path: "/filmes/abc",
    title: "Filme Teste",
    description: "Sinopse.",
    image: "https://cdn.example/poster.jpg",
    releaseYear: 2024,
    genres: ["Drama", "Família"],
    durationMinutes: 132,
  };

  it("gera Movie com campos completos", () => {
    const data = movieJsonLd(input) as Record<string, unknown>;
    assert.equal(data["@context"], "https://schema.org");
    assert.equal(data["@type"], "Movie");
    assert.equal(data.name, "Filme Teste");
    assert.equal(data.url, "http://localhost:3000/pt/filmes/abc");
    assert.equal(data.inLanguage, "pt");
    assert.equal(data.description, "Sinopse.");
    assert.equal(data.image, "https://cdn.example/poster.jpg");
    assert.equal(data.dateCreated, "2024");
    assert.equal(data.duration, "PT2H12M");
    assert.deepEqual(data.genre, ["Drama", "Família"]);
  });

  it("omite campos opcionais ausentes e nunca marca aggregateRating", () => {
    const data = movieJsonLd({
      locale: "en",
      slug: "x",
      path: "/filmes/x",
      title: "X",
    }) as Record<string, unknown>;
    assert.equal("description" in data, false);
    assert.equal("image" in data, false);
    assert.equal("duration" in data, false);
    assert.equal("aggregateRating" in data, false);
  });
});

describe("tvSeriesJsonLd", () => {
  it("gera TVSeries com campos completos", () => {
    const data = tvSeriesJsonLd({
      locale: "pt",
      slug: "serie-abc",
      path: "/series/serie-abc",
      title: "Série Teste",
      description: "Sinopse da série.",
      image: "https://cdn.example/poster.jpg",
      releaseYear: 2020,
      genres: ["Ação"],
    }) as Record<string, unknown>;
    assert.equal(data["@type"], "TVSeries");
    assert.equal(data.name, "Série Teste");
    assert.equal(data.url, "http://localhost:3000/pt/series/serie-abc");
    assert.equal(data.description, "Sinopse da série.");
    assert.equal(data.image, "https://cdn.example/poster.jpg");
    assert.equal(data.dateCreated, "2020");
    assert.deepEqual(data.genre, ["Ação"]);
    assert.equal("aggregateRating" in data, false);
  });
});

describe("bookJsonLd", () => {
  it("gera Book com autor, editora e datas", () => {
    const data = bookJsonLd({
      locale: "pt",
      slug: "livro-abc",
      path: "/livros/livro-abc",
      title: "Livro Teste",
      description: "Sinopse do livro.",
      image: "https://cdn.example/cover.jpg",
      author: "Maria Silva",
      pages: 220,
      publisher: "Editora X",
      publishedAt: "2021-05-10T00:00:00.000Z",
      language: "pt",
    }) as Record<string, unknown>;
    assert.equal(data["@type"], "Book");
    assert.equal(data.bookFormat, "https://schema.org/EBook");
    assert.equal(data.name, "Livro Teste");
    assert.deepEqual(data.author, { "@type": "Person", name: "Maria Silva" });
    assert.equal(data.numberOfPages, 220);
    assert.deepEqual(data.publisher, { "@type": "Organization", name: "Editora X" });
    assert.equal(data.datePublished, "2021-05-10");
    assert.equal(data.inLanguage, "pt");
  });

  it("omite campos opcionais ausentes", () => {
    const data = bookJsonLd({
      locale: "en",
      slug: "x",
      path: "/livros/x",
      title: "X",
    }) as Record<string, unknown>;
    assert.equal("author" in data, false);
    assert.equal("numberOfPages" in data, false);
    assert.equal("publisher" in data, false);
    assert.equal("datePublished" in data, false);
  });
});
