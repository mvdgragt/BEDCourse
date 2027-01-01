import { test, expect } from "@playwright/test";

// The demo customer of Toolshop. This is a public test account.
const email = "customer@practicesoftwaretesting.com";
const password = "welcome01";

test("login with the right password gives a token", async ({ request }) => {
  const res = await request.post("/users/login", { data: { email, password } });
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.access_token).toBeTruthy();
});

// Don't run this test many times in a row: after 3 wrong passwords the API
// locks an account, and everybody uses this one. A good login resets the count.
test("login with a wrong password returns 401", async ({ request }) => {
  const res = await request.post("/users/login", {
    data: { email, password: "wrong-password" },
  });
  expect(res.status()).toBe(401);
  const body = await res.json();
  expect(body.access_token).toBeUndefined();
});
