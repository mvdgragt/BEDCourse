import { z } from "zod";
import { authorResponseSchema } from "../schemas";
import type { Author } from "../types";
import { api } from "./client";

export const getAuthors = async (): Promise<Author[]> => {
  const response = await api.get("/authors");
  return z.array(authorResponseSchema).parse(response.data);
};
