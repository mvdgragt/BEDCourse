import "./instrument.js"; // must be the first import
import * as Sentry from "@sentry/node";
import express from "express";
import { Op } from "sequelize";
import { Author, Book, Loan, Member } from "./models/index.js";
import sequelize from "./sequelize.js";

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
const handleError = (res, err) => {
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
  Sentry.captureException(err);
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server" });
};

// Runs before every route with :id in it. 2147483647 is the biggest INT in Postgres.
app.param("id", (req, res, next, id) => {
  if (!/^\d+$/.test(id) || Number(id) > 2147483647) {
    return res.status(400).json({ error: "id must be a whole number" });
  }
  next();
});

// ---------- Books ----------

// Without parameters: all books.
// Bonus: /books?search=ring and /books?page=2 (10 books per page)
app.get("/books", async (req, res) => {
  Sentry.addBreadcrumb({ message: "Fetch all books", level: "info" });
  Sentry.setTag("feature", "books");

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
    handleError(res, err);
  }
});

app.get("/books/:id", async (req, res) => {
  Sentry.addBreadcrumb({ message: `Fetch book ${req.params.id}`, level: "info" });
  Sentry.setTag("feature", "books");

  try {
    const book = await Book.findByPk(req.params.id, {
      include: { model: Author, attributes: ["name"] },
    });
    if (!book) return res.status(404).json({ error: "Book not found" });
    res.json(book);
  } catch (err) {
    handleError(res, err);
  }
});

app.post("/books", async (req, res) => {
  Sentry.addBreadcrumb({ message: "Create book", level: "info" });
  Sentry.setTag("feature", "books");

  try {
    const { title, genre, published_year, author_id } = req.body ?? {};
    const book = await Book.create({ title, genre, published_year, author_id });
    res.status(201).json(book);
  } catch (err) {
    handleError(res, err);
  }
});

// Only changes the fields you send.
app.put("/books/:id", async (req, res) => {
  Sentry.addBreadcrumb({ message: `Update book ${req.params.id}`, level: "info" });
  Sentry.setTag("feature", "books");

  try {
    const book = await Book.findByPk(req.params.id);
    if (!book) return res.status(404).json({ error: "Book not found" });

    // "fields" is the list of columns a client may change, so never the id.
    await book.update(req.body ?? {}, {
      fields: ["title", "genre", "published_year", "author_id"],
    });
    res.json(book);
  } catch (err) {
    handleError(res, err);
  }
});

app.delete("/books/:id", async (req, res) => {
  Sentry.addBreadcrumb({ message: `Delete book ${req.params.id}`, level: "info" });
  Sentry.setTag("feature", "books");

  try {
    const book = await Book.findByPk(req.params.id);
    if (!book) return res.status(404).json({ error: "Book not found" });
    await book.destroy();
    res.json({ message: "Book deleted", book });
  } catch (err) {
    handleError(res, err);
  }
});

// ---------- Authors (one-to-many) ----------

app.get("/authors/:id/books", async (req, res) => {
  Sentry.addBreadcrumb({ message: `Fetch books of author ${req.params.id}`, level: "info" });
  Sentry.setTag("feature", "authors");

  try {
    const author = await Author.findByPk(req.params.id, { include: Book });
    if (!author) return res.status(404).json({ error: "Author not found" });
    res.json(author);
  } catch (err) {
    handleError(res, err);
  }
});

// ---------- Members and loans (many-to-many) ----------

app.get("/members/:id/loans", async (req, res) => {
  Sentry.addBreadcrumb({ message: `Fetch loans of member ${req.params.id}`, level: "info" });
  Sentry.setTag("feature", "members");

  try {
    const member = await Member.findByPk(req.params.id, {
      include: { model: Loan, include: Book },
    });
    if (!member) return res.status(404).json({ error: "Member not found" });
    res.json(member);
  } catch (err) {
    handleError(res, err);
  }
});

// Body: { "member_id": 1, "book_id": 3 }
// Postgres checks the rest: the foreign keys make sure that the member and the book
// exist, and the unique index in init.sql stops two active loans for one book.
app.post("/loans", async (req, res) => {
  Sentry.addBreadcrumb({ message: "Create loan", level: "info" });
  Sentry.setTag("feature", "loans");

  try {
    const { member_id, book_id } = req.body ?? {};
    const loan = await Loan.create({ member_id, book_id });
    res.status(201).json(loan);
  } catch (err) {
    handleError(res, err);
  }
});

// Bonus: only the books that are not returned yet.
app.get("/loans/active", async (req, res) => {
  Sentry.addBreadcrumb({ message: "Fetch active loans", level: "info" });
  Sentry.setTag("feature", "loans");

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
    handleError(res, err);
  }
});

// ---------- Sentry ----------

app.get("/debug-sentry", (req, res) => {
  throw new Error("My first Sentry error!");
});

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
