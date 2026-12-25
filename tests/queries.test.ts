import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getGenres,
  isHiddenGenreSlug,
  listBooks,
  listMovies,
  listSeries,
  searchAll,
} from "../src/lib/queries.ts";

type Row = Record<string, unknown>;
type Op = { op: string; args: unknown[] };
type Call = { table: string; ops: Op[] };

/**
 * Mock encadeável do cliente Supabase: regista todas as operações por tabela
 * e resolve com os dados (ou erro) configurados para essa tabela.
 */
function createMock(
  tables: Record<string, Row[]>,
  options: { errorTables?: string[] } = {},
) {
  const calls: Call[] = [];

  const from = (table: string) => {
    const call: Call = { table, ops: [] };
    calls.push(call);

    const builder: Record<string, unknown> = {};
    const chain =
      (op: string) =>
      (...args: unknown[]) => {
        call.ops.push({ op, args });
        return builder;
      };

    builder.select = chain("select");
    builder.eq = chain("eq");
    builder.ilike = chain("ilike");
    builder.or = chain("or");
    builder.in = chain("in");
    builder.order = chain("order");
    builder.limit = chain("limit");
    builder.then = (
      resolve: (value: unknown) => void,
      reject: (reason: unknown) => void,
    ) => {
      if (options.errorTables?.includes(table)) {
        return Promise.resolve({
          data: null,
          error: { message: `falha em ${table}` },
        }).then(resolve, reject);
      }
      return Promise.resolve({
        data: tables[table] ?? [],
        error: null,
      }).then(resolve, reject);
    };

    return builder;
  };

  return { client: { from } as unknown as SupabaseClient, calls };
}

function opsFor(calls: Call[], table: string): Op[] {
  const call = calls.find((c) => c.table === table);
  assert.ok(call, `esperava uma consulta à tabela "${table}"`);
  return call.ops;
}

function tablesQueried(calls: Call[]): string[] {
  return calls.map((c) => c.table);
}

function rows(count: number, prefix = "id"): Row[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `${prefix}-${i + 1}`,
    title: `Título ${i + 1}`,
    slug: `titulo-${i + 1}`,
    status: "published",
    created_at: "2026-01-01T00:00:00Z",
  }));
}

// ---------------------------------------------------------------------------
// Géneros escondidos da frente pública
// ---------------------------------------------------------------------------

describe("getGenres — géneros escondidos", () => {
  it("exclui os slugs escondidos (terror) da lista pública", async () => {
    const mock = createMock({
      genres: [
        { id: "1", name: "Ação", slug: "acao" },
        { id: "2", name: "Terror", slug: "terror" },
        { id: "3", name: "Teatro", slug: "teatro" },
      ],
    });

    const genres = await getGenres(mock.client);

    assert.deepEqual(
      genres.map((genre) => genre.slug),
      ["acao", "teatro"],
    );
  });

  it("isHiddenGenreSlug só reconhece slugs escondidos", () => {
    assert.equal(isHiddenGenreSlug("terror"), true);
    assert.equal(isHiddenGenreSlug("teatro"), false);
    assert.equal(isHiddenGenreSlug(""), false);
    assert.equal(isHiddenGenreSlug(null), false);
  });
});

// ---------------------------------------------------------------------------
// Filtro de género aplicado na BD antes do limit
// ---------------------------------------------------------------------------

