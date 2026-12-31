# Week 13 – React frontend answers

All results come from real tests on 31 December 2026. Three things are different from the assignment:

- **My API is JavaScript.** So the assignment's `src/schemas.ts` is `schemas/book.js` in my project, `bookSchema` is `BookInputSchema`, and I didn't need `@types/cors`.
- **My API missed some parts.** Before I started with React, I added `GET /authors`, `GET /stats`, `PATCH /books/:id`, the answer with `{ page, limit, total, data }`, and Zod messages per field.
- **I used a test database and a stand-in for Sentry.** The stand-in is a small local server that writes down every error it receives. I sent my API requests with `curl` instead of Postman.

---

## Exercise 1: Create the client with Vite

**Question: Why are there two `package.json` files? What would go wrong if you installed React in the API's `package.json`?**

The API and the client are two separate programs. The API runs in Node.js on a server, and the client runs in the browser of the user. They need different packages, have their own `npm run dev`, and can be put online in different places.

If I installed React in the API's `package.json`, the server would download packages that it never uses. The client could even seem to work on my computer, because Node also looks for packages in the folders above `client`. But it would break as soon as someone installs only the `client` folder, because its own `package.json` doesn't mention React.

**Question: What does Vite do while you run `npm run dev`? What happens when you change a text and save?**

Vite starts a small web server on port 5173. It turns my TypeScript and JSX into JavaScript that the browser understands, and it watches my files.

I clicked the counter to 2, changed the heading in `App.tsx` and saved. The new heading was there right away, the page did not reload, and the counter was still 2. This is called hot module replacement (HMR): Vite only replaces the code that changed.

`client/node_modules` is ignored by Git. Vite's own `.gitignore` does this.

---

## Exercise 2: Fetch the books and fix CORS

![CORS error](screenshots/ex2-cors-error.png)

The list of books is in `response.data.data`. `response.data` is the whole answer: `page`, `limit`, `total` and `data`. So the total is in `response.data.total`, and the name of the author is in `Author.name` inside each book.

**Question: What is CORS, and why did the browser block the request? Why did it work in Postman?**

CORS is a safety rule in the browser. A page may only read an answer from another origin if that server says it is OK. An origin is the protocol, the address and the port together, so `localhost:5173` and `localhost:3000` are two different origins.

My API did not send the header `Access-Control-Allow-Origin`, so the browser blocked the answer. The screenshot also shows `200 (OK)`: the API did answer, but the browser did not let my code see it.

Postman and `curl` are not browsers, so they don't have this rule. The rule protects users against websites that secretly read data from other sites.

**Question: Why `origin: "http://localhost:5173"` and not every origin? What changes when the frontend is online?**

Then only my own page can read the answers in a browser. I also sent a request that pretended to come from `http://evil.example`. The API still answered with the header for `http://localhost:5173`. A browser on the other site would see that this doesn't match, and block it. So CORS is not a login: everyone can still use the API without a browser.

When the frontend is online, the origin must be the real address, for example `https://my-library.com`. It is best to put it in `.env`, so it can be different on my computer and online.

---

## Exercise 3: Show the books on the page

I added "Emil of Lönneberga" with `curl` and refreshed the page. The total went from 12 to 13:

![Books and authors](screenshots/ex3-books.png)

**Question: Why does React need a `key`? Why is `book.id` better than the index?**

With the key, React knows which item is which when the list changes. Then it only changes what is different.

The index is only a position. If I delete the first book, the second book gets index 0, and React thinks it is still the same item. Then things that belong to a row, such as text in an open edit form, can end up at the wrong book. The `id` always belongs to the same book.

**Question: What do `useState` and `useEffect` do? What happens without the `[]`?**

`useState` remembers a value, for example the list of books. When I call `setBooks`, React draws the page again with the new list.

`useEffect` runs code after React has drawn the page. I use it to get the books. The empty array `[]` means: only do this when the component starts.

Without `[]`, the effect runs after every render. The effect gets the books, `setBooks` causes a new render, and that starts the effect again. I tried it, and my page sent **about 2,700 requests in 3 seconds**. Many of them failed with a network error.

---

## Exercise 4: Add a book with POST

