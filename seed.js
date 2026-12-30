// Fills the database with the library data from the SQL weeks.
// Run with: npm run seed
// WARNING: this first deletes all books, authors, members and loans.
import mongoose from "mongoose";
import { connection } from "./db.js";
import { Author } from "./models/Author.js";
import { Book } from "./models/Book.js";
import { Loan } from "./models/Loan.js";
import { Member } from "./models/Member.js";

const books = [
  // Week 8 (init.sql)
  { title: "The Hobbit", genre: "fantasy", publishedYear: 1937, author: "J.R.R. Tolkien" },
  { title: "1984", genre: "dystopian", publishedYear: 1949, author: "George Orwell" },
  { title: "Pippi Longstocking", genre: "children", publishedYear: 1945, author: "Astrid Lindgren" },
  { title: "The Hunger Games", genre: "dystopian", publishedYear: 2008, author: "Suzanne Collins" },
  // Week 16 (db/init.sql)
  { title: "Dune", genre: "science fiction", publishedYear: 1965, author: "Frank Herbert" },
  { title: "Murder on the Orient Express", genre: "mystery", publishedYear: 1934, author: "Agatha Christie" },
  { title: "Frankenstein", genre: "horror", publishedYear: 1818, author: "Mary Shelley" },
  // Week 7 (relationships.sql), genre and year added here
  { title: "Harry Potter", genre: "fantasy", publishedYear: 1997, author: "J.K. Rowling" },
  { title: "Fantastic Beasts", genre: "fantasy", publishedYear: 2001, author: "J.K. Rowling" },
];

// The SQL library had no members, so these are made up.
const members = [
  { name: "Tom", email: "tom@example.com" },
  { name: "Sara", email: "sara@example.com" },
];

await connection;
if (mongoose.connection.readyState !== 1) process.exit(1);

await Promise.all([
  Loan.deleteMany(),
  Book.deleteMany(),
  Author.deleteMany(),
  Member.deleteMany(),
]);

const authorNames = [...new Set(books.map((book) => book.author))];
const authors = await Author.insertMany(authorNames.map((name) => ({ name })));

// Swap each author's name for that author's _id.
const authorIds = new Map(authors.map((author) => [author.name, author._id]));
await Book.insertMany(
  books.map((book) => ({ ...book, author: authorIds.get(book.author) })),
);
await Member.insertMany(members);

console.log(
  `Added ${books.length} books, ${authors.length} authors and ${members.length} members`,
);
await mongoose.disconnect();
