import "./instrument.js"; // must be the first import
import * as Sentry from "@sentry/node";
import express from "express";
import { Op } from "sequelize";
import { ZodError } from "zod";
import { Author, Book, Loan, Member } from "./models/index.js";
import { BookInputSchema, IdSchema } from "./schemas/book.js";
import sequelize from "./sequelize.js";
import { reportError } from "./utils/reportError.js";

const app = express();
const port = process.env.PORT ?? 3000;

app.use(express.json());

async function testDatabaseConnection() {
  try {
    await sequelize.authenticate();
    console.log("Database connection established successfully");
  } catch (err) {
    console.error("Unable to connect to the database:", err);
  }
}

// Every catch block uses this, so the same mistake always gives the same status code.
const handleError = (res, err, feature) => {
  // The user sent bad input. Not a bug, so it does not go to Sentry.
  if (err instanceof ZodError) {
    const messages = err.issues.map(({ path, message }) =>
      path.length > 0 ? `${path.join(".")}: ${message}` : message,
    );
    return res.status(400).json({ error: messages.join(", ") });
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
      const text = String(search).replace(/[\\%_]/g, "\\$&");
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

    res.json(await Book.findAll(options));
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

// Only changes the fields you send.
app.put("/books/:id", async (req, res) => {
  Sentry.addBreadcrumb({ message: `Update book ${req.params.id}`, level: "info" });

  try {
    const book = await Book.findByPk(req.params.id);
    if (!book) return res.status(404).json({ error: "Book not found" });

    // "fields" is the list of columns a client may change, so never the id.
    await book.update(req.body ?? {}, {
      fields: ["title", "genre", "published_year", "author_id"],
    });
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

// After all the routes, but before our own error handler.
Sentry.setupExpressErrorHandler(app);

// express.json() ends up here when the body is not valid JSON.
app.use((err, req, res, next) => {
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ error: err.message });
  }
  // Sentry already has this error: its handler runs before this one.
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server" });
});

await testDatabaseConnection();

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