![Errors in the form](screenshots/ex4-form-errors.png)

With an empty title, the year 2050 and no author, the form showed three messages and sent no request. A good form sent `POST /books`, got `201`, and the book was on the page without refreshing. It was still there after a refresh.

An empty year is a special case: `z.coerce.number()` changes an empty text into `0`. The example schema only has a maximum, so it would accept that. That is why I also copied the minimum of 1450 from my API.

When I used `setBooks([...books, response.data])`, the list showed "Ronia by (1973)". The author was missing, because `POST` sends back the book without the author. After a refresh the name would be there, so I fetch the list again instead.

**Question: What does `event.preventDefault()` do? What happens without it?**

It stops the normal behaviour of a form, which is to load a new page with the form values.

Without it, the page reloaded and the address became `http://localhost:5173/?title=Karlsson+on+the+Roof&genre=children&published_year=1973&author_id=3`. The book was saved in my test, but that is luck: the page was already reloading while the request was being sent.

**Question: Why does the dropdown use the author's `id` and not the name? What could go wrong if the user typed the `author_id`?**

The database links a book to an author with `author_id`. A name is not safe for that, because two authors can have the same name.

Users don't know the ids. If they typed one, they could choose an author that doesn't exist, and then the API says no. It is worse if they type the id of another author: the API accepts it, and the book has the wrong author without any error.

**Question: Your rules live in two places. What could go wrong, and how could you keep them in one place?**

If the API becomes stricter and the client doesn't, the form says that everything is fine, but the API answers `400`. If the client is stricter than the API, users can't save books that are allowed.

I could put the schema in a shared folder or package that both projects import. The numbers need some care, because the form has strings and the API gets real numbers. Another way is to let the API publish its rules, and make the client's schema from that.

---

## Exercise 5: Delete a book with DELETE

After "Cancel" nothing was sent. After "OK" the book was gone from the page and from the database. I also had to lower the total with 1, because `filter` only changes the list.

**Question: What does `books.filter((book) => book.id !== id)` do? Why a new array?**

1. `filter` looks at every book, one by one.
2. For each book it asks: is this `id` different from the one I deleted?
3. If yes, the book goes into a new array. If no, it is left out.
4. The result is a new list with all books except the deleted one.

React compares the old state with the new state. If I remove a book from the old array, it is still the same array, so React thinks that nothing changed and may not draw the page again.

**Question: What happened when you deleted a book with a loan, and why? What should the user see?**

The book was not deleted. The loan has a foreign key to the book, so Postgres refuses to delete it. Otherwise there would be a loan for a book that doesn't exist.

| Where | What I saw |
|---|---|
| **Page** | Nothing. The book just stayed in the list. |
| **Browser console** | `409 (Conflict)` and an uncaught `AxiosError` |
| **API terminal** | Nothing |
| **Sentry** | Nothing |

My API answers `409` and not `500`, because this is not a bug in the code. That is also why it doesn't go to Sentry.

The user should see a clear message, for example "This book can't be deleted, because it has been borrowed." I added that in Exercise 8.

---

## Exercise 6: Edit a book with PUT

I tested the new route with `curl` first:

| Request | Answer |
|---|---|
| `PUT /books/14` with all fields | `200` and the updated book |
| `PUT /books/14` without `genre` | `400`, with a message for `genre` |
| `PUT /books/999` | `404`, "Book not found" |

![A book in edit mode](screenshots/ex6-edit-mode.png)

Then I tested the whole flow in the browser. I added "Mio, My Son", clicked Cancel once, changed the year to 1954, refreshed the page and deleted the book. Every step worked.

**Question: What is the difference between `PUT` and `PATCH`? What if the client forgets `genre`?**

`PUT` replaces the whole book, so it needs every field. `PATCH` only changes the fields that you send.

- **`PUT` without `genre`:** my API answers `400` and changes nothing.
- **`PATCH` without `genre`:** this is fine. I sent only a new title, and the genre stayed "fantasy".

**Question: Why does the edit form fit `PUT` better? Which button would fit `PATCH`?**

The form always has all four fields and sends them all, so it really is a new version of the whole book. It can also use the same schema as the form for a new book.

