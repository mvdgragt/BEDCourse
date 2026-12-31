import type { z } from "zod";
import type { authorResponseSchema, bookResponseSchema, booksResponseSchema } from "./schemas";

export type Book = z.infer<typeof bookResponseSchema>;
export type BooksResponse = z.infer<typeof booksResponseSchema>;
export type Author = z.infer<typeof authorResponseSchema>;

export type Filters = { search: string; genre: string; sort: string };
