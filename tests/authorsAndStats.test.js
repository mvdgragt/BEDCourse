import request from "supertest";
import { expect, it, vi } from "vitest";
import app from "../app.js";
import { Author, Book } from "../models/index.js";
import { reportError } from "../utils/reportError.js";

vi.mock("../utils/reportError.js", () => ({ reportError: vi.fn() }));

it("GET /authors returns all authors", async () => {
  vi.spyOn(Author, "findAll").mockResolvedValue([Author.build({ id: 1, name: "Tolkien" })]);
  const res = await request(app).get("/authors");
  expect(res.body).toEqual([{ id: 1, name: "Tolkien" }]);
});

it("GET /stats counts the books per genre", async () => {
  const books = ["fantasy", "horror", "fantasy"].map((genre) => Book.build({ genre }));
  vi.spyOn(Book, "findAll").mockResolvedValue(books);
  const res = await request(app).get("/stats");
  expect(res.body).toEqual({
    total: 3,
    mostPopularGenre: "fantasy",
    genres: { fantasy: 2, horror: 1 },
  });
});

it.each([
  ["/authors", Author, "authors"],
  ["/stats", Book, "stats"],
])("GET %s answers 500 and reports a database error", async (url, model, feature) => {
  const error = new Error("connection refused");
  vi.spyOn(model, "findAll").mockRejectedValue(error);
  expect((await request(app).get(url)).status).toBe(500);
  expect(reportError).toHaveBeenCalledWith(error, feature);
});
