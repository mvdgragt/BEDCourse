import * as Sentry from "@sentry/node";
import cors from "cors";
import express from "express";
import { Op } from "sequelize";
import { z } from "zod";
import { Author, Book, Loan, Member } from "./models/index.js";
import { BookInputSchema, BookPatchSchema, IdSchema } from "./schemas/book.js";
import { countByGenre, mostPopularGenre } from "./utils/genreStats.js";
import { reportError } from "./utils/reportError.js";
import { shouldReport } from "./utils/shouldReport.js";

const app = express();

// Do not tell strangers which framework we use.
app.disable("x-powered-by");

app.use(express.json());

// Only our own frontend may read the answers of this API in a browser.
app.use(cors({ origin: "http://localhost:5173" }));

// Every catch block uses this, so the same mistake always gives the same status code.
const handleError = (res, err, feature) => {
  // The user sent bad input. Not a bug, so it does not go to Sentry.
  if (!shouldReport(err)) {
    const messages = err.issues.map(({ path, message }) =>
      path.length > 0 ? `${path.join(".")}: ${message}` : message,
    );
    // "error" is one text, "errors" has the messages per field (for a form).
    return res.status(400).json({ error: messages.join(", "), errors: z.flattenError(err) });
  }
  // A unique rule in Postgres said no.
  if (err.name === "SequelizeUniqueConstraintError") {
    const message =
      err.parent.constraint === "one_active_loan_per_book"
        ? "Book is already borrowed"
        : err.parent.detail;
    return res.status(409).json({ error: message });
  }
  // A validate or allowNull rule in the model failed.
  if (err.name === "SequelizeValidationError") {
    return res.status(400).json({ error: err.errors.map((e) => e.message).join(", ") });
  }
  // A foreign key in Postgres said no. The detail explains which one.
  if (err.name === "SequelizeForeignKeyConstraintError") {
    const inUse = err.parent.detail.includes("still referenced");
    return res.status(inUse ? 409 : 404).json({ error: err.parent.detail });
  }
  // Postgres codes that start with 22 mean "bad value", e.g. text in a number column.
  if (err.parent?.code?.startsWith("22")) {
    return res.status(400).json({ error: err.parent.message });
  }
  // Everything else is a real problem, so it goes to Sentry.
  reportError(err, feature);
  res.status(500).json({ error: "Something went wrong on the server" });
};

// Runs before every route with :id in it, so /books/abc always gives a 400.
app.param("id", (req, res, next, id) => {
  const result = IdSchema.safeParse(Number(id));
  if (!result.success) return handleError(res, result.error);
  next();
});

// ---------- Books ----------

// Without parameters: all books.
// Bonus: /books?search=ring and /books?page=2 (10 books per page)
app.get("/books", async (req, res) => {
  Sentry.addBreadcrumb({ message: "Fetch all books", level: "info" });

  try {
    const { search, page } = req.query;
    const options = {
      include: { model: Author, attributes: ["name"] },
      order: [["id", "ASC"]],
    };

    if (search) {
      // % and _ are wildcards in LIKE, so we escape them to search for the real character.
      const text = String(search).replace(/[\\%_]/g, String.raw`\$&`);
      options.where = { title: { [Op.iLike]: `%${text}%` } };
    }

    if (page !== undefined) {
      const pageNumber = Number(page);
      if (!Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > 1_000_000) {
        return res.status(400).json({ error: "page must be a whole number from 1" });
      }
      options.limit = 10;
      options.offset = (pageNumber - 1) * 10;
    }

    const [data, total] = await Promise.all([
      Book.findAll(options),
      Book.count({ where: options.where }),
    ]);
    res.json({ page: Number(page ?? 1), limit: options.limit ?? total, total, data });
  } catch (err) {
    handleError(res, err, "books");
  }
});

app.get("/books/:id", async (req, res) => {
  Sentry.addBreadcrumb({ message: `Fetch book ${req.params.id}`, level: "info" });

  try {
    const book = await Book.findByPk(req.params.id, {
      include: { model: Author, attributes: ["name"] },
    });
    // A missing book is not a bug, so it gets a 404 and does not go to Sentry.
    if (!book) return res.status(404).json({ error: "Book not found" });
    res.json({ ...book.toJSON(), title: book.title.toUpperCase() });
  } catch (err) {
    handleError(res, err, "books");
  }
});

app.post("/books", async (req, res) => {
  Sentry.addBreadcrumb({ message: "Create book", level: "info" });

  try {
    const book = await Book.create(BookInputSchema.parse(req.body));
    res.status(201).json(book);
  } catch (err) {
    handleError(res, err, "books");
  }
});

