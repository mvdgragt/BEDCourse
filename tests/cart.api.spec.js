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
