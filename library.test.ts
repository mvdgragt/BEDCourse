import { describe, test, expect } from "vitest";
import { findBook } from "./library";

describe("findBook", () => {
  test("returns the book", () => {
    expect(findBook("dune")).toEqual({ title: "dune", copiesAvailable: 3 });
  });

  test("returns a book that has 0 copies", () => {
    expect(findBook("foundation")).toEqual({
      title: "foundation",
      copiesAvailable: 0,
    });
  });

  test("throws for a title that is not in the catalogue", () => {
    expect(() => findBook("harry potter")).toThrow();
  });

  test("throws for a title that is not a string", () => {
    expect(() => findBook(42)).toThrow();
  });
});
