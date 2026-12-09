import { type Response, Router } from "express";
import { z } from "zod";
import { books, getNextId } from "../data/library.ts";
import { requireLogin } from "../middleware/requireLogin.ts";
import {
  type Book,
  bookInputSchema,
  bookParamsSchema,
  booksQuerySchema,
  genres,
} from "../schemas/library.ts";

const router = Router();

const sendValidationError = (
  res: Response,
  message: string,
  error: z.ZodError,
): void => {
  res.status(400).json({
    error: message,
    details: z.flattenError(error).fieldErrors,
  });
};

const sendNotFound = (res: Response): void => {
  res.status(404).json({ error: "Book not found" });
};

// ---------- Public routes (no login needed) ----------

// GET /api/genres -> { genres: [...] }
router.get("/genres", (_req, res) => {
  res.json({ genres });
});

// GET /api/books -> { books: [...] }
// Optional filter: /api/books?genre=Fantasy
router.get("/books", (req, res) => {
  const query = booksQuerySchema.safeParse(req.query);
  if (!query.success) {
    return sendValidationError(res, "Invalid query", query.error);
  }

  const { genre } = query.data;
  const result = genre ? books.filter((book) => book.genre === genre) : books;
  res.json({ books: result });
});

// GET /api/books/:id -> { book: {...} } or 404
router.get("/books/:id", (req, res) => {
  const params = bookParamsSchema.safeParse(req.params);
  if (!params.success) {
    return sendValidationError(res, "Invalid book id", params.error);
  }

  const book = books.find((b) => b.id === params.data.id);
  if (!book) {
    return sendNotFound(res);
  }
  res.json({ book });
});

// ---------- Protected routes (login needed) ----------

// POST /api/books -> 201 { book: {...} }
router.post("/books", requireLogin, (req, res) => {
  const body = bookInputSchema.safeParse(req.body);
  if (!body.success) {
    return sendValidationError(res, "Invalid book", body.error);
  }

  const book: Book = {
    id: getNextId(),
    ...body.data,
    addedBy: req.oidc.user?.email ?? req.oidc.user?.name,
  };
  books.push(book);
  res.status(201).json({ book });
});

// PUT /api/books/:id -> { book: {...} } (replaces the whole book)
router.put("/books/:id", requireLogin, (req, res) => {
  const params = bookParamsSchema.safeParse(req.params);
  if (!params.success) {
    return sendValidationError(res, "Invalid book id", params.error);
  }

  const book = books.find((b) => b.id === params.data.id);
  if (!book) {
    return sendNotFound(res);
  }

  const body = bookInputSchema.safeParse(req.body);
  if (!body.success) {
    return sendValidationError(res, "Invalid book", body.error);
  }

  Object.assign(book, body.data);
  res.json({ book });
});

// DELETE /api/books/:id -> 204 (no body)
router.delete("/books/:id", requireLogin, (req, res) => {
  const params = bookParamsSchema.safeParse(req.params);
  if (!params.success) {
    return sendValidationError(res, "Invalid book id", params.error);
  }

  const index = books.findIndex((b) => b.id === params.data.id);
  if (index === -1) {
    return sendNotFound(res);
  }

  books.splice(index, 1);
  res.status(204).end();
});

export default router;
