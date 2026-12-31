import * as Sentry from "@sentry/node";
import { expect, it, vi } from "vitest";
import { reportError } from "../utils/reportError.js";

vi.mock("@sentry/node", () => ({ captureException: vi.fn() }));

it("shows the error in the terminal and sends it to Sentry with a tag", () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const error = new Error("database is down");
  reportError(error, "loans");
  expect(log).toHaveBeenCalledWith(error);
  expect(Sentry.captureException).toHaveBeenCalledWith(error, { tags: { feature: "loans" } });
});