`PATCH` fits a button that changes one thing, for example a "Change genre" menu next to a book, or "Mark as returned" on a loan.

---

## Exercise 7: Clean up your API calls

Vite's own `.gitignore` did **not** ignore `.env`. In my project the `.gitignore` in the root already did, but I also added it to the one in `client`.

**Question: Why is it OK to put the API address in `VITE_API_URL`, but never your database password?**

Vite puts the value in the JavaScript that every visitor downloads. The API address is not a secret: everyone can already see it in the Network tab. With the database password, anyone could read it and try to log in to the database. Only the API needs the password, so it stays in the API's `.env`.

**Question: Why check data from your own API? What is the difference between a type and a Zod schema at runtime?**

The API can change, or have a bug, while the client still expects the old answer. I renamed `title` to `name` in the API to test it:

| | What happened |
|---|---|
| **With Zod** | A `ZodError` in `getBooks`, right where the data comes in. The page showed 0 books. |
| **Without Zod** | No error at all. The page showed "by J.R.R. Tolkien (1937)", with no title. |

A TypeScript type only exists while I write and build the code. It is gone in the browser, so it can't check anything there. A Zod schema is real JavaScript, so it checks the real data while the page runs.

---

## Exercise 8: Loading, errors and Zod messages

For this screenshot I skipped `safeParse` and sent the year as text. Both messages come from the API:

![Messages from the API](screenshots/ex8-api-errors.png)

| Test | What the user sees |
|---|---|
| Slow API | "Loading…" |
| Clicking Delete twice | All buttons are off, and only one `DELETE` was sent |
| Book with a loan (`409`) | "This book can't be deleted, because it has been borrowed." |
| Book already deleted somewhere else (`404`) | "This book or author doesn't exist anymore. The list is up to date again." |
| Database stopped (`500`) | "Something went wrong in the library. Try again later." |
| API stopped | "Can't reach the library. Is the API running?" |

The stopped database was the only test that sent an error to my Sentry stand-in. That is correct, because it is the only one that is a real problem in the API.

**Question: Why should the frontend check the input too? Why is only the frontend never enough?**

The check in the frontend is for the user. The message comes right away, next to the field, without a request.

It is never enough, because anyone can skip the page and send a request with Postman or `curl`, or change the JavaScript in their own browser. The API is the last check before the database, so it must always check everything.

---

## Exercise 9: Search, filter and pages

![Filter and sort](screenshots/ex9-filters.png)

**Question: What was wrong with `GET /books`, and why didn't you notice it before?**

My problem was a bit different from the one in the assignment. In my route, `search` and `page` worked, but `genre`, `sort` and `limit` were ignored:

| Request | Before | After |
|---|---|---|
| `?genre=horror&limit=5` | all 14 books | 1 book, Frankenstein |
| `?sort=title` | same order as always | 1984, Animal Farm, Dune, … |
| `?search=ring&limit=5` | `limit: 10` | `limit: 5` |

I didn't notice it because the API gave no error. It answered `200` with a normal list of books, and that looks fine if you only check the status. A tool shows you that a request works, but not that the answer is right. You have to compare the answer with the question, and automatic tests can do that every time. Now a wrong value, such as `?sort=password`, gives a `400`.

**Question: Why is it better to filter and paginate in the database?**

With 14 books you don't see a difference. With 100,000 books, every visitor would have to download all of them to see 5. The database is made for searching, can use indexes, and only sends the rows that are needed. The list is also newer, because every page is fetched again.

Two details I had to think about:

- **Sorting needs a second rule.** Two books are from 1954. I also sort by `id`, so a book can't show up on two pages.
- **Deleting the last book on the last page** would leave an empty page. My client then goes back one page.

**SonarQube:** the fixed route had 0 issues, but the first scan with the client found **15 issues in my React code**, and the quality gate failed. Most were small: spaces between a label and its input, and props that were not read-only. It also said that `FormEvent`, which the assignment uses, is deprecated in the new React types, so I use `SubmitEvent`. After my fixes there are 0 issues and the gate is green, with 91.4% coverage. The client has no automatic tests yet, so I left it out of the coverage number.
