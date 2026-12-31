import { statsResponseSchema } from "../schemas";
import { api } from "./client";

export const getGenres = async (): Promise<string[]> => {
  const response = await api.get("/stats");
  return Object.keys(statsResponseSchema.parse(response.data).genres).sort((a, b) => a.localeCompare(b));
};
