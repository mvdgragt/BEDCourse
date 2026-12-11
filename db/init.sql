-- Runs once, the first time the Postgres volume is empty.
-- Same five books as the old in-memory array, so the Playwright tests still pass.

CREATE TABLE IF NOT EXISTS books (
  id        SERIAL PRIMARY KEY,
  title     TEXT    NOT NULL,
  author    TEXT    NOT NULL,
  year      INTEGER NOT NULL,
  genre     TEXT    NOT NULL,
  available BOOLEAN NOT NULL DEFAULT true,
  added_by  TEXT
);

INSERT INTO books (title, author, year, genre, available) VALUES
  ('The Hobbit', 'J.R.R. Tolkien', 1937, 'Fantasy', true),
  ('Dune', 'Frank Herbert', 1965, 'Science Fiction', true),
  ('Murder on the Orient Express', 'Agatha Christie', 1934, 'Mystery', false),
  ('Frankenstein', 'Mary Shelley', 1818, 'Horror', true),
  ('Pippi Longstocking', 'Astrid Lindgren', 1945, 'Children', true);
