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
