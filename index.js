import express from "express";
import "./db.js";
import { Author } from "./models/Author.js";
import { Book } from "./models/Book.js";
import { Loan } from "./models/Loan.js";
import { Member } from "./models/Member.js";

const app = express();
const port = process.env.PORT ?? 3000;

app.use(express.json());
app.use(express.static("public")); // bonus: the small frontend

// Every catch block uses this, so the same mistake always gives the same status code.
const handleError = (res, err) => {
  // A schema rule failed (required, enum, min, max)
  if (err.name === "ValidationError") {
    return res.status(400).json({ error: err.message });
  }
  // A value has the wrong type, e.g. /books/abc is not a valid ObjectId
  if (err.name === "CastError") {
    return res.status(400).json({ error: `Invalid value for ${err.path}` });
  }
  // The body was not an object, e.g. an array
  if (err.name === "ObjectParameterError") {
    return res.status(400).json({ error: "Body must be a JSON object" });
  }
  // A unique index said no
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern ?? {})[0];
    const message =
      field === "book" ? "Book is already borrowed" : `That ${field} is already in use`;
    return res.status(409).json({ error: message });
  }
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server" });
};

// ---------- Books (exercises 1, 2, 4, 5 and 6) ----------

// /books?genre=fantasy&sort=-publishedYear&page=2&limit=5
app.get("/books", async (req, res) => {
  try {
    const { genre, sort } = req.query;
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);

    if (!Number.isInteger(page) || page < 1 || page > 1_000_000) {
      return res.status(400).json({ error: "page must be a whole number from 1" });
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      return res.status(400).json({ error: "limit must be between 1 and 100" });
    }

    // A minus sign means descending: -publishedYear is newest first.
    const allowedSorts = ["title", "genre", "publishedYear"];
    const sortField = String(sort ?? "").replace(/^-/, "");
    if (sort !== undefined && !allowedSorts.includes(sortField)) {
      return res
        .status(400)
        .json({ error: `Invalid sort. Allowed values: ${allowedSorts.join(", ")}` });
    }

    const filter = genre ? { genre } : {};
    const [total, data] = await Promise.all([
      Book.countDocuments(filter),
      Book.find(filter)
        // _id breaks ties, so a book never shows up on two pages.
        .sort(sort ? `${sort} _id` : "_id")
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("author"),
    ]);

    res.json({ page, limit, total, data });
  } catch (err) {
    handleError(res, err);
  }
});

app.get("/books/:id", async (req, res) => {
  try {
    const book = await Book.findById(req.params.id).populate("author");
    if (!book) return res.status(404).json({ error: "Book not found" });
    res.json(book);
  } catch (err) {
    handleError(res, err);
  }
});

app.post("/books", async (req, res) => {
  try {
    const book = new Book(req.body);
    await book.validate();
    // MongoDB has no foreign keys, so we check the author ourselves.
    if (book.author && !(await Author.exists({ _id: book.author }))) {
      return res.status(404).json({ error: "Author not found" });
    }
    await book.save();
    res.status(201).json(book);
  } catch (err) {
    handleError(res, err);
  }
});

// Only changes the fields you send.
app.put("/books/:id", async (req, res) => {
  try {
    // An _id can never change, so we leave it out.
    const { _id, ...changes } = req.body ?? {};
    if (Object.keys(changes).length === 0) {
      return res.status(400).json({ error: "Body cannot be empty" });
    }
    // Keys like $unset are MongoDB commands, not book fields.
    if (Object.keys(changes).some((key) => key.startsWith("$"))) {
      return res.status(400).json({ error: "Field names cannot start with $" });
    }
    if (changes.author && !(await Author.exists({ _id: changes.author }))) {
      return res.status(404).json({ error: "Author not found" });
    }

    const book = await Book.findByIdAndUpdate(
      req.params.id,
      { $set: changes },
      // returnDocument: "after" gives back the updated book. It replaces
      // { new: true } from the video, which is deprecated in Mongoose 9.
      // Updates skip the schema rules unless you ask for runValidators.
      { returnDocument: "after", runValidators: true },
    );
    if (!book) return res.status(404).json({ error: "Book not found" });
    res.json(book);
  } catch (err) {
    handleError(res, err);
  }
});

app.delete("/books/:id", async (req, res) => {
  try {
    const book = await Book.findByIdAndDelete(req.params.id);
    if (!book) return res.status(404).json({ error: "Book not found" });
    res.json({ message: "Book deleted", book });
  } catch (err) {
    handleError(res, err);
  }
});

// ---------- Authors (exercise 6) ----------

app.get("/authors", async (req, res) => {
  try {
    res.json(await Author.find());
  } catch (err) {
    handleError(res, err);
  }
});

app.post("/authors", async (req, res) => {
  try {
    const author = await new Author(req.body).save();
    res.status(201).json(author);
  } catch (err) {
    handleError(res, err);
  }
});

app.get("/authors/:id/books", async (req, res) => {
  try {
    const author = await Author.findById(req.params.id);
    if (!author) return res.status(404).json({ error: "Author not found" });
    res.json(await Book.find({ author: author._id }));
  } catch (err) {
    handleError(res, err);
  }
});

// ---------- Members and loans (exercise 7) ----------

app.get("/members", async (req, res) => {
  try {
    res.json(await Member.find());
  } catch (err) {
    handleError(res, err);
  }
});

app.post("/members", async (req, res) => {
  try {
    const { name, email } = req.body ?? {};
    const member = await new Member({ name, email }).save();
    res.status(201).json(member);
  } catch (err) {
    handleError(res, err);
  }
});

