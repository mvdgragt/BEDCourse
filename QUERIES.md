# Queries: Sequelize's SQL next to mine

I set `logging: console.log` in `sequelize.js` and called both routes with id 1. I only added line breaks to the SQL from Sequelize.

## 1. `GET /authors/1/books`

**Sequelize:**

```sql
SELECT "Author"."id", "Author"."name",
  "Books"."id" AS "Books.id",
  "Books"."title" AS "Books.title",
  "Books"."genre" AS "Books.genre",
  "Books"."published_year" AS "Books.published_year",
  "Books"."author_id" AS "Books.author_id"
FROM "authors" AS "Author"
LEFT OUTER JOIN "books" AS "Books" ON "Author"."id" = "Books"."author_id"
WHERE "Author"."id" = '1';
```

**Mine:**

```sql
SELECT a.name, b.title, b.published_year
FROM authors a
LEFT JOIN books b ON b.author_id = a.id
WHERE a.id = 1;
```

## 2. `GET /members/1/loans`

**Sequelize:**

```sql
SELECT "Member"."id", "Member"."name", "Member"."email",
  "Loans"."id" AS "Loans.id",
  "Loans"."member_id" AS "Loans.member_id",
  "Loans"."book_id" AS "Loans.book_id",
  "Loans"."loan_date" AS "Loans.loan_date",
  "Loans"."returned_at" AS "Loans.returned_at",
  "Loans->Book"."id" AS "Loans.Book.id",
  "Loans->Book"."title" AS "Loans.Book.title",
  "Loans->Book"."genre" AS "Loans.Book.genre",
  "Loans->Book"."published_year" AS "Loans.Book.published_year",
  "Loans->Book"."author_id" AS "Loans.Book.author_id"
FROM "members" AS "Member"
LEFT OUTER JOIN "loans" AS "Loans" ON "Member"."id" = "Loans"."member_id"
LEFT OUTER JOIN "books" AS "Loans->Book" ON "Loans"."book_id" = "Loans->Book"."id"
WHERE "Member"."id" = '1';
```

**Mine:**

```sql
SELECT m.name, b.title, l.loan_date, l.returned_at
FROM members m
LEFT JOIN loans l ON l.member_id = m.id
LEFT JOIN books b ON b.id = l.book_id
WHERE m.id = 1;
```

## Does Sequelize use `INNER JOIN` or `LEFT OUTER JOIN` for `include`?

`LEFT OUTER JOIN`. I think it chose that because I asked for an author, and the books are extra. With an `INNER JOIN`, an author without books would give zero rows, and my route would say "Author not found" even though the author exists. With a `LEFT JOIN` I get the author and an empty list of books.

If I do want an `INNER JOIN`, I can write `include: { model: Book, required: true }`.

## What is different between its SQL and mine?

- **Aliases:** Sequelize uses the model names (`"Author"`, `"Books"`) and shows the path for a nested include (`"Loans->Book"`). I use short ones like `a` and `b`.
- **Column names:** Sequelize renames columns to `"Books.title"`. It needs this because both tables have an `id`, and because it uses the names to turn flat rows into nested objects.
- **Columns:** Sequelize selects every column in the model. I only select what I need. In Sequelize I can do that with `attributes`.
- **Quotes:** Sequelize puts double quotes around all names, because Postgres changes names without quotes to lowercase.
- **The result:** my query repeats the author's name on every row. Sequelize turns the rows into one author with a list of books.

## Something I found: `belongsToMany` hides repeated loans

My first version of `GET /members/:id/loans` used the many-to-many relationship directly:

```js
Member.findByPk(id, { include: Book });
```

Tom has three loans, because he borrowed The Hobbit twice. The SQL returned three rows, but the JSON only had **two** books. Sequelize shows each book once, so his second loan of The Hobbit, the one that is still active, was missing.

That's why the route goes through the loans, where every loan has its own `id`:

```js
Member.findByPk(id, { include: { model: Loan, include: Book } });
```
