import { describe, test, expect } from "vitest";
import { borrowBook, borrowBooks, borrowWithLimit } from "./library";

const basicMember = { id: 7, name: "Tom", membership: "basic", booksOnLoan: 0 };
const premiumMember = { id: 8, name: "Sara", membership: "premium", booksOnLoan: 0 };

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

describe("borrowWithLimit", () => {
  test("a basic member with 0 books can borrow", () => {
    const loan = borrowWithLimit("dune", basicMember);

    expect(loan.title).toBe("dune");
    expect(loan.memberId).toBe(basicMember.id);
  });

  test("a basic member with 2 books has reached the limit", () => {
    expect(() =>
      borrowWithLimit("dune", { ...basicMember, booksOnLoan: 2 }),
    ).toThrow("Borrowing limit reached");
  });

  test("a premium member under the limit can't borrow a book with 0 copies", () => {
    expect(() =>
      borrowWithLimit("foundation", { ...premiumMember, booksOnLoan: 2 }),
    ).toThrow("No copies available");
  });
});

describe("borrowBooks", () => {
  test("a premium member can borrow two books at once", () => {
    const loans = borrowBooks(["dune", "neuromancer"], premiumMember);

    expect(loans).toHaveLength(2);
  });

  test("returns the loans in the same order as the titles", () => {
    const loans = borrowBooks(["dune", "neuromancer"], premiumMember);

    expect(loans[0]?.title).toBe("dune");
    expect(loans[1]?.title).toBe("neuromancer");
  });

  test("every loan has the id of the member", () => {
    const loans = borrowBooks(["dune", "neuromancer"], premiumMember);

    expect(loans.map((loan) => loan.memberId)).toEqual([8, 8]);
  });

  test("a basic member can borrow exactly up to the limit", () => {
    expect(borrowBooks(["dune", "neuromancer"], basicMember)).toHaveLength(2);
  });

  test("throws for an empty array", () => {
    expect(() => borrowBooks([], premiumMember)).toThrow();
  });

  test("throws for four titles", () => {
    const titles = ["dune", "dune", "dune", "neuromancer"];

    expect(() => borrowBooks(titles, premiumMember)).toThrow();
  });

  test("a basic member with 1 book can't borrow two more", () => {
    expect(() =>
      borrowBooks(["dune", "neuromancer"], { ...basicMember, booksOnLoan: 1 }),
    ).toThrow("Borrowing limit reached");
  });
});
