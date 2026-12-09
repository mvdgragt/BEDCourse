import type { Book } from "../schemas/library.ts";

// In-memory "database" for the library API.
// The data resets every time the server restarts.

export const books: Book[] = [
  {
    id: 1,
    title: "The Hobbit",
    author: "J.R.R. Tolkien",
    year: 1937,
    genre: "Fantasy",
    available: true,
  },
  {
    id: 2,
    title: "Dune",
    author: "Frank Herbert",
    year: 1965,
    genre: "Science Fiction",
    available: true,
  },
  {
    id: 3,
    title: "Murder on the Orient Express",
    author: "Agatha Christie",
    year: 1934,
    genre: "Mystery",
    available: false,
  },
  {
    id: 4,
    title: "Frankenstein",
    author: "Mary Shelley",
    year: 1818,
    genre: "Horror",
    available: true,
  },
  {
    id: 5,
    title: "Pippi Longstocking",
    author: "Astrid Lindgren",
    year: 1945,
    genre: "Children",
    available: true,
  },
];

let nextId = books.length + 1;
export const getNextId = (): number => nextId++;