describe("listMovies — filtro de género", () => {
  it("devolve vazio sem consultar a tabela principal quando não há ligações", async () => {
    const mock = createMock({ movie_genres: [] });

    const result = await listMovies(mock.client, { genreSlug: "acao" });

    assert.deepEqual(result, { items: [], hasMore: false });
    assert.deepEqual(tablesQueried(mock.calls), ["movie_genres"]);
  });

  it("aplica .in(\"id\", ids) antes do .limit", async () => {
    const mock = createMock({
      movie_genres: [{ movie_id: "m1" }, { movie_id: "m2" }],
      movies: rows(3),
    });

    await listMovies(mock.client, { genreSlug: "acao" });

    const ops = opsFor(mock.calls, "movies");
    const inIndex = ops.findIndex((o) => o.op === "in");
    const limitIndex = ops.findIndex((o) => o.op === "limit");

    assert.ok(inIndex >= 0, "esperava operação .in()");
    assert.ok(limitIndex >= 0, "esperava operação .limit()");
    assert.ok(inIndex < limitIndex, ".in() deve vir antes de .limit()");
    assert.deepEqual(ops[inIndex].args, ["id", ["m1", "m2"]]);
  });

  it("filtra por género também em listSeries e listBooks", async () => {
    const seriesMock = createMock({
      series_genres: [{ series_id: "s1" }],
      series: rows(2, "s"),
    });
    await listSeries(seriesMock.client, { genreSlug: "drama" });
    assert.deepEqual(
      seriesMock.calls.map((c) => c.table),
      ["series_genres", "series"],
    );
    assert.deepEqual(
      opsFor(seriesMock.calls, "series").find((o) => o.op === "in")?.args,
      ["id", ["s1"]],
    );

    const booksMock = createMock({
      book_genres: [{ book_id: "b1" }],
      books: rows(2, "b"),
    });
    await listBooks(booksMock.client, { genreSlug: "romance" });
    assert.deepEqual(
      booksMock.calls.map((c) => c.table),
      ["book_genres", "books"],
    );
    assert.deepEqual(
      opsFor(booksMock.calls, "books").find((o) => o.op === "in")?.args,
      ["id", ["b1"]],
    );
  });
});

// ---------------------------------------------------------------------------
// Paginação
// ---------------------------------------------------------------------------

describe("listMovies — paginação", () => {
  it("página 1 pede 49 linhas e devolve 48 com hasMore", async () => {
    const mock = createMock({ movies: rows(49) });

    const result = await listMovies(mock.client, {});

    assert.equal(result.items.length, 48);
    assert.equal(result.hasMore, true);
    assert.deepEqual(
      opsFor(mock.calls, "movies").find((o) => o.op === "limit")?.args,
      [49],
    );
  });

  it("sem linhas extra devolve hasMore=false", async () => {
    const mock = createMock({ movies: rows(48) });

    const result = await listMovies(mock.client, {});

    assert.equal(result.items.length, 48);
    assert.equal(result.hasMore, false);
  });

  it("página 2 pede 97 linhas e devolve até 96", async () => {
    const mock = createMock({ movies: rows(60) });

    const result = await listMovies(mock.client, { page: 2 });

    assert.equal(result.items.length, 60);
    assert.equal(result.hasMore, false);
    assert.deepEqual(
      opsFor(mock.calls, "movies").find((o) => o.op === "limit")?.args,
      [97],
    );
  });

  it("página inválida é tratada como página 1", async () => {
    const mock = createMock({ movies: rows(10) });

    await listMovies(mock.client, { page: 0 });

    assert.deepEqual(
      opsFor(mock.calls, "movies").find((o) => o.op === "limit")?.args,
      [49],
    );
  });
});

// ---------------------------------------------------------------------------
// Escape do texto de pesquisa
// ---------------------------------------------------------------------------

describe("listMovies — pesquisa por texto", () => {
  it("escapa caracteres wildcard no ilike", async () => {
    const mock = createMock({ movies: [] });

    await listMovies(mock.client, { query: "100%" });

    const ilike = opsFor(mock.calls, "movies").find((o) => o.op === "ilike");
    assert.ok(ilike, "esperava operação .ilike()");
    assert.deepEqual(ilike.args, ["title", "%100\\%%"]);
  });

  it("aplica também filtro de tipo (kind)", async () => {
    const mock = createMock({ movies: [] });

    await listMovies(mock.client, { kind: "documentary" });

    const eqs = opsFor(mock.calls, "movies").filter((o) => o.op === "eq");
    assert.ok(
      eqs.some(
        (o) => o.args[0] === "kind" && o.args[1] === "documentary",
      ),
      "esperava filtro .eq(\"kind\", \"documentary\")",
    );
  });
});

