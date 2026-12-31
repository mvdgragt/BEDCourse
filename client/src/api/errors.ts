import axios from "axios";
import { z } from "zod";
import type { BookFieldErrors } from "../schemas";

const fieldErrorsSchema = z.object({
  errors: z.object({
    fieldErrors: z.object({
      title: z.array(z.string()).optional(),
      genre: z.array(z.string()).optional(),
      published_year: z.array(z.string()).optional(),
      author_id: z.array(z.string()).optional(),
    }),
  }),
});

export const getStatus = (error: unknown) =>
  axios.isAxiosError(error) ? error.response?.status : undefined;

// The Zod messages from the API, or undefined when this is another kind of error.
export const getFieldErrors = (error: unknown): BookFieldErrors | undefined => {
  if (!axios.isAxiosError(error) || error.response?.status !== 400) return undefined;
  const result = fieldErrorsSchema.safeParse(error.response.data);
  return result.success ? result.data.errors.fieldErrors : undefined;
};

// A friendly text for the user. The technical details stay in the console.
export const getErrorMessage = (error: unknown): string => {
  console.error(error);
  if (error instanceof z.ZodError) return "The library sent an answer that this page can't read.";
  if (!axios.isAxiosError(error)) return "Something went wrong on this page.";
  if (!error.response) return "Can't reach the library. Is the API running?";

  switch (error.response.status) {
    case 400:
      return "The library didn't accept this. Check what you filled in.";
    case 404:
      return "This book or author doesn't exist anymore. The list is up to date again.";
    case 409:
      return "This book can't be deleted, because it has been borrowed.";
    default:
      return "Something went wrong in the library. Try again later.";
  }
};
