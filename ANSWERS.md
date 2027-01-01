# Week 15 – Playwright answers

I did all the exercises, also the optional cart exercise. I chose JavaScript. There are 14 tests, and all of them pass. I also changed the expected value in every test once, to check that it really fails.

All results below are from 1 January 2027. Toolshop is a shared website, so the products can be different on another day.

Run the tests with `npm install` and then `npx playwright test`.

---

## Exercise 1: Explore the API

**Question: Write down the URL of the products endpoint and three fields that every product has.**

`https://api.practicesoftwaretesting.com/products`

Three fields are `id`, `name` and `price`. The list of products is in `data`. The other fields next to it, like `current_page` and `total`, are about the pages.

**Question: The website and the API show the same products. Why?**

The website has no products of its own. When the page loads, it asks the API for them and shows the answer. In the Network tab I saw the request to `/products`, and the 9 names in the answer were the same as on the page.

Two things surprised me:

- The method of that request is `QUERY` and not `GET`. `QUERY` is a new method for reading data, where you can send the filters in the body.
- The website sends filters with it: a price from 1 to 100, and no rental products. So the website has 45 products in total, and `GET /products` has 50. The first page was the same in both.

---

## Exercise 2: Your first API tests

**Question: Run `npx playwright show-report`. What do you see? How can this report help you when a test fails?**

![Report with all tests passed](screenshots/report-all-passed.png)

I see a web page with all my tests, sorted by file. For every test it shows if it passed and how long it took. At the top I can show only the failed tests.

When I click on a failed test, I see the line where it stopped, what I expected and what I got:

![Report with a failed test](screenshots/report-failed-test.png)

This is a real mistake I made in Exercise 6. I expected `422`, but got `404`. The report doesn't tell me *why*, but I knew exactly where to look.

---

## Exercise 3: One product

**Question: Which status code did you get for the product that does not exist? Is this the code you expected? Why?**

I got `404`, with the message "Requested item not found". I expected that, because `404` means "not found". The request itself was fine, but there is no product with that id. A `200` with an empty answer would be confusing, and a `500` would mean that the server broke.

---

## Exercise 4: Logging in

| Request | Status code |
|---|---|
| Right password | `200`, with an `access_token` |
| Wrong password | `401` |
| `/users/me` with the token | `200`, with the email of the customer |
| `/users/me` without a token | `401` |

**Question: Why is it important to test the wrong password and the missing token too, not only the happy path?**

The happy path only shows that the door opens for the right person. It doesn't show that the door stays closed for everybody else. If the API accepted every password, my first test would still pass, and nobody would notice that every account is open.

**Be careful with the wrong password test.** The API docs say that an account is locked after too many failed logins (`423`). I tried it with a test user with a fake name: after 3 wrong passwords in a row, even the right password gave `423`. A good login before that sets the count back to zero. Everybody uses the same demo customer, so I didn't try it there, and I don't run only the wrong password test many times in a row.

---

## Exercise 5: Pages of products

The fields about the pages are `current_page`, `from`, `to`, `per_page`, `last_page` and `total`. There are 50 products on 6 pages, with at most 9 products on a page.

**Question: Why does an API split a long list into pages?**

To keep the answer small and fast. With 50 products it doesn't matter much, but a big shop can have 100,000. Then the database must read all of them, the answer is very big, and a phone has to download it, while the user only looks at the first few. With pages you only get what you need now.

---

## Exercise 6: Fill a shopping cart

Creating a cart gives `201`, and adding a product gives `200`.

**Question: Why do you get the product id from the API first, instead of writing the id directly in your test?**

The id is a long code like `01MB8W86N30PY2PN2V3PQ0TQXH`. The website is shared, so a product can be deleted or get a new id. Then my test would fail, although the cart works fine. When I ask the API first, I always have an id that exists now.

**Question: What did your own check (step 5) show? Did the API behave as you expected?**

I tried to add a product with `quantity: 0`. I expected an error, and the cart should stay empty. In the end that is what happens: the API gives `422` with "The quantity field must be at least 1.", and the cart stays empty.

But first my test got a `404`, and that confused me. I found out that the API only sends this error as JSON when I ask for JSON, with the header `Accept: application/json`. Playwright doesn't send that by default. Without it, the API sends a `302` to its home page. Playwright follows it, and the home page gives `404`. I added the header to the test, and now it gets the real error. A product id that doesn't exist gives the same problem.
