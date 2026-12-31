import { z } from "zod";

// The same rules as BookInputSchema in schemas/book.js of the API.
// Inputs always give strings, so the numbers use z.coerce.
export const bookFormSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(100),
  genre: z.string().trim().min(1, "Genre is required").max(50),
  // An empty input becomes 0, so the minimum also catches a year that is not filled in.
  published_year: z.coerce
    .number()
    .int()
    .min(1450, "Year must be 1450 or later")
    .max(new Date().getFullYear(), "Year cannot be in the future"),
  author_id: z.coerce.number().int().positive("Choose an author"),
});

export type BookInput = z.infer<typeof bookFormSchema>;
export type BookFieldErrors = Partial<Record<keyof BookInput, string[]>>;

// What a form gets back after saving, so it can show the messages next to its fields.
export type SaveResult = { ok: boolean; fieldErrors?: BookFieldErrors };

// What the API sends back. The columns in the database may be empty, so some fields can be null.
export const bookResponseSchema = z.object({
  id: z.number(),
  title: z.string(),
  genre: z.string().nullable(),
  published_year: z.number().nullable(),
  author_id: z.number().nullable(),
  // POST and PUT send the book without its author.
  Author: z.object({ name: z.string() }).nullish(),
});

export const booksResponseSchema = z.object({
  page: z.number(),
  limit: z.number(),
  total: z.number(),
  data: z.array(bookResponseSchema),
});

export const authorResponseSchema = z.object({ id: z.number(), name: z.string() });

export const statsResponseSchema = z.object({ genres: z.record(z.string(), z.number()) });
