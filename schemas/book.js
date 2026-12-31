import { z } from "zod";

const currentYear = new Date().getFullYear();
const maxInteger = 2147483647; // the biggest INT in Postgres

export const IdSchema = z
  .number("id must be a whole number")
  .int("id must be a whole number")
  .positive("id must be 1 or higher")
  .max(maxInteger, "id is too big");

// The full book: POST needs every field.
export const BookInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(100),
  genre: z.string().trim().min(1, "Genre is required").max(50),
  published_year: z.number().int().min(1450).max(currentYear),
  author_id: z.number().int().positive().max(maxInteger),
});

// PATCH: the same rules, but every field is optional.
export const BookPatchSchema = BookInputSchema.partial();

// The part after the ? in GET /books. These are always strings, so the numbers use z.coerce.
export const BookQuerySchema = z.object({
  search: z.string().trim().optional(),
  genre: z.string().trim().optional(),
  sort: z.enum(["id", "title", "published_year"]).default("id"),
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(100),
});
