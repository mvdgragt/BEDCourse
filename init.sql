CREATE TABLE authors (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL
);

CREATE TABLE books (
    id SERIAL PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    genre VARCHAR(50),
    published_year INT,
    author_id INT REFERENCES authors(id)
);

CREATE TABLE members (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE
);

-- The junction table between members and books.
CREATE TABLE loans (
    id SERIAL PRIMARY KEY,
    member_id INT NOT NULL REFERENCES members(id),
    book_id INT NOT NULL REFERENCES books(id),
    loan_date DATE NOT NULL DEFAULT CURRENT_DATE,
    returned_at DATE
);

-- A book can only have one loan that is not returned yet.
CREATE UNIQUE INDEX one_active_loan_per_book ON loans (book_id)
WHERE returned_at IS NULL;

INSERT INTO authors (name)
VALUES
('J.R.R. Tolkien'),
('George Orwell'),
('Astrid Lindgren'),
('Suzanne Collins'),
('Frank Herbert'),
('Agatha Christie'),
('Mary Shelley'),
('J.K. Rowling');

INSERT INTO books (title, genre, published_year, author_id)
VALUES
('The Hobbit', 'fantasy', 1937, 1),
('1984', 'dystopian', 1949, 2),
('Pippi Longstocking', 'children', 1945, 3),
('The Hunger Games', 'dystopian', 2008, 4),
('Dune', 'science fiction', 1965, 5),
('Murder on the Orient Express', 'mystery', 1934, 6),
('Frankenstein', 'horror', 1818, 7),
('Harry Potter', 'fantasy', 1997, 8),
('Fantastic Beasts', 'fantasy', 2001, 8),
('The Fellowship of the Ring', 'fantasy', 1954, 1),
('The Two Towers', 'fantasy', 1954, 1),
('Animal Farm', 'dystopian', 1945, 2);

INSERT INTO members (name, email)
VALUES
('Tom', 'tom@example.com'),
('Sara', 'sara@example.com');

-- Tom borrowed The Hobbit twice. Sara still has Dune.
INSERT INTO loans (member_id, book_id, loan_date, returned_at)
VALUES
(1, 1, '2026-10-01', '2026-10-15'),
(1, 1, '2026-11-20', NULL),
(1, 2, '2026-11-02', '2026-11-16'),
(2, 5, '2026-12-01', NULL);
