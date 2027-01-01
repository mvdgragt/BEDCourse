CREATE TABLE products (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  price NUMERIC(8, 2) NOT NULL,
  category TEXT NOT NULL,
  released INTEGER NOT NULL
);
INSERT INTO products VALUES
  (1, 'Mug', 'A mug for coffee', 9.50, 'Gifts', 1),
  (2, 'Candle', 'Smells like pine', 12.00, 'Gifts', 1),
  (3, 'Secret box', 'Not released yet', 99.00, 'Gifts', 0),
  (4, 'Yoga mat', 'Soft and green', 25.00, 'Lifestyle', 1),
  (5, 'Smart bottle', 'Not released yet', 45.00, 'Lifestyle', 0),
  (6, 'Notebook', 'With 100 pages', 5.00, 'Office', 1);

-- Fake users. Plain text passwords are only here because the labs do it too.
-- In a real app you store a hash.
CREATE TABLE users (username TEXT PRIMARY KEY, password TEXT NOT NULL);
INSERT INTO users VALUES
  ('administrator', 'k3v9x1m7q2z8w4r6t5yb'),
  ('carlos', 'montoya'),
  ('wiener', 'peter');

-- Lab 7: the same kind of data, but with names you can't guess
CREATE TABLE users_qzkfwd (username_hmvxra TEXT, password_tbnloe TEXT);
INSERT INTO users_qzkfwd SELECT username, password FROM users;

-- Lab 8: visitors with a tracking cookie
CREATE TABLE tracking (tracking_id TEXT PRIMARY KEY);
INSERT INTO tracking VALUES ('xyz');