// Replaces the whole book, so the body needs every field.
app.put("/books/:id", async (req, res) => {
  Sentry.addBreadcrumb({ message: `Replace book ${req.params.id}`, level: "info" });

  try {
    const input = BookInputSchema.parse(req.body);
    const book = await Book.findByPk(req.params.id);
    if (!book) return res.status(404).json({ error: "Book not found" });
    await book.update(input);
    res.json(book);
  } catch (err) {
    handleError(res, err, "books");
  }
});

// Only changes the fields you send.
app.patch("/books/:id", async (req, res) => {
  Sentry.addBreadcrumb({ message: `Update book ${req.params.id}`, level: "info" });

  try {
    const book = await Book.findByPk(req.params.id);
    if (!book) return res.status(404).json({ error: "Book not found" });

    // Zod removes fields that are not in the schema, so nobody can change the id.
    await book.update(BookPatchSchema.parse(req.body));
    res.json(book);
  } catch (err) {
    handleError(res, err, "books");
  }
});

app.delete("/books/:id", async (req, res) => {
  Sentry.addBreadcrumb({ message: `Delete book ${req.params.id}`, level: "info" });

  try {
    const book = await Book.findByPk(req.params.id);
    if (!book) return res.status(404).json({ error: "Book not found" });
    await book.destroy();
    res.json({ message: "Book deleted", book });
  } catch (err) {
    handleError(res, err, "books");
  }
});

// ---------- Authors (one-to-many) ----------

app.get("/authors", async (req, res) => {
  Sentry.addBreadcrumb({ message: "Fetch all authors", level: "info" });

  try {
    res.json(await Author.findAll({ order: [["name", "ASC"]] }));
  } catch (err) {
    handleError(res, err, "authors");
  }
});

app.get("/authors/:id/books", async (req, res) => {
  Sentry.addBreadcrumb({ message: `Fetch books of author ${req.params.id}`, level: "info" });

  try {
    const author = await Author.findByPk(req.params.id, { include: Book });
    if (!author) return res.status(404).json({ error: "Author not found" });
    res.json(author);
  } catch (err) {
    handleError(res, err, "authors");
  }
});

// ---------- Stats ----------

app.get("/stats", async (req, res) => {
  Sentry.addBreadcrumb({ message: "Fetch stats", level: "info" });

  try {
    const books = await Book.findAll({ attributes: ["genre"] });
    res.json({
      total: books.length,
      mostPopularGenre: mostPopularGenre(books),
      genres: countByGenre(books),
    });
  } catch (err) {
    handleError(res, err, "stats");
  }
});

// ---------- Members and loans (many-to-many) ----------

app.get("/members/:id/loans", async (req, res) => {
  Sentry.addBreadcrumb({ message: `Fetch loans of member ${req.params.id}`, level: "info" });

  try {
    const member = await Member.findByPk(req.params.id, {
      include: { model: Loan, include: Book },
    });
    if (!member) return res.status(404).json({ error: "Member not found" });
    res.json(member);
  } catch (err) {
    handleError(res, err, "members");
  }
});

// Body: { "member_id": 1, "book_id": 3 }
// Postgres checks the rest: the foreign keys make sure that the member and the book
// exist, and the unique index in init.sql stops two active loans for one book.
app.post("/loans", async (req, res) => {
  Sentry.addBreadcrumb({ message: "Create loan", level: "info" });

  try {
    const { member_id, book_id } = req.body ?? {};
    const loan = await Loan.create({ member_id, book_id });
    res.status(201).json(loan);
  } catch (err) {
    handleError(res, err, "loans");
  }
});

// Bonus: only the books that are not returned yet.
app.get("/loans/active", async (req, res) => {
  Sentry.addBreadcrumb({ message: "Fetch active loans", level: "info" });

  try {
    const loans = await Loan.findAll({
      where: { returned_at: null },
      include: [
        { model: Member, attributes: ["name"] },
        { model: Book, attributes: ["title"] },
      ],
      order: [["loan_date", "ASC"]],
    });
    res.json(loans);
  } catch (err) {
    handleError(res, err, "loans");
  }
});

// ---------- Sentry ----------

// Only for testing, so this route does not exist in production.
if (process.env.NODE_ENV !== "production") {
  app.get("/debug-sentry", (req, res) => {
    throw new Error("My first Sentry error!");
  });
}

// ---------- Errors outside the routes ----------

app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// express.json() ends up here when the body is not valid JSON.
app.use((err, req, res, next) => {
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ error: err.message });
  }
  // Sentry already has this error: version 11 catches Express errors by itself.
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server" });
});

export default app;
