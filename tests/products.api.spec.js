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

// Exercise 3: one product

test("GET /products/{id} returns the same product as the list", async ({ request }) => {
  const list = await (await request.get("/products")).json();
  const first = list.data[0];

  const res = await request.get(`/products/${first.id}`);
  expect(res.status()).toBe(200);
  const product = await res.json();
  expect(product.name).toBe(first.name);
});

test("GET /products/{id} returns 404 for a product that does not exist", async ({ request }) => {
  const res = await request.get("/products/does-not-exist");
  expect(res.status()).toBe(404);
});

// Exercise 5: pages

test("GET /products?page=2 returns page 2", async ({ request }) => {
  const res = await request.get("/products", { params: { page: 2 } });
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.current_page).toBe(2);
});

test("page 1 and page 2 have different products", async ({ request }) => {
  const page1 = await (await request.get("/products", { params: { page: 1 } })).json();
  const page2 = await (await request.get("/products", { params: { page: 2 } })).json();

  const idsOnPage1 = page1.data.map((product) => product.id);
  const onBothPages = page2.data.filter((product) => idsOnPage1.includes(product.id));
  expect(page2.data.length).toBeGreaterThan(0);
  expect(onBothPages).toEqual([]);
});
