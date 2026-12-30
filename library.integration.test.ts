import { describe, test, expect } from "vitest";
import { borrowBook } from "./library";

describe("borrowBook", () => {
  test("returns a loan for the right book and member", () => {
    const loan = borrowBook("dune", 7);

    expect(loan.title).toBe("dune");
    expect(loan.memberId).toBe(7);
  });

  test("gives the loan an id between 1000 and 9999", () => {
    const { loanId } = borrowBook("dune", 7);

    expect(loanId).toBeGreaterThanOrEqual(1000);
    expect(loanId).toBeLessThanOrEqual(9999);
  });

  test("throws when there are no copies", () => {
    expect(() => borrowBook("foundation", 7)).toThrow("No copies available");
  });

  test("throws when the member id is negative", () => {
    expect(() => borrowBook("dune", -1)).toThrow();
  });
});
