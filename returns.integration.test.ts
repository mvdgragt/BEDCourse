import { describe, test, expect } from "vitest";
import { returnBook } from "./returns";

describe("Returns Integration Test", () => {
  test("returnBook finds the loan and marks it as returned", () => {
    const result = returnBook(1001);

    expect(result.returned).toBe(true);
    expect(result.title).toBe("dune");
  });

  test("returnBook keeps the loan id and the member id", () => {
    expect(returnBook(1002)).toEqual({
      loanId: 1002,
      title: "neuromancer",
      memberId: 3,
      returned: true,
    });
  });
});
