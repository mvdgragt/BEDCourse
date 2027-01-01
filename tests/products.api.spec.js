import { test, expect } from "@playwright/test";

// Exercise 2: the list of products

test("GET /products returns status 200", async ({ request }) => {
  const res = await request.get("/products");
  expect(res.status()).toBe(200);
});

test("GET /products returns JSON", async ({ request }) => {
  const res = await request.get("/products");
  expect(res.headers()["content-type"]).toContain("application/json");
});

test("GET /products returns a list that is not empty", async ({ request }) => {
  const res = await request.get("/products");
  const body = await res.json();
  expect(Array.isArray(body.data)).toBe(true);
  expect(body.data.length).toBeGreaterThan(0);
});

test("the first product has a name and a price", async ({ request }) => {
  const res = await request.get("/products");
  const body = await res.json();
  const product = body.data[0];
  expect(product.name).toBeTruthy();
  expect(typeof product.price).toBe("number");
  expect(product.price).toBeGreaterThan(0);
});
