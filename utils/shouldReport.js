import { ZodError } from "zod";

// A ZodError means that the user sent bad input. That is not a bug, so Sentry does not need it.
export const shouldReport = (error) => !(error instanceof ZodError);
