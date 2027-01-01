# Week 15 – API testing with Playwright

**Website:** [Practice Software Testing (Toolshop)](https://practicesoftwaretesting.com/)
**API docs:** [Toolshop API (Swagger)](https://api.practicesoftwaretesting.com/api/documentation)
**Video:** [Playwright](https://youtu.be/Rw1dfh5lAgM)

In this lesson we used Playwright's `request` to send HTTP requests and check the answers. You don't need a browser for that. This week you write **API tests** with Playwright on a real website.

The website is **Toolshop**: a web shop for tools, made for people who learn testing. It has a **website** (the UI) and an **API** (the backend). The website gets all its data from the API.

Think of a restaurant. The **API** is the kitchen and the **website** is the dining room. A user sits at a table and only sees the dish when it arrives. An **API test** walks straight into the kitchen and checks the food there. It is fast, and when something is wrong you know exactly where.

---

## Learning goals

After this assignment you can:

- Read API docs and find the endpoints you want to test.
- Send `GET` and `POST` requests with Playwright's `request`.
- Check the status code, headers and JSON of a response.
- Use a login token to call a protected endpoint.
- Chain API calls: use data from one response in the next request.

---

## Before you start

1. Make a new GitHub branch called `week15/playwright`.

   > Work in **your own** repo, not in a clone of the course repo. The course repo already has a branch with this name, with the class project in it.

2. Install Playwright. Choose **JavaScript** or **TypeScript**, keep `tests` as the test folder, and say **yes** to installing the browsers:

   ```bash
   npm init playwright@latest
   ```

3. Delete the example test inside `tests/`.
4. Open `playwright.config` and set the API as the `baseURL` inside `use`:

   ```js
   use: {
     baseURL: 'https://api.practicesoftwaretesting.com',
   },
   ```

   Now you can write `request.get('/products')` instead of the full URL.

5. In the same file, look at `projects`. Remove `firefox` and `webkit` and keep only `chromium`. Otherwise every test runs three times or do what I did in the video and write: npx playwright test --project=chromium

6. Make a file `ANSWERS.md` and commit everything: `Set up Playwright`.

> **Good to know:** Toolshop is a **shared** website. Other students and testers use it too. Don't make users with your real name or email. To log in, use the demo customer: `customer@practicesoftwaretesting.com` with password `welcome01`.

### How to work

- **Small steps.** Write one test, run it with `npx playwright test`, see it pass. Then write the next one.
- **See it fail.** Change the expected value once and check that the test really fails. A test that never fails tests nothing.
- **Commit every step.** For example: `Add test for GET /products` or `Add login test`.
- **Answer every question** marked **Question:** in `ANSWERS.md`.

| Level       | File                         |
| ----------- | ---------------------------- |
| Easy        | `tests/products.api.spec.js` |
| Medium      | `tests/login.api.spec.js`    |
| Challenging | `tests/cart.api.spec.js`     |

(Use `.ts` instead of `.js` if you chose TypeScript.)

---

## Easy

### Exercise 1: Explore the API

Before you test something, you must know how it works.

1. Open the [API docs](https://api.practicesoftwaretesting.com/api/documentation).
2. Find the endpoint that gives a list of products. Open it in your browser: [api.practicesoftwaretesting.com/products](https://api.practicesoftwaretesting.com/products).
3. Look at the JSON. Where is the list of products? Which fields does one product have?
4. Open the [website](https://practicesoftwaretesting.com/). Open the **Network** tab in DevTools and reload the page. Find the request to `/products`.

> **Good to know:** The method of that request is `QUERY`, not `GET`. `QUERY` is a new method for reading data, where the filters go in the body. The website filters on price and leaves out rental products, so it shows fewer products in total than `GET /products`. In your tests you use `GET`.

**Question:** Write down the URL of the products endpoint and three fields that every product has.

**Question:** The website and the API show the same products. Why?

### Exercise 2: Your first API tests

Make the file `tests/products.api.spec.js`:

```js
import { test, expect } from "@playwright/test";

test("GET /products returns status 200", async ({ request }) => {
  const res = await request.get("/products");
  expect(res.status()).toBe(200);
});
```

Run it with `npx playwright test`.

> **Good to know:** `request` is a **fixture**: Playwright gives it to your test. It sends HTTP requests without opening a browser.

Now add your own tests:

1. Test that the response is JSON.
   > **Hint:** `res.headers()['content-type']` gives you the content type. Use `toContain('application/json')`.
2. Test that `data` in the JSON is an array and that it is not empty.
   > **Hint:** `const body = await res.json();`
3. Test that the first product has a `name` and a `price`.

**Question:** Run `npx playwright show-report`. What do you see? How can this report help you when a test fails?

### Exercise 3: One product

1. Get the list of products. Take the `id` of the first product.
2. Call `GET /products/{id}` with that id.
3. Test that you get the **same** `name` as in the list.

Then add one test of your own: call `GET /products/does-not-exist`. First look at which status code you get. Then write a test for it.

**Question:** Which status code did you get for the product that does not exist? Is this the code you expected? Why?

---

## Medium

### Exercise 4: Logging in

The API has a login endpoint: `POST /users/login`. It needs a JSON body with `email` and `password`. Put these tests in `tests/login.api.spec.js`.

1. Log in with the demo customer. Test the status code, and test that the response has an `access_token`.
2. Log in with a **wrong** password. First find out which status code the API gives. Then write the test.
3. Use the `access_token` to call `GET /users/me`. Send it as a header: `Authorization: Bearer <token>`. Test that you get the customer's email back.
4. Call `GET /users/me` **without** a token. Which status code do you get? Write a test for it.

> **Be careful:** After 3 wrong passwords in a row, the API **locks** an account (status `423`). Then even the right password doesn't work. The whole class uses the same demo customer, so don't run the wrong password test again and again. A good login sets the count back to zero, so run the whole file: `npx playwright test login`. Do you get `423`? Then the account is locked. Write that down in `ANSWERS.md` and continue with the next exercise.

> **Hint:** Send a body with `request.post('/users/login', { data: { email, password } })`. Send a header with `request.get('/users/me', { headers: { Authorization: 'Bearer ' + token } })`.

**Question:** Why is it important to test the **wrong** password and the **missing** token too, not only the happy path?

### Exercise 5: Pages of products

The products endpoint does not give all products at once. It gives them in **pages**.

1. Look at the JSON of `/products` again. Find the fields that tell you about the pages.
2. Call `/products?page=2`. Test that `current_page` is `2`.
3. Test that page 1 and page 2 give **different** products.

> **Hint:** You can also write `request.get('/products', { params: { page: 2 } })`.

**Question:** Why does an API split a long list into pages?

---

## Challenging (optional)

Only try this when your Easy exercises work.

### Exercise 6: Fill a shopping cart

Now you **chain** API calls: you take data from one response and use it in the next request. This is how a real user flow works, but without a browser.

The cart endpoints don't need a login. Put these tests in `tests/cart.api.spec.js`.

1. Create a new cart with `POST /carts`. Check the status code (find it out first) and save the `id` from the response.
2. Get the products with `GET /products`. Save the `id` of the first product.
3. Add that product to your cart: `POST /carts/{cartId}` with the body `{ product_id, quantity: 2 }`.
4. Get the cart with `GET /carts/{cartId}`. Test that `cart_items` has one item, with the right `product_id` and `quantity` `2`.
5. Then add one check of your own. For example: test that the product name in the cart is the same as in the product list, or try `quantity: 0` or a product id that does not exist.

> **Do you get a `404` in step 5?** Then you don't see the real error. The API only sends its error as JSON when you ask for it. Without that, it redirects you to its home page, and that page gives `404`. Add this header to your request:
>
> ```js
> const res = await request.post(`/carts/${cartId}`, {
>   data: { product_id, quantity: 0 },
>   headers: { Accept: "application/json" },
> });
> ```

> **Hint:** Look up the cart endpoints in the [API docs](https://api.practicesoftwaretesting.com/api/documentation) under **Cart**.

> **Good to know:** All steps are in **one** test. Every test should create its own data, so it does not depend on another test.

**Question:** Why do you get the product id from the API first, instead of writing the id directly in your test?

**Question:** What did your own check (step 5) show? Did the API behave as you expected?

---

## Cheat sheet

```js
// GET
const res = await request.get("/products");
const res = await request.get("/products", { params: { page: 2 } });

// POST with a JSON body
const res = await request.post("/users/login", { data: { email, password } });

// With a header
const res = await request.get("/users/me", {
  headers: { Authorization: "Bearer " + token },
});

// Check the response
res.status(); // 200
res.headers(); // all headers
const body = await res.json(); // the JSON
expect(res.ok()).toBeTruthy(); // status 200–299
```

---

## Additional reading

### Watch and read first

- [Playwright API testing](https://playwright.dev/docs/api-testing): how to send requests with Playwright.

### Read for the exercises

- [Toolshop API docs](https://api.practicesoftwaretesting.com/api/documentation): all endpoints and what they return. Useful for Exercise 1, 3, 4, 5 and 6.
- [APIRequestContext](https://playwright.dev/docs/api/class-apirequestcontext): all options for `request.get` and `request.post`. Useful for Exercise 4, 5 and 6.

---

## What to hand in

Push your work to your `week15/playwright` branch on GitHub.

- [ ] Your tests in `tests/`
- [ ] `ANSWERS.md` with an answer to every **Question:**
- [ ] A commit history with small, clear steps

You don't have to finish everything. Easy is the minimum. If you get stuck, write down what you tried and where it broke. An honest "I got stuck here" is worth more than a copied solution.
