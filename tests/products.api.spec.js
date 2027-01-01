import { test, expect } from "@playwright/test";

// Exercise 2: the list of products

test("GET /products returns status 200", async ({ request }) => {
  const res = await request.get("/products");
  expect(res.status()).toBe(200);
});
