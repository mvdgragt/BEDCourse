import { describe, expect, it } from "vitest";
import { countByGenre, mostPopularGenre } from "../utils/genreStats.js";

const books = [{ genre: "fantasy" }, { genre: "horror" }, { genre: "fantasy" }, { genre: null }];

describe("countByGenre", () => {
  it("counts the books in each genre, also books without a genre", () => {
    expect(countByGenre(books)).toEqual({ fantasy: 2, horror: 1, unknown: 1 });
  });
});

describe("mostPopularGenre", () => {
  it("returns the genre with the most books", () => {
    expect(mostPopularGenre(books)).toBe("fantasy");
  });

  it("returns null when there are no books", () => {
    expect(mostPopularGenre([])).toBeNull();
  });
});
