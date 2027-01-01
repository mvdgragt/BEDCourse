# Week 9 – MongoDB and Mongoose answers

I did all nine exercises and the bonus. The comparison for exercise 9 is in [COMPARISON.md](COMPARISON.md).

**How I tested:** I did not use Insomnia. I wrote 16 automatic tests that send real requests to the server, with the success cases and the error cases. They use their own database, `library_test`, so they don't change the library. All results below are from 1 January 2027, with MongoDB 9.0 and Mongoose 9.

```bash
cp .env.example .env
npm install
docker compose up -d
npm run seed   # careful: this first deletes all books, authors, members and loans
npm run dev
npm test       # in a second terminal
```

---

## Easy (exercises 1–3)

| Request | Status |
|---|---|
| `POST /books` with a good book | `201` |
| `GET /books/:id` with an id that doesn't exist | `404`, `Book not found` |
| `GET /books/abc` | `400` |
| The database is not running | The server prints "Could not connect to MongoDB. Is Docker running, and is MONGO_URI set in .env?" |

`/books/abc` surprised me. `abc` can't be a MongoDB id, so Mongoose throws a `CastError` before it looks for the book. Without extra code that gave a `500`. It is a mistake of the visitor and not of the server, so I give a `400`.

`{ new: true }` from the video works, but Mongoose 9 prints a warning that it is deprecated. I use `returnDocument: "after"`, which does the same.

I put `dotenv` in the normal dependencies and not in the dev dependencies. `db.js` needs it every time the server starts. With `npm ci --omit=dev`, like on a real server, it was missing and the app crashed.

---

## Exercise 4: Schema validation

**The biggest trap is `PUT`.** Mongoose checks the rules with `save()`, but not with `findByIdAndUpdate()`. In my first version this request gave `200`, and the book was really saved like that:

```json
{ "title": "", "genre": "cooking", "publishedYear": 99999 }
```

With the option `runValidators: true` it gives `400`.

**Compare: In Postgres these were `NOT NULL`, `CHECK` and a `CASE`/whitelist. Which felt easier here?**

Mongoose was easier to write. All the rules are in one place, next to the field, with my own error messages. In Postgres I had to write the rules in SQL and then turn the database errors into messages myself.

But Postgres is safer. There the rules are in the database, so nobody can go around them. Here they are only in my Node code. I added a book with `genre: "cooking"` and no title directly in the MongoDB shell, and it was accepted.

---

## Exercise 5: Filter, sort and pages

With the 9 books from `seed.js`, `/books?page=2&limit=5` gives 4 books and `total: 9`. Strange values, like `page=0` or `limit=1000`, give `400`. I only allow sorting by `title`, `genre` and `publishedYear`. A minus sign turns the order around: `sort=-publishedYear`.

I always sort by `_id` too. Otherwise two books with the same year could change places, and then a book can be on two pages.

---

## Exercise 6: Authors as references

**Compare: this is the one-to-many from before, but with `populate()` instead of `JOIN`.**

`populate()` is less code. But a `JOIN` is one query in the database, and `populate()` sends a second query to get the authors. And MongoDB doesn't check that the author exists. I do that in the route, and give `404` if the author is not there.

---

## Exercise 7: Borrowing books

**Think about it: MongoDB won't stop you saving a `book` id that doesn't exist. Whose job is that now?**

It is the job of my code. `POST /loans` first checks that the book and the member exist.

But my code can't do everything. When I deleted a book that was borrowed, its loan stayed, and `GET /members/:id/loans` gave `"book": null`. In Postgres a foreign key would have stopped the delete.

**Two people at the same moment:** first looking for an open loan and then saving is not enough, because two requests can both look before one of them saves. So `Loan.js` also has a unique index that allows one open loan per book. I sent 10 requests at the same time: 1 got `201`, and 9 got `409`.

---

## Exercise 8: Statistics

`/stats/genres` with the books from `seed.js`: fantasy 3, dystopian 2, and the other four genres 1. In `/stats/top-authors`, J.K. Rowling is first with 2 books.

**Compare: this is `COUNT(*) ... GROUP BY` from the SQL weeks.**

| SQL | Pipeline |
|---|---|
| `GROUP BY genre` | `$group: { _id: "$genre" }` |
| `COUNT(*)` | `count: { $sum: 1 }` |
| `ORDER BY` | `$sort` |
| `LIMIT 5` | `$limit: 5` |
| `JOIN authors` | `$lookup` |

SQL is shorter and easier to read for me. The pipeline is a list of steps, and the order matters. That is useful when I look for a mistake, because I can remove the last steps and see what comes out.

---

## Exercise 9: Embedding

- **Easier:** the loans of one member. It is one `findById`, without `populate()`. When I deleted the book, the title was still there, because it is a copy.
- **Harder:** all books that are borrowed now. The loans are spread over all members, so I need `$unwind`.
- **Also harder:** protecting the data. I sent 10 requests at the same time for the same book, and 5 of them got `201`. So one book was lent 5 times. The unique index from exercise 7 doesn't help, because the embedded loans are not in that collection. I left it like this, because this version is only an experiment.

---

## Bonus: a small frontend

![The frontend](screenshots/frontend.png)

The page in `public/` shows the books and can add one. A wrong genre shows the error message from the API. The page only talks to the API, so it doesn't know which database is behind it.

The data is also in mongo-express:

![mongo-express](screenshots/mongo-express.png)
