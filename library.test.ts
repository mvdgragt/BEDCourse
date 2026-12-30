import { afterEach, describe, test, expect, vi } from "vitest";
import { checkOutBook, findBook } from "./library";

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

describe("checkOutBook", () => {
  const dune = { title: "dune", copiesAvailable: 3 };

  // Give Math.random back its normal behaviour after every test.
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("returns a number", () => {
    expect(typeof checkOutBook(dune)).toBe("number");
  });

  test("returns a whole number", () => {
    expect(Number.isInteger(checkOutBook(dune))).toBe(true);
  });

  test("returns a number between 1000 and 9999", () => {
    const loanId = checkOutBook(dune);

    expect(loanId).toBeGreaterThanOrEqual(1000);
    expect(loanId).toBeLessThanOrEqual(9999);
  });

  // Math.random() gives a number from 0 up to (but not including) 1.
  // By choosing the number ourselves, we test the exact boundaries.
  test("returns 1000 for the lowest random number", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);

    expect(checkOutBook(dune)).toBe(1000);
  });

  test("returns 9999 for the highest random number", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.999999);

    expect(checkOutBook(dune)).toBe(9999);
  });

  test("throws when there are no copies", () => {
    expect(() =>
      checkOutBook({ title: "foundation", copiesAvailable: 0 }),
    ).toThrow("No copies available");
  });

  test("throws when copiesAvailable is missing", () => {
    expect(() => checkOutBook({ title: "dune" })).toThrow();
  });
});
