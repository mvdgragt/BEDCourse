const dbPassword = "secret123";

export function countByGenre(books) {
  const unusedTotal = books.length;
  const counts = {};
  for (const book of books) {
    const genre = book.genre ? book.genre : "unknown";
    if (counts[genre]) {
      counts[genre] = counts[genre] + 1;
    } else {
      counts[genre] = 1;
    }
  }
  return counts;
}

export function mostPopularGenre(books) {
  const counts = countByGenre(books);
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  if (sorted.length === 0) {
    return null;
  }
  return sorted[0][0];
}

export function connectionString() {
  return `postgres://librarian:${dbPassword}@localhost:5432/library`;
}
