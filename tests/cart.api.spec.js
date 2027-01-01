import { test, expect } from "@playwright/test";

test("a product can be added to a new cart", async ({ request }) => {
  // 1. Create a cart
  const created = await request.post("/carts");
  expect(created.status()).toBe(201);
  const { id: cartId } = await created.json();

  // 2. Take the first product
  const products = await (await request.get("/products")).json();
  const product = products.data[0];

  // 3. Put it in the cart
  const added = await request.post(`/carts/${cartId}`, {
    data: { product_id: product.id, quantity: 2 },
  });
  expect(added.status()).toBe(200);

  // 4. Look in the cart
  const res = await request.get(`/carts/${cartId}`);
  expect(res.status()).toBe(200);
  const cart = await res.json();
  expect(cart.cart_items).toHaveLength(1);
  expect(cart.cart_items[0].product_id).toBe(product.id);
  expect(cart.cart_items[0].quantity).toBe(2);
});

// Step 5: my own check
test("quantity 0 is refused and the cart stays empty", async ({ request }) => {
  const { id: cartId } = await (await request.post("/carts")).json();
  const products = await (await request.get("/products")).json();

  const added = await request.post(`/carts/${cartId}`, {
    data: { product_id: products.data[0].id, quantity: 0 },
    // Ask for JSON. Without this header the API redirects to its home page,
    // and then the test sees a 404 instead of the real error.
    headers: { Accept: "application/json" },
  });
  expect(added.status()).toBe(422);
  const error = await added.json();
  expect(error.errors.quantity[0]).toBe("The quantity field must be at least 1.");

  const cart = await (await request.get(`/carts/${cartId}`)).json();
  expect(cart.cart_items).toEqual([]);
});
