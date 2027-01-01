// Tests for every route, with the success cases and the error cases.
// They start the real server with its own database, library_test, so your
// library stays as it is. MongoDB must be running: docker compose up -d
// Run with: npm test
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { after, before, beforeEach, test } from "node:test";
import mongoose from "mongoose";

const MONGO_URI = process.env.TEST_MONGO_URI ?? "mongodb://localhost:27017/library_test";
const PORT = "3099";
const MISSING_ID = "64b000000000000000000000"; // a valid id that doesn't exist

let server;

// Sends a request and gives back { status, body }
async function api(method, path, body) {
  const res = await fetch(`http://localhost:${PORT}${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

const create = async (path, data) => {
  const res = await api("POST", path, data);
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body;
};

before(async () => {
  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  server = spawn(process.execPath, ["index.js"], {
    env: { ...process.env, MONGO_URI, PORT },
    stdio: ["ignore", "ignore", "inherit"],
  });
  // Wait until the server answers
  for (let i = 0; i < 50; i++) {
    try {
      await api("GET", "/books");
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  throw new Error("The server did not start");
});

after(async () => {
  server?.kill();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

// Empty the collections, but keep them: dropping them would also drop the indexes.
beforeEach(async () => {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
});

// ---------- Exercises 1, 2 and 4 ----------

test("a book can be created, read, updated and deleted", async () => {
  const book = await create("/books", { title: "Dune", genre: "classic", publishedYear: 1965 });
  assert.ok(book.createdAt && book.updatedAt);

  assert.equal((await api("GET", `/books/${book._id}`)).body.title, "Dune");

  const updated = await api("PUT", `/books/${book._id}`, { title: "Dune Messiah" });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.title, "Dune Messiah");
  assert.equal(updated.body.publishedYear, 1965);

  assert.equal((await api("DELETE", `/books/${book._id}`)).status, 200);
  assert.equal((await api("GET", `/books/${book._id}`)).status, 404);
});

for (const method of ["GET", "PUT", "DELETE"]) {
  test(`${method} /books/:id gives 404 for a missing id and 400 for a strange one`, async () => {
    const body = method === "PUT" ? { title: "X" } : undefined;
    const missing = await api(method, `/books/${MISSING_ID}`, body);
    assert.deepEqual(missing, { status: 404, body: { error: "Book not found" } });
    assert.equal((await api(method, "/books/abc", body)).status, 400);
  });
}

const badBooks = {
  "no title": { title: "" },
  "a genre that is not allowed": { title: "X", genre: "cooking" },
  "a year that is too high": { title: "X", publishedYear: 99999 },
  "a year that is not a number": { title: "X", publishedYear: "long ago" },
};
for (const [name, data] of Object.entries(badBooks)) {
  test(`POST and PUT refuse ${name}`, async () => {
    assert.equal((await api("POST", "/books", data)).status, 400);
    const book = await create("/books", { title: "Good book" });
    assert.equal((await api("PUT", `/books/${book._id}`, data)).status, 400);
    assert.equal((await api("GET", `/books/${book._id}`)).body.title, "Good book");
  });
}

// ---------- Exercise 5 ----------

test("GET /books filters, sorts and pages", async () => {
  for (const [title, genre, publishedYear] of [
    ["C", "fantasy", 2003],
    ["A", "fantasy", 2001],
    ["B", "classic", 2002],
  ]) {
    await create("/books", { title, genre, publishedYear });
  }
  const titles = async (query) => (await api("GET", `/books${query}`)).body.data.map((b) => b.title);

  assert.deepEqual(await titles("?genre=fantasy&sort=title"), ["A", "C"]);
  assert.deepEqual(await titles("?sort=publishedYear"), ["A", "B", "C"]);
  assert.deepEqual(await titles("?sort=-publishedYear"), ["C", "B", "A"]);
  assert.deepEqual(await titles("?sort=title&page=2&limit=2"), ["C"]);

  const { body } = await api("GET", "/books?genre=fantasy&limit=1");
  assert.deepEqual([body.page, body.limit, body.total, body.data.length], [1, 1, 2, 1]);
});

test("GET /books refuses strange query values", async () => {
  for (const query of ["?page=0", "?page=abc", "?limit=-1", "?limit=1000", "?sort=password"]) {
    assert.equal((await api("GET", `/books${query}`)).status, 400, query);
  }
});

// ---------- Exercise 6 ----------

test("books show their author", async () => {
  const author = await create("/authors", { name: "Astrid Lindgren" });
  await create("/books", { title: "Pippi", author: author._id });
  await create("/books", { title: "Other" });

  const { body } = await api("GET", "/books?sort=-title");
  assert.equal(body.data[0].author.name, "Astrid Lindgren");

  const own = await api("GET", `/authors/${author._id}/books`);
  assert.deepEqual(own.body.map((book) => book.title), ["Pippi"]);
  assert.equal((await api("GET", `/authors/${MISSING_ID}/books`)).status, 404);
  assert.equal((await api("POST", "/authors", {})).status, 400);
  assert.equal((await api("POST", "/books", { title: "X", author: MISSING_ID })).status, 404);
});

// ---------- Exercises 7 and 9: both versions of the loans ----------

for (const prefix of ["", "/embedded"]) {
  test(`${prefix}/loans: borrow, refuse, return and borrow again`, async () => {
    const book = (await create("/books", { title: "Dune" }))._id;
    const sara = (await create("/members", { name: "Sara", email: "sara@example.com" }))._id;
    const tom = (await create("/members", { name: "Tom", email: "tom@example.com" }))._id;
    const loans = `${prefix}/loans`;

    const loan = await create(loans, { book, member: sara });
    assert.equal((await api("POST", loans, { book, member: tom })).status, 409);

    const list = await api("GET", `${prefix}/members/${sara}/loans`);
    assert.equal(prefix ? list.body[0].title : list.body[0].book.title, "Dune");

    const returned = await api("PATCH", `${loans}/${loan._id}/return`);
    assert.ok(returned.body.returnedAt);
    assert.equal((await api("PATCH", `${loans}/${loan._id}/return`)).status, 409);
    await create(loans, { book, member: tom });

    assert.equal((await api("POST", loans, { book: MISSING_ID, member: tom })).status, 404);
    assert.equal((await api("POST", loans, { book, member: MISSING_ID })).status, 404);
    assert.equal((await api("POST", loans, {})).status, 400);
    assert.equal((await api("PATCH", `${loans}/${MISSING_ID}/return`)).status, 404);
  });
}

test("two people can't borrow the same book at the same moment", async () => {
  const book = (await create("/books", { title: "Dune" }))._id;
  const member = (await create("/members", { name: "Sara", email: "sara@example.com" }))._id;
  const results = await Promise.all(
    Array.from({ length: 10 }, () => api("POST", "/loans", { book, member })),
  );
  assert.equal(results.filter((res) => res.status === 201).length, 1);
  assert.equal(results.filter((res) => res.status === 409).length, 9);
});

test("an email can only be used once", async () => {
  await create("/members", { name: "Sara", email: "sara@example.com" });
  const again = await api("POST", "/members", { name: "Other", email: "SARA@example.com" });
  assert.equal(again.status, 409);
});

// ---------- Exercise 8 ----------

test("the statistics count books per genre and per author", async () => {
  const one = (await create("/authors", { name: "One" }))._id;
  const two = (await create("/authors", { name: "Two" }))._id;
  await create("/books", { title: "A", genre: "fantasy", author: two });
  await create("/books", { title: "B", genre: "fantasy", author: two });
  await create("/books", { title: "C", genre: "classic", author: one });

  assert.deepEqual((await api("GET", "/stats/genres")).body, [
    { genre: "fantasy", count: 2 },
    { genre: "classic", count: 1 },
  ]);
  assert.deepEqual((await api("GET", "/stats/top-authors")).body, [
    { author: "Two", books: 2 },
    { author: "One", books: 1 },
  ]);
});
