import { ForeignKeyConstraintError, Op, UniqueConstraintError } from "sequelize";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import app from "../app.js";
import { Book } from "../models/index.js";
import { reportError } from "../utils/reportError.js";

// The database calls are replaced, so these tests never touch real data.
vi.mock("../utils/reportError.js", () => ({ reportError: vi.fn() }));

const validBook = { title: "Dune", genre: "science fiction", published_year: 1965, author_id: 5 };
const dune = () => Book.build({ id: 5, title: "Dune", genre: "science fiction", published_year: 1965 });

beforeEach(() => {
  vi.mocked(reportError).mockClear();
});

describe("GET /books", () => {
  const mockList = () =>
    vi.spyOn(Book, "findAndCountAll").mockResolvedValue({ rows: [dune()], count: 12 });

  it("returns the books with the total", async () => {
    mockList();
    const res = await request(app).get("/books");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ page: 1, limit: 100, total: 12 });
    expect(res.body.data[0].title).toBe("Dune");
  });

  it("uses the genre, the sort order and the page in the query", async () => {
    const find = mockList();
    await request(app).get("/books?genre=fantasy&sort=title&page=3&limit=5");
    expect(find.mock.calls[0][0]).toMatchObject({
      where: { genre: "fantasy" },
      order: [["title", "ASC"], ["id", "ASC"]],
      limit: 5,
      offset: 10,
    });
  });

  it("escapes the wildcards % _ and \\ in a search", async () => {
    const find = mockList();
    await request(app).get("/books").query({ search: "50%_a\\b" });
    expect(find.mock.calls[0][0].where.title[Op.iLike]).toBe("%50\\%\\_a\\\\b%");
  });

  it.each(["page=0", "page=1.5", "page=abc", "limit=0", "limit=101", "sort=password"])(
    "answers 400 for %s",
    async (query) => {
      const find = mockList();
      const res = await request(app).get(`/books?${query}`);
      expect(res.status).toBe(400);
      expect(find).not.toHaveBeenCalled();
    },
  );

  it("answers 500 and reports the error when the database is down", async () => {
    const error = new Error("connection refused");
    vi.spyOn(Book, "findAndCountAll").mockRejectedValue(error);
    const res = await request(app).get("/books");
    expect(res.status).toBe(500);
    expect(res.body.error).toBe("Something went wrong on the server");
    expect(reportError).toHaveBeenCalledWith(error, "books");
  });
});

describe("GET /books/:id", () => {
  it("returns one book", async () => {
    vi.spyOn(Book, "findByPk").mockResolvedValue(dune());
    const res = await request(app).get("/books/5");
    expect(res.status).toBe(200);
    expect(res.body.title).toBe("DUNE");
  });

  it("answers 404 for a missing book and does not report it", async () => {
    vi.spyOn(Book, "findByPk").mockResolvedValue(null);
    const res = await request(app).get("/books/999");
    expect(res.status).toBe(404);
    expect(reportError).not.toHaveBeenCalled();
  });

  it("answers 400 for an id that is not a number", async () => {
    const res = await request(app).get("/books/abc");
    expect(res.status).toBe(400);
  });
});

describe("POST /books", () => {
  it("saves a valid book", async () => {
    const create = vi.spyOn(Book, "create").mockResolvedValue(dune());
    const res = await request(app).post("/books").send({ ...validBook, title: "  Dune  " });
    expect(res.status).toBe(201);
    expect(create).toHaveBeenCalledWith(validBook);
  });

  it("answers 400 for bad input and saves nothing", async () => {
    const create = vi.spyOn(Book, "create");
    const res = await request(app).post("/books").send({ title: "", published_year: -50 });
    expect(res.status).toBe(400);
    expect(res.body.error).toContain("title");
    expect(res.body.error).toContain("published_year");
    expect(res.body.errors.fieldErrors.title).toEqual(["Title is required"]);
    expect(create).not.toHaveBeenCalled();
    expect(reportError).not.toHaveBeenCalled();
  });

  it("answers 404 when the author does not exist", async () => {
    const parent = { detail: 'Key (author_id)=(99) is not present in table "authors".' };
    vi.spyOn(Book, "create").mockRejectedValue(new ForeignKeyConstraintError({ parent }));
    const res = await request(app).post("/books").send({ ...validBook, author_id: 99 });
    expect(res.status).toBe(404);
  });

  it("answers 400 when the body is not valid JSON", async () => {
    const res = await request(app).post("/books").type("json").send("{bad");
    expect(res.status).toBe(400);
  });
});

