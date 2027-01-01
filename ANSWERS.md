# Answers

## Skill 1: Understand the ORM

**1. What does the "translator" translate?**
Sequelize translates JavaScript into SQL, and the answer from Postgres back into JavaScript objects. I write `Book.findAll()`, Sequelize sends a `SELECT`, and I get an array of book objects. This helps because my code can stay in one language, and because Sequelize escapes the values, which protects me from SQL injection.

**2. What does ORM stand for?**
Object-Relational Mapping. The "object" part is the JavaScript side: models like `Book`, and the objects I get back. The "relational" part is the database side: tables, rows, columns and foreign keys. The "mapping" connects them: a model is a table, an object is a row, and a property is a column.

**3. The SQL behind the methods**

```sql
-- Book.findAll()
SELECT id, title, genre, published_year, author_id FROM books;

-- Book.findByPk(3)
SELECT id, title, genre, published_year, author_id FROM books WHERE id = 3;
```

Sequelize names every column instead of using `*`, because it only asks for the columns in the model.

**4. The options in `new Sequelize(...)`**

- `host`: the computer where the database runs. For me it is `localhost`, because Docker opens the port on my own laptop.
- `port`: the port Postgres listens on. One computer can run several databases, so the host alone is not enough.
- `dialect`: which kind of database it is, here `postgres`. Every database has slightly different SQL, so the translator needs to know which one to "speak".
- `logging`: what to do with the generated SQL. `console.log` prints it, which is good for learning and debugging. `false` keeps the terminal quiet.

**5. `sync()` and `sync({ force: true })`**
`sequelize.sync()` creates the tables for my models if they don't exist yet. It doesn't change tables that already exist. `sync({ force: true })` first **drops** the tables and then creates them again, so they are empty. On a database with real data, everything in those tables is gone, and without a backup you can't get it back.

This project doesn't use `sync()`, because `init.sql` already creates the tables.

**6. When is plain SQL better?**
For complicated reports, for example "the three most borrowed genres per month". That needs several JOINs, a `GROUP BY` and maybe a window function. In Sequelize this becomes long and hard to read, while in SQL I can see exactly what happens and make it fast. I can still run it through Sequelize with `sequelize.query()`.

## Skill 4: Why does the loan date belong in `loans`?

Because the date doesn't describe the book or the member. It describes one moment when this member borrowed this book.

If `loan_date` was in `books`, each book could only remember one loan, and the next loan would overwrite the old date. If it was in `members`, each member could only have one date, even with three borrowed books. In `loans` every loan has its own row, so we keep the whole history. It is the same as `starttime` in `cd.bookings`: it belongs to the booking, not to the member or the facility.

## Bonus: what happens with an invalid year?

`POST /books` with `"published_year": 1200` returns `400` and `published_year must be 1450 or later`. Sequelize checks the rule before it sends any SQL, so Postgres never sees the book. The rule only exists in my model: if somebody adds a book in pgAdmin, it isn't checked. For that I would need a `CHECK` constraint in the table.

## How I tested

I did all the skills and all four bonus tasks. I did not use Insomnia, so there are no screenshots. I wrote 21 automatic tests that send real requests to the server, with the success cases and the error cases. They make their own database, `library_test`, so they don't change the library. All results are from 1 January 2027.

```bash
docker compose up -d
npm test
```

| Route | Works | Error cases |
| --- | --- | --- |
| `GET /books` | `200`, 12 books with the author's name | `page=0` gives `400` |
| `GET /books/:id` | `200` | `404` for id 9999, `400` for `abc` |
| `POST /books` | `201` | `400` for bad data, `404` for an author that doesn't exist |
| `PUT /books/:id` | `200` | `404`, and `400` for bad data |
| `DELETE /books/:id` | `200` | `404`, and `409` when the book has loans |
| `GET /authors/:id/books` | `200`, also for an author without books | `404` |
| `POST /loans` | `201` | `409` when the book is already borrowed, `404` for a member or book that doesn't exist, `400` without data |
| `GET /members/:id/loans` | `200` | `404` |
| `GET /loans/active` | `200`, 2 loans | |

I also sent 10 requests for the same book at the same moment. 1 got `201` and 9 got `409`. The unique index in `init.sql` does that.

## What surprised me

**An id that is not a number.** `Book.findByPk("abc")` doesn't give `null`. Postgres throws an error: `invalid input syntax for type integer: "abc"`. Without extra code that becomes a `500`. It is a mistake in the request, so I give a `400`.

**`sync()` can add a rule that I don't want.** With the relationship from the assignment (`through: Loan`), I let `sync()` create the `loans` table in an empty test database. Sequelize also made a unique rule on `member_id` and `book_id` together. Then a member can borrow a book only **once in their life**, even after returning it. With `through: { model: Loan, unique: false }` I tell Sequelize not to do that. In my project `init.sql` makes the tables, so there the rule was never added.