app.get("/members/:id/loans", async (req, res) => {
  try {
    const member = await Member.findById(req.params.id);
    if (!member) return res.status(404).json({ error: "Member not found" });
    res.json(await Loan.find({ member: member._id }).populate("book"));
  } catch (err) {
    handleError(res, err);
  }
});

// Body: { "book": "<book id>", "member": "<member id>" }
app.post("/loans", async (req, res) => {
  try {
    const { book, member } = req.body ?? {};
    const loan = new Loan({ book, member });
    await loan.validate();

    // No foreign keys, so checking that both exist is our job.
    if (!(await Book.exists({ _id: loan.book }))) {
      return res.status(404).json({ error: "Book not found" });
    }
    if (!(await Member.exists({ _id: loan.member }))) {
      return res.status(404).json({ error: "Member not found" });
    }
    // { returnedAt: null } also matches loans where returnedAt is missing.
    if (await Loan.exists({ book: loan.book, returnedAt: null })) {
      return res.status(409).json({ error: "Book is already borrowed" });
    }

    await loan.save();
    res.status(201).json(loan);
  } catch (err) {
    handleError(res, err);
  }
});

app.patch("/loans/:id/return", async (req, res) => {
  try {
    const loan = await Loan.findById(req.params.id);
    if (!loan) return res.status(404).json({ error: "Loan not found" });
    if (loan.returnedAt) {
      return res.status(409).json({ error: "Book was already returned" });
    }
    loan.returnedAt = new Date();
    await loan.save();
    res.json(loan);
  } catch (err) {
    handleError(res, err);
  }
});

// ---------- Statistics (exercise 8) ----------

// SELECT genre, COUNT(*) FROM books GROUP BY genre ORDER BY count DESC
app.get("/stats/genres", async (req, res) => {
  try {
    const stats = await Book.aggregate([
      { $group: { _id: "$genre", count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $project: { _id: 0, genre: { $ifNull: ["$_id", "unknown"] }, count: 1 } },
    ]);
    res.json(stats);
  } catch (err) {
    handleError(res, err);
  }
});

app.get("/stats/top-authors", async (req, res) => {
  try {
    const stats = await Book.aggregate([
      { $match: { author: { $ne: null } } },
      { $group: { _id: "$author", books: { $sum: 1 } } },
      // populate() does not work in a pipeline. $lookup is the JOIN here.
      { $lookup: { from: "authors", localField: "_id", foreignField: "_id", as: "author" } },
      { $unwind: "$author" },
      { $project: { _id: 0, author: "$author.name", books: 1 } },
      { $sort: { books: -1, author: 1 } },
      { $limit: 5 },
    ]);
    res.json(stats);
  } catch (err) {
    handleError(res, err);
  }
});

// ---------- Embedded loans (exercise 9) ----------
// The second version: loans live in member.recentLoans, not in their own collection.
// The two versions don't know about each other. It's an experiment to compare them.

app.post("/embedded/loans", async (req, res) => {
  try {
    const { book: bookId, member: memberId } = req.body ?? {};
    if (!bookId || !memberId) {
      return res.status(400).json({ error: "book and member are required" });
    }
    const book = await Book.findById(bookId);
    if (!book) return res.status(404).json({ error: "Book not found" });
    const member = await Member.findById(memberId);
    if (!member) return res.status(404).json({ error: "Member not found" });

    const borrowed = await Member.exists({
      recentLoans: { $elemMatch: { book: book._id, returnedAt: null } },
    });
    if (borrowed) return res.status(409).json({ error: "Book is already borrowed" });

    member.recentLoans.push({ book: book._id, title: book.title });
    await member.save();
    res.status(201).json(member.recentLoans.at(-1));
  } catch (err) {
    handleError(res, err);
  }
});

app.patch("/embedded/loans/:id/return", async (req, res) => {
  try {
    const member = await Member.findOne({ "recentLoans._id": req.params.id });
    if (!member) return res.status(404).json({ error: "Loan not found" });
    const loan = member.recentLoans.id(req.params.id);
    if (loan.returnedAt) {
      return res.status(409).json({ error: "Book was already returned" });
    }
    loan.returnedAt = new Date();
    await member.save();
    res.json(loan);
  } catch (err) {
    handleError(res, err);
  }
});

// EASIER: one document holds the member, the loans and the titles. No populate().
app.get("/embedded/members/:id/loans", async (req, res) => {
  try {
    const member = await Member.findById(req.params.id);
    if (!member) return res.status(404).json({ error: "Member not found" });
    res.json(member.recentLoans);
  } catch (err) {
    handleError(res, err);
  }
});

// HARDER: "which books are borrowed right now?" The loans are spread over all
// members, so we unpack every array first. With a Loan collection this is just
// Loan.find({ returnedAt: null }).
app.get("/embedded/loans/active", async (req, res) => {
  try {
    const loans = await Member.aggregate([
      { $unwind: "$recentLoans" },
      { $match: { "recentLoans.returnedAt": null } },
      {
        $project: {
          _id: "$recentLoans._id",
          title: "$recentLoans.title",
          borrowedAt: "$recentLoans.borrowedAt",
          member: "$name",
        },
      },
    ]);
    res.json(loans);
  } catch (err) {
    handleError(res, err);
  }
});

// ---------- Errors outside the routes ----------

app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// express.json() ends up here when the body is not valid JSON.
app.use((err, req, res, next) => {
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ error: err.message });
  }
  handleError(res, err);
});

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
