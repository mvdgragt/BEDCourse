import { afterEach, describe, test, expect, vi } from "vitest";
import {
  borrowLimit,
  canBorrow,
  checkOutBook,
  findBook,
  registerLoan,
} from "./library";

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

describe("registerLoan", () => {
  test("returns the loan", () => {
    expect(registerLoan(1234, "dune", 7)).toEqual({
      loanId: 1234,
      title: "dune",
      memberId: 7,
    });
  });

  test("throws when the member id is 0", () => {
    expect(() => registerLoan(1234, "dune", 0)).toThrow();
  });

  test("throws when the title is not in the catalogue", () => {
    expect(() => registerLoan(1234, "harry potter", 7)).toThrow();
  });
});

describe("canBorrow", () => {
  const basicMember = { id: 7, name: "Tom", membership: "basic", booksOnLoan: 0 };
  const premiumMember = { id: 8, name: "Sara", membership: "premium", booksOnLoan: 0 };

  test("a basic member with 1 book can borrow", () => {
    expect(canBorrow({ ...basicMember, booksOnLoan: 1 })).toBe(true);
  });

  test("a basic member with 2 books can't borrow", () => {
    expect(canBorrow({ ...basicMember, booksOnLoan: 2 })).toBe(false);
  });

  test("a premium member with 4 books can borrow", () => {
    expect(canBorrow({ ...premiumMember, booksOnLoan: 4 })).toBe(true);
  });

  test("a premium member with 5 books can't borrow", () => {
    expect(canBorrow({ ...premiumMember, booksOnLoan: 5 })).toBe(false);
  });

  test("throws when the name is empty", () => {
    expect(() => canBorrow({ ...basicMember, name: "" })).toThrow();
  });
});

describe("borrowLimit", () => {
  test("is 2 for basic members", () => {
    expect(borrowLimit("basic")).toBe(2);
  });

  test("is 5 for premium members", () => {
    expect(borrowLimit("premium")).toBe(5);
  });
});
