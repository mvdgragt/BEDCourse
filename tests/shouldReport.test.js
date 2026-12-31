import { describe, expect, it } from "vitest";
import { BookInputSchema } from "../schemas/book.js";
import { shouldReport } from "../utils/shouldReport.js";

describe("shouldReport", () => {
  it("is false for bad input from the user", () => {
    const { error } = BookInputSchema.safeParse({ title: "" });
    expect(shouldReport(error)).toBe(false);
  });

  it("is true for a real problem", () => {
    expect(shouldReport(new Error("database is down"))).toBe(true);
  });

  it("is true for an error that only looks like a ZodError", () => {
    const error = new Error("fake");
    error.name = "ZodError";
    expect(shouldReport(error)).toBe(true);
  });
});
