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
