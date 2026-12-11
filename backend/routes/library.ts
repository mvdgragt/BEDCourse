import {
  type NextFunction,
  type Request,
  type Response,
  Router,
} from "express";
import { z } from "zod";
import { pool } from "../db.ts";
import { requireLogin } from "../middleware/requireLogin.ts";
import {
  type Book,
  bookInputSchema,
  bookParamsSchema,
  booksQuerySchema,
  genres,
} from "../schemas/library.ts";

const router = Router();

// The columns we send back. added_by in SQL becomes addedBy in JSON.
const COLUMNS = `id, title, author, year, genre, available, added_by AS "addedBy"`;

// Express 4 does not catch errors in async handlers.
// This passes them to the error handler in index.ts instead of crashing the server.
const asyncHandler =
  (handler: (req: Request, res: Response) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction): void => {
    handler(req, res).catch(next);
  };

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
router.get(
  "/books",
  asyncHandler(async (req, res) => {
    const query = booksQuerySchema.safeParse(req.query);
    if (!query.success) {
      return sendValidationError(res, "Invalid query", query.error);
    }

    const { genre } = query.data;
    const result = genre
      ? await pool.query<Book>(
          `SELECT ${COLUMNS} FROM books WHERE genre = $1 ORDER BY id`,
          [genre],
        )
      : await pool.query<Book>(`SELECT ${COLUMNS} FROM books ORDER BY id`);
    res.json({ books: result.rows });
  }),
);

// GET /api/books/:id -> { book: {...} } or 404
router.get(
  "/books/:id",
  asyncHandler(async (req, res) => {
    const params = bookParamsSchema.safeParse(req.params);
    if (!params.success) {
      return sendValidationError(res, "Invalid book id", params.error);
    }

    const result = await pool.query<Book>(
      `SELECT ${COLUMNS} FROM books WHERE id = $1`,
      [params.data.id],
    );
    const book = result.rows[0];
    if (!book) {
      return sendNotFound(res);
    }
    res.json({ book });
  }),
);

// ---------- Protected routes (login needed) ----------

// POST /api/books -> 201 { book: {...} }
router.post(
  "/books",
  requireLogin,
  asyncHandler(async (req, res) => {
    const body = bookInputSchema.safeParse(req.body);
    if (!body.success) {
      return sendValidationError(res, "Invalid book", body.error);
    }

    const { title, author, year, genre, available } = body.data;
    const addedBy = req.oidc.user?.email ?? req.oidc.user?.name ?? null;
    const result = await pool.query<Book>(
      `INSERT INTO books (title, author, year, genre, available, added_by)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING ${COLUMNS}`,
      [title, author, year, genre, available, addedBy],
    );
    res.status(201).json({ book: result.rows[0] });
  }),
);

// PUT /api/books/:id -> { book: {...} } (replaces the whole book)
router.put(
  "/books/:id",
  requireLogin,
  asyncHandler(async (req, res) => {
    const params = bookParamsSchema.safeParse(req.params);
    if (!params.success) {
      return sendValidationError(res, "Invalid book id", params.error);
    }

    const body = bookInputSchema.safeParse(req.body);
    if (!body.success) {
      return sendValidationError(res, "Invalid book", body.error);
    }

    const { title, author, year, genre, available } = body.data;
    const result = await pool.query<Book>(
      `UPDATE books
       SET title = $1, author = $2, year = $3, genre = $4, available = $5
       WHERE id = $6
       RETURNING ${COLUMNS}`,
      [title, author, year, genre, available, params.data.id],
    );
    const book = result.rows[0];
    if (!book) {
      return sendNotFound(res);
    }
    res.json({ book });
  }),
);

// DELETE /api/books/:id -> 204 (no body)
router.delete(
  "/books/:id",
  requireLogin,
  asyncHandler(async (req, res) => {
    const params = bookParamsSchema.safeParse(req.params);
    if (!params.success) {
      return sendValidationError(res, "Invalid book id", params.error);
    }

    const result = await pool.query("DELETE FROM books WHERE id = $1", [
      params.data.id,
    ]);
    if (result.rowCount === 0) {
      return sendNotFound(res);
    }
    res.status(204).end();
  }),
);

export default router;