describe("PUT /books/:id", () => {
  it("replaces all fields", async () => {
    const book = dune();
    const update = vi.spyOn(book, "update").mockResolvedValue(book);
    vi.spyOn(Book, "findByPk").mockResolvedValue(book);
    const res = await request(app).put("/books/5").send(validBook);
    expect(res.status).toBe(200);
    expect(update).toHaveBeenCalledWith(validBook);
  });

  it.each(Object.keys(validBook))("answers 400 when %s is missing", async (field) => {
    const findByPk = vi.spyOn(Book, "findByPk");
    const res = await request(app).put("/books/5").send({ ...validBook, [field]: undefined });
    expect(res.status).toBe(400);
    expect(res.body.errors.fieldErrors).toHaveProperty(field);
    expect(findByPk).not.toHaveBeenCalled();
  });

  it("answers 404 for a missing book", async () => {
    vi.spyOn(Book, "findByPk").mockResolvedValue(null);
    expect((await request(app).put("/books/999").send(validBook)).status).toBe(404);
  });

  it("answers 400 for an id that is not a number", async () => {
    expect((await request(app).put("/books/abc").send(validBook)).status).toBe(400);
  });

  it("answers 500 and reports the error when the database is down", async () => {
    const error = new Error("connection refused");
    vi.spyOn(Book, "findByPk").mockRejectedValue(error);
    expect((await request(app).put("/books/5").send(validBook)).status).toBe(500);
    expect(reportError).toHaveBeenCalledWith(error, "books");
  });
});

describe("PATCH /books/:id", () => {
  it("only changes the allowed fields", async () => {
    const book = dune();
    const update = vi.spyOn(book, "update").mockResolvedValue(book);
    vi.spyOn(Book, "findByPk").mockResolvedValue(book);
    const res = await request(app).patch("/books/5").send({ genre: "classic", id: 99 });
    expect(res.status).toBe(200);
    expect(update).toHaveBeenCalledWith({ genre: "classic" });
  });

  it("answers 404 for a missing book", async () => {
    vi.spyOn(Book, "findByPk").mockResolvedValue(null);
    expect((await request(app).patch("/books/999").send({})).status).toBe(404);
  });

  it("answers 409 when a unique rule says no", async () => {
    const parent = { constraint: "books_title_key", detail: "Key (title) already exists." };
    vi.spyOn(Book, "findByPk").mockRejectedValue(new UniqueConstraintError({ parent }));
    const res = await request(app).patch("/books/5").send({});
    expect(res.status).toBe(409);
    expect(res.body.error).toBe("Key (title) already exists.");
  });
});

describe("DELETE /books/:id", () => {
  it("deletes a book", async () => {
    const book = dune();
    const destroy = vi.spyOn(book, "destroy").mockResolvedValue();
    vi.spyOn(Book, "findByPk").mockResolvedValue(book);
    expect((await request(app).delete("/books/5")).status).toBe(200);
    expect(destroy).toHaveBeenCalledOnce();
  });

  it("answers 409 when the book still has loans", async () => {
    const parent = { detail: 'Key (id)=(1) is still referenced from table "loans".' };
    vi.spyOn(Book, "findByPk").mockRejectedValue(new ForeignKeyConstraintError({ parent }));
    expect((await request(app).delete("/books/1")).status).toBe(409);
  });
});

it("allows requests from the frontend", async () => {
  const res = await request(app).get("/nothing").set("Origin", "http://localhost:5173");
  expect(res.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
});

it("does not tell which framework it uses", async () => {
  const res = await request(app).get("/nothing");
  expect(res.headers).not.toHaveProperty("x-powered-by");
});

describe("errors outside the routes", () => {
  it("answers 404 for an unknown route", async () => {
    expect((await request(app).get("/nothing")).status).toBe(404);
  });

  it("answers 500 without details when a route throws", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await request(app).get("/debug-sentry");
    expect(res.status).toBe(500);
    expect(res.body.error).toBe("Something went wrong on the server");
    expect(log).toHaveBeenCalled();
  });
});
