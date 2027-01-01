// Tests for every route, with the success cases and the error cases.
// They make their own database, library_test, from init.sql, so your library
// stays as it is. Postgres must be running: docker compose up -d
// Run with: npm test
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { after, before, beforeEach, test } from "node:test";
import { Sequelize } from "sequelize";
import library from "../sequelize.js";

const TEST_DB = "library_test";
const PORT = "3099";
const initSql = await readFile(new URL("../init.sql", import.meta.url), "utf8");

let db;
let server;

async function api(method, path, body) {
  const res = await fetch(`http://localhost:${PORT}${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

before(async () => {
  await library.query(`DROP DATABASE IF EXISTS ${TEST_DB} WITH (FORCE)`);
  await library.query(`CREATE DATABASE ${TEST_DB}`);
  const { username, password, host, port } = library.config;
  db = new Sequelize(TEST_DB, username, password, { host, port, dialect: "postgres", logging: false });

  server = spawn(process.execPath, ["index.js"], {
    env: { ...process.env, DB_NAME: TEST_DB, PORT },
    stdio: ["ignore", "ignore", "inherit"],
  });
  for (let i = 0; i < 50; i++) {
    try {
      await api("GET", "/");
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  throw new Error("The server did not start");
});

after(async () => {
  server?.kill();
  await db?.close();
  await library.query(`DROP DATABASE IF EXISTS ${TEST_DB} WITH (FORCE)`);
  await library.close();
});

// Every test starts with the same fresh data.
beforeEach(async () => {
  await db.query("DROP TABLE IF EXISTS loans, books, members, authors");
  await db.query(initSql);
});

// ---------- Skill 3: books ----------

test("GET /books gives all books with the name of the author", async () => {
  const { status, body } = await api("GET", "/books");
  assert.equal(status, 200);
  assert.equal(body.length, 12);
  assert.equal(body[0].title, "The Hobbit");
  assert.deepEqual(body[0].Author, { name: "J.R.R. Tolkien" });
});

test("a book can be created, read, updated and deleted", async () => {
  const created = await api("POST", "/books", { title: "Emma", genre: "classic", published_year: 1815 });
  assert.equal(created.status, 201);
  const path = `/books/${created.body.id}`;

  assert.equal((await api("GET", path)).body.title, "Emma");
  const updated = await api("PUT", path, { title: "Persuasion", id: 500 });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.id, created.body.id);
  const saved = (await api("GET", path)).body;
  assert.deepEqual([saved.title, saved.genre], ["Persuasion", "classic"]);

  assert.equal((await api("DELETE", path)).status, 200);
  assert.equal((await api("GET", path)).status, 404);
});

for (const method of ["GET", "PUT", "DELETE"]) {
  test(`${method} /books/:id gives 404 for a missing book and 400 for a strange id`, async () => {
    const body = method === "PUT" ? { title: "X" } : undefined;
    assert.deepEqual(await api(method, "/books/9999", body), {
      status: 404,
      body: { error: "Book not found" },
    });
    assert.equal((await api(method, "/books/abc", body)).status, 400);
    assert.equal((await api(method, "/books/99999999999", body)).status, 400);
  });
}

const badBooks = {
  "no title": { title: null },
  "an empty title": { title: "" },
  "a year that is too early": { title: "X", published_year: 1200 },
  "a year in the future": { title: "X", published_year: 3000 },
  "a year that is not a number": { title: "X", published_year: "long ago" },
  "an author id that is not a number": { title: "X", author_id: "abc" },
};
for (const [name, data] of Object.entries(badBooks)) {
  test(`POST and PUT refuse ${name}`, async () => {
    assert.equal((await api("POST", "/books", data)).status, 400);
    assert.equal((await api("PUT", "/books/1", data)).status, 400);
    assert.equal((await api("GET", "/books/1")).body.title, "The Hobbit");
  });
}

test("a book can't have an author that doesn't exist", async () => {
  assert.equal((await api("POST", "/books", { title: "X", author_id: 999 })).status, 404);
});

test("a book with loans can't be deleted", async () => {
  assert.equal((await api("DELETE", "/books/1")).status, 409);
});

// ---------- Skill 4: authors, members and loans ----------

test("GET /authors/:id/books gives the author with all their books", async () => {
  const { body } = await api("GET", "/authors/8/books");
  assert.equal(body.name, "J.K. Rowling");
  assert.deepEqual(body.Books.map((book) => book.title).sort(), ["Fantastic Beasts", "Harry Potter"]);
  assert.equal((await api("GET", "/authors/999/books")).status, 404);
});

test("an author without books still exists", async () => {
  await db.query("INSERT INTO authors (name) VALUES ('New Author')");
  const { status, body } = await api("GET", "/authors/9/books");
  assert.equal(status, 200);
  assert.deepEqual(body.Books, []);
});

test("GET /members/:id/loans also shows a book that was borrowed twice", async () => {
  const { body } = await api("GET", "/members/1/loans");
  assert.deepEqual(body.Loans.map((loan) => loan.Book.title).sort(), ["1984", "The Hobbit", "The Hobbit"]);
  assert.equal((await api("GET", "/members/999/loans")).status, 404);
});

test("POST /loans lends a book that is free", async () => {
  const loan = await api("POST", "/loans", { member_id: 2, book_id: 3 });
  assert.equal(loan.status, 201);
  assert.ok(loan.body.loan_date);
  assert.equal((await api("POST", "/loans", { member_id: 1, book_id: 3 })).status, 409);
  assert.equal((await api("POST", "/loans", { member_id: 999, book_id: 4 })).status, 404);
  assert.equal((await api("POST", "/loans", { member_id: 1, book_id: 999 })).status, 404);
  assert.equal((await api("POST", "/loans", {})).status, 400);
});

test("two people can't borrow the same book at the same moment", async () => {
  const results = await Promise.all(
    Array.from({ length: 10 }, () => api("POST", "/loans", { member_id: 1, book_id: 3 })),
  );
  assert.equal(results.filter((res) => res.status === 201).length, 1);
  assert.equal(results.filter((res) => res.status === 409).length, 9);
});

// ---------- Bonus ----------

test("search ignores upper and lower case, and % is a normal character", async () => {
  const titles = async (word) =>
    (await api("GET", `/books?search=${encodeURIComponent(word)}`)).body.map((book) => book.title);
  assert.deepEqual(await titles("RING"), ["The Fellowship of the Ring"]);
  assert.deepEqual(await titles("%"), []);
});

test("pages have 10 books", async () => {
  assert.equal((await api("GET", "/books?page=1")).body.length, 10);
  assert.equal((await api("GET", "/books?page=2")).body.length, 2);
  assert.equal((await api("GET", "/books?page=0")).status, 400);
});

test("GET /loans/active only shows loans that are not returned", async () => {
  const { body } = await api("GET", "/loans/active");
  assert.deepEqual(
    body.map((loan) => [loan.Member.name, loan.Book.title]),
    [["Tom", "The Hobbit"], ["Sara", "Dune"]],
  );
});
