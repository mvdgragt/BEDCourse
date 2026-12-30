# Week 10 – Sequelize: From SQL Queries to Models

**Video:** [Sequelize with Postgres and Node.js](https://www.youtube.com/watch?v=11zy9iJV4Kk)

The last three weeks you wrote JOINs and subqueries by hand. This week you will let **Sequelize** write the SQL for you, and you will check that it writes the same SQL you would have written yourself.

You will not start from scratch. You will take your **library project** (Express + Postgres in Docker + `pg`) and move it over to Sequelize, step by step.

---

## Run this project

```bash
cp .env.example .env      # then change the values if you need to
npm install
docker compose up -d      # Postgres + pgAdmin, init.sql creates and fills the tables
npm run dev               # http://localhost:3000/books
```

- **Port 5432 already in use?** Change `DB_PORT` in `.env`, for example to `5434`.
- **pgAdmin** runs on http://localhost:5050. Log in with the email and password from `.env`. Add a server with host `postgres` and port `5432`, because pgAdmin runs inside Docker.
- **Start again with fresh data:** `docker compose down -v` and then `docker compose up -d`. Careful: `-v` deletes everything in this project's database and your pgAdmin settings.

| Route                    | What it does                                                    |
| ------------------------ | --------------------------------------------------------------- |
| `GET /books`             | All books with their author's name (`?search=ring`, `?page=2`)   |
| `GET /books/:id`         | One book                                                        |
| `POST /books`            | Add a book (`title`, `genre`, `published_year`, `author_id`)    |
| `PUT /books/:id`         | Change the fields you send                                      |
| `DELETE /books/:id`      | Delete a book                                                   |
| `GET /authors/:id/books` | An author with all their books                                  |
| `POST /loans`            | A member borrows a book (`member_id`, `book_id`)                |
| `GET /members/:id/loans` | A member with all their loans and the books                     |
| `GET /loans/active`      | Loans that are not returned yet                                 |

---

## Learning goals

After this assignment you can:

- Explain what an ORM is and when it helps (and when it doesn't)
- Connect an Express app to Postgres with Sequelize
- Define models and use them for CRUD (create, read, update, delete)
- Build one-to-many and many-to-many relationships with Sequelize
- Read the SQL that Sequelize generates and compare it to your own JOINs

---

## Before you start

1. Create a new branch: `week10/Sequelize`
2. Make sure your library project runs and your Postgres container is up
3. Watch the video once without coding, then once while coding along

> **Tip:** In the video, the app crashes at first because of a missing `.js` at the end of an import. When you use ES modules (`import ... from`), local imports need the file extension: `import sequelize from './sequelize.js'`.

---

## Skill 1: Understand the ORM

Answer these in `ANSWERS.md`, in your own words. Full sentences, please. Explain the _why_, not only the _what_.

1. The video calls Sequelize a "translator". What does it translate, and from what into what?
2. What does ORM stand for? What is the "object" and what is the "relational" part?
3. Write the SQL that `Book.findAll()` runs. Then write the SQL for `Book.findByPk(3)`.
4. In `new Sequelize(...)`, what does each of these do: `host`, `port`, `dialect`, `logging`?
5. What does `sequelize.sync()` do? What would `sequelize.sync({ force: true })` do, and why should you **never** use it on a database with real data?
6. Name one situation where writing plain SQL is better than using an ORM.

---

## Skill 2: Connect with Sequelize

1. Install Sequelize:

   ```bash
   npm install sequelize
   ```

   (You already have `pg` from your library project. Sequelize uses it under the hood.)

2. Create `sequelize.js` and connect using your `.env` variables (`DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`). Never hard-code your password.
3. In `index.js`, write a `testDatabaseConnection()` function that:
   - calls `sequelize.authenticate()`
   - logs `Database connection established successfully` if it works
   - logs `Unable to connect to the database:` plus the error if it fails
4. Remove the old `pg` `Pool` once everything works with Sequelize.

---

## Skill 3: The Book model and CRUD

1. Create `models/Book.js`. Your model must **match your existing `books` table**: same table name, same column names, same types.

   > `sync()` only creates tables that don't exist yet. It does **not** change a table that already exists. If your model doesn't match your table, you'll get errors, not a fixed table.

   Requirements:
   - `id`: integer, primary key, auto increment
   - `title`: string, not null
   - at least two more columns from your table (for example `year`, `isbn`, `page_count`)
   - `tableName` set to your table name
   - `timestamps: false`, unless your table has `createdAt`/`updatedAt` columns

2. Rewrite your book routes with Sequelize:

   | Route               | Sequelize method                          |
   | ------------------- | ----------------------------------------- |
   | `GET /books`        | `Book.findAll()`                          |
   | `GET /books/:id`    | `Book.findByPk()`                         |
   | `POST /books`       | `Book.create()`                           |
   | `PUT /books/:id`    | `findByPk()` + `save()` (or `update()`)   |
   | `DELETE /books/:id` | `findByPk()` + `destroy()`                |

3. Every route that uses an `:id` must return **404** with a clear message when the book doesn't exist. (The video only does this for the update route, so do it for all of them.)
4. Test every route in Insomnia (or Postman). Take a screenshot of each one working.

---

## Skill 4: Relationships (connect to last week!)

Last week you saw that `cd.bookings` connects members and facilities. Now you'll build the same kinds of relationships in your library with Sequelize.

### Part A: One-to-many (Author → Books)

One author can write many books. Each book has one author.

1. Create `models/Author.js` (at least `id` and `name`).
2. Make sure `books` has an `author_id` column.
3. Define the relationship in both directions:

   ```js
   Author.hasMany(Book, { foreignKey: 'author_id' });
   Book.belongsTo(Author, { foreignKey: 'author_id' });
   ```

4. Add these routes:
   - `GET /authors/:id/books`: an author with all their books
   - `GET /books`: update it so each book includes its author's name (use `include`)

### Part B: Many-to-many (Members ↔ Books, through Loans)

A member can borrow many books, and a book can be borrowed by many members. `loans` is the junction table, just like `cd.bookings`.

1. Create `models/Member.js` and `models/Loan.js`.
2. `Loan` needs at least: `id`, `member_id`, `book_id`, `loan_date`, `returned_at` (can be null).
3. Connect them:

   ```js
   Member.belongsToMany(Book, { through: Loan, foreignKey: 'member_id', otherKey: 'book_id' });
   Book.belongsToMany(Member, { through: Loan, foreignKey: 'book_id', otherKey: 'member_id' });
   ```

4. Add these routes:
   - `POST /loans`: a member borrows a book
   - `GET /members/:id/loans`: a member with all the books they have borrowed

In `ANSWERS.md`, answer: **why does the loan date belong in the `loans` table, and not in `books` or `members`?**

---

## Skill 5: Look under the hood

This is where last week and this week meet.

1. In `sequelize.js`, set `logging: console.log` temporarily.
2. Call `GET /authors/:id/books` and `GET /members/:id/loans`.
3. Copy the SQL that Sequelize prints in your terminal into `QUERIES.md`.
4. Under each one, write the JOIN query **you** would have written by hand last week.
5. Answer in `QUERIES.md`:
   - Does Sequelize use `INNER JOIN` or `LEFT OUTER JOIN` for `include`? Why do you think it chose that?
   - What is different between its SQL and yours? (Look at the aliases and the column names.)

Set `logging` back to `false` when you're done.

---

## Bonus (choose one or more)

- **Search:** `GET /books?search=ring` returns books whose title contains the search word, case-insensitive. Hint: `Op.iLike` from `sequelize`.
- **Only active loans:** `GET /loans/active` returns loans where `returned_at` is null, including the member's name and the book title.
- **Validation:** add a `validate` rule to the `Book` model (for example, `year` must be between 1450 and the current year). What happens when you `POST` a book with an invalid year?
- **Pagination:** `GET /books?page=2` returns 10 books per page. Hint: `limit` and `offset`.

---

## Additional reading

All Sequelize links point to the official documentation for **version 6**, the current stable version. If you search online, check that what you find is about v6, because older tutorials use syntax that no longer works.

### Read before you start (Skills 1–3)

- [Getting Started](https://sequelize.org/docs/v6/getting-started/): installing Sequelize, connecting, and testing the connection with `authenticate()`.
- [Model Basics](https://sequelize.org/docs/v6/core-concepts/model-basics/): defining models, data types, `tableName`, `timestamps`, and what `sync()`, `sync({ force: true })` and `sync({ alter: true })` do.
- [Model Querying – Basics](https://sequelize.org/docs/v6/core-concepts/model-querying-basics/): `create`, `findAll`, `update`, `destroy`, and how `where` works.
- [Model Querying – Finders](https://sequelize.org/docs/v6/core-concepts/model-querying-finders/): `findByPk`, `findOne` and `findAndCountAll`.

### Read for Skills 4 and 5

- [Associations](https://sequelize.org/docs/v6/core-concepts/assocs/): `hasMany`, `belongsTo` and `belongsToMany`, and why you define a relationship in both directions.
- [Eager Loading](https://sequelize.org/docs/v6/advanced-association-concepts/eager-loading/): how `include` works, which kind of JOIN it uses by default, and how to change that. This page helps with the Skill 5 questions.
- [Advanced M:N Associations](https://sequelize.org/docs/v6/advanced-association-concepts/advanced-many-to-many/): junction tables with extra columns, like `loan_date` in `loans`.

### Read for the bonus tasks

- [Operators](https://sequelize.org/docs/v6/core-concepts/model-querying-basics/#operators) (section on the Querying Basics page): `Op.iLike`, `Op.is`, `Op.between` and more.
- [Limits and Pagination](https://sequelize.org/docs/v6/core-concepts/model-querying-basics/#limits-and-pagination) (section on the Querying Basics page): `limit` and `offset`.
- [Validations & Constraints](https://sequelize.org/docs/v6/core-concepts/validations-and-constraints/): the difference between a validation (checked by Sequelize) and a constraint (checked by Postgres).

### Background

- [Raw Queries](https://sequelize.org/docs/v6/core-concepts/raw-queries/): how to run your own SQL through Sequelize when the ORM isn't the right tool. Useful for Skill 1, question 6.
- [Node.js: Mandatory file extensions](https://nodejs.org/api/esm.html#mandatory-file-extensions): why `import ... from './sequelize.js'` needs the `.js`.
- [PostgreSQL tutorial: Joins Between Tables](https://www.postgresql.org/docs/current/tutorial-join.html): a short refresher on JOINs from last week, before you compare them with Sequelize's SQL.

---

## What to hand in

Push your `week10/Sequelize` branch with:

- [ ] `sequelize.js` and a `models/` folder with `Book`, `Author`, `Member` and `Loan`
- [ ] `index.js` using Sequelize, with no `pg` `Pool` left
- [ ] `ANSWERS.md` with Skill 1 and the junction table question from Skill 4
- [ ] `QUERIES.md` with the generated SQL, your own SQL, and your comparison
- [ ] Screenshots of your Insomnia tests (in a `screenshots/` folder)

If you get stuck on something, write down what you tried and where it broke. An honest "I got stuck here" is worth more than a copied solution.
