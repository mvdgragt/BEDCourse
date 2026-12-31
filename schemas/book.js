import { z } from "zod";

const currentYear = new Date().getFullYear();
const maxInteger = 2147483647; // the biggest INT in Postgres

export const IdSchema = z
  .number("id must be a whole number")
  .int("id must be a whole number")
  .positive("id must be 1 or higher")
  .max(maxInteger, "id is too big");

export const BookInputSchema = z.object({
  title: z.string().trim().min(1).max(100),
  genre: z.string().max(50).nullish(),
  published_year: z.number().int().min(1450).max(currentYear).nullish(),
  author_id: z.number().int().positive().max(maxInteger).nullish(),
});
