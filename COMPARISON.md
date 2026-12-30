# PostgreSQL vs MongoDB: the same library, built twice

I compared my week 8 library (PostgreSQL with `pg`) with this one (MongoDB with Mongoose).

## Schema and validation

In Postgres the rules live in the database: `title VARCHAR(100) NOT NULL`. Nobody can break them, whichever program connects. In MongoDB the rules live in my Mongoose schema. `required`, `enum`, `min` and `max` were quick to write and give clear error messages, but anyone who adds a book through mongo-express skips them. Updates skip them too, unless I add `runValidators: true`.

## Relationships

In Postgres, `author_id INT REFERENCES authors(id)` guarantees that the author exists, and a `JOIN` gets everything in one query. In MongoDB I store an `ObjectId` and call `.populate("author")`. That is less code than a `JOIN`, but Mongoose runs a second query, and nothing stops a book from pointing to an author that doesn't exist. My routes have to check that. Deleting is also a risk: if I delete a book, its old loans still point to it, and `populate()` returns `null`.

## Adding a new field to books

In Postgres I had to run `ALTER TABLE books ADD COLUMN ...` and then change the SQL in my routes. In Mongoose I add one line to the schema. The old books don't have the field, so my code must handle it being missing.

## Embedding vs referencing

- **Easier with embedding:** showing one member's loans. It is one `findById`, with no `populate()`.
- **Harder with embedding:** finding all books that are borrowed right now. I have to `$unwind` the loans of every member. With a separate collection it is `Loan.find({ returnedAt: null })`.
- Embedded loans copy the book title, so the copy is wrong if the title changes. The array also keeps growing.

## Verdict

For a library system I would pick **PostgreSQL**. Books, authors, members and loans are all connected, and mistakes such as a loan for a book that doesn't exist should be impossible. Foreign keys give me that for free. I would pick MongoDB when the documents differ a lot from each other, or when I usually read one whole document at a time.
