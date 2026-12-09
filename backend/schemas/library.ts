import { z } from "zod";

// All Zod schemas for the library API.
// The TypeScript types are made from the schemas with z.infer,
// so the types and the validation can never disagree.

export const genres = [
  "Fantasy",
  "Science Fiction",
  "Mystery",
  "Thriller",
  "Romance",
  "Horror",
  "Biography",
  "History",
  "Poetry",
  "Children",
] as const;

export const genreSchema = z.enum(genres);

// What a client sends in the body of POST and PUT
export const bookInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  author: z.string().trim().min(1, "Author is required"),
  year: z.number().int().min(0).max(new Date().getFullYear()),
  genre: genreSchema,
  available: z.boolean().default(true),
});

// A stored book: the input plus fields the server adds
export const bookSchema = bookInputSchema.extend({
  id: z.number().int().positive(),
  addedBy: z.string().optional(),
});

// /api/books/:id  ("abc" or "-1" is rejected)
export const bookParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

// /api/books?genre=Fantasy  (genre is optional)
export const booksQuerySchema = z.object({
  genre: genreSchema.optional(),
});

export type Genre = z.infer<typeof genreSchema>;
export type BookInput = z.infer<typeof bookInputSchema>;
export type Book = z.infer<typeof bookSchema>;