// ---------------------------------------------------------------------------
// Erros de BD
// ---------------------------------------------------------------------------

describe("erros de BD", () => {
  it("listMovies lança exceção em falha do Supabase", async () => {
    const mock = createMock({}, { errorTables: ["movies"] });

    await assert.rejects(
      () => listMovies(mock.client, {}),
      /falha em movies/,
    );
  });

  it("searchAll lança exceção em falha do Supabase", async () => {
    const mock = createMock({}, { errorTables: ["series"] });

    await assert.rejects(
      () => searchAll(mock.client, "qualquer"),
      /falha em series/,
    );
  });
});

// ---------------------------------------------------------------------------
// searchAll
// ---------------------------------------------------------------------------

describe("searchAll", () => {
  it("query vazia não consulta nenhuma tabela", async () => {
    const mock = createMock({ movies: rows(5) });

    const result = await searchAll(mock.client, "   ");

    assert.deepEqual(result, {
      movies: [],
      series: [],
      books: [],
      hasMore: false,
    });
    assert.deepEqual(mock.calls, []);
  });

  it("com tipo restrito só consulta a tabela escolhida", async () => {
    const mock = createMock({ series: rows(3, "s") });

    const result = await searchAll(mock.client, "drama", { tipo: "series" });

    assert.deepEqual(tablesQueried(mock.calls), ["series"]);
    assert.equal(result.series.length, 3);
    assert.deepEqual(result.movies, []);
    assert.deepEqual(result.books, []);
  });

  it("escapa o texto nos filtros .or() de todas as secções", async () => {
    const mock = createMock({ movies: [], series: [], books: [] });

    await searchAll(mock.client, "100%");

    for (const table of ["movies", "series", "books"]) {
      const or = opsFor(mock.calls, table).find((o) => o.op === "or");
      assert.ok(or, `esperava .or() em "${table}"`);
      assert.equal(
        or.args[0],
        "title.ilike.%100\\%%,synopsis.ilike.%100\\%%",
      );
    }
  });

  it("género sem ligações mantém a secção vazia sem consultar a tabela principal", async () => {
    const mock = createMock({
      movie_genres: [],
      series_genres: [{ series_id: "s1" }],
      book_genres: [{ book_id: "b1" }],
      series: rows(2, "s"),
      books: rows(2, "b"),
    });

    const result = await searchAll(mock.client, "algo", {
      genreSlug: "acao",
    });

    assert.deepEqual(result.movies, []);
    assert.equal(result.series.length, 2);
    assert.equal(result.books.length, 2);
    assert.ok(!tablesQueried(mock.calls).includes("movies"));
  });

  it("hasMore é true quando qualquer secção tem linhas extra", async () => {
    const mock = createMock({
      movies: rows(25),
      series: [],
      books: [],
    });

    const result = await searchAll(mock.client, "algo");

    assert.equal(result.movies.length, 24);
    assert.equal(result.hasMore, true);
    assert.deepEqual(
      opsFor(mock.calls, "movies").find((o) => o.op === "limit")?.args,
      [25],
    );
  });

  it("hasMore é false quando nenhuma secção tem linhas extra", async () => {
    const mock = createMock({
      movies: rows(10),
      series: rows(5, "s"),
      books: [],
    });

    const result = await searchAll(mock.client, "algo");

    assert.equal(result.hasMore, false);
  });

  it("página 2 aumenta o limit para 49 por secção", async () => {
    const mock = createMock({ movies: rows(30) });

    const result = await searchAll(mock.client, "algo", { page: 2 });

    assert.equal(result.movies.length, 30);
    assert.equal(result.hasMore, false);
    assert.deepEqual(
      opsFor(mock.calls, "movies").find((o) => o.op === "limit")?.args,
      [49],
    );
  });
});
