import { expect, test } from "@playwright/test";

test("GET /api/genres returns all genres", async ({ request }) => {
  const response = await request.get("/api/genres");
  const body = await response.json();
  expect(response.status()).toBe(200);
  expect(body.genres).toHaveLength(10);
  expect(body.genres).toContain("Fantasy");
  expect(body.genres[1]).toBe("Science Fiction");
});

test("GET /api/books returns the books", async ({ request }) => {
  const response = await request.get("/api/books");
  const body = await response.json();
  expect(response.status()).toBe(200);
  expect(body.books).toHaveLength(5);
  expect(body.books[0].title).toBe("The Hobbit");
});

test("GET /api/books?genres=Fantasy returns only Fantasy books", async ({
  request,
}) => {
  const response = await request.get("/api/books?genre=Fantasy");
  const body = await response.json();
  expect(response.status()).toBe(200);
  for (const book of body.books) {
    expect(book.genre).toBe("Fantasy");
  }
});

test("GET /api/books/20 returns 404", async ({ request }) => {
  const response = await request.get("/api/books/20");
  const body = await response.json();

  expect(response.status()).toBe(404);
  expect(body.error).toBe("Book not found");
});

test("GET /api/books/abc returns 400", async ({ request }) => {
  const response = await request.get("/api/books/abc");
  const body = await response.json();

  expect(response.status()).toBe(400);
  expect(body.error).toBe("Invalid book id");
});

test("POST /api/books without login returns 401", async ({ request }) => {
  const response = await request.post("/api/books", {
    data: {
      title: "A man called Ove",
      author: "Fredrik Backman",
      year: 2012,
      genre: "Biography",
    },
  });
  const body = await response.json();
  expect(response.status()).toBe(401);
  expect(body.error).toBe("You must be logged in");
});
