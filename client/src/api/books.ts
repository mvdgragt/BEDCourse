import { bookResponseSchema, booksResponseSchema } from "../schemas";
import type { BookInput } from "../schemas";
import type { Book, BooksResponse, Filters } from "../types";
import { api } from "./client";

const LIMIT = 5;

export const getBooks = async (filters: Filters, page: number): Promise<BooksResponse> => {
  const response = await api.get("/books", { params: { ...filters, page, limit: LIMIT } });
  return booksResponseSchema.parse(response.data);
};

export const getBook = async (id: number): Promise<Book> => {
  const response = await api.get(`/books/${id}`);
  return bookResponseSchema.parse(response.data);
};

export const createBook = async (input: BookInput): Promise<Book> => {
  const response = await api.post("/books", input);
  return bookResponseSchema.parse(response.data);
};

export const updateBook = async (id: number, input: BookInput): Promise<Book> => {
  const response = await api.put(`/books/${id}`, input);
  return bookResponseSchema.parse(response.data);
};

export const deleteBook = async (id: number): Promise<void> => {
  await api.delete(`/books/${id}`);
};
