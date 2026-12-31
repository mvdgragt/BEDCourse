import { useEffect, useState } from "react";
import axios from "axios";

type Book = {
  id: number;
  title: string;
  genre: string;
  published_year: number;
  author_id: number;
  Author?: { name: string };
};

type Author = { id: number; name: string };

function App() {
  const [books, setBooks] = useState<Book[]>([]);
  const [total, setTotal] = useState(0);
  const [authors, setAuthors] = useState<Author[]>([]);

  const fetchBooks = async () => {
    const response = await axios.get("http://localhost:3000/books");
    setBooks(response.data.data);
    setTotal(response.data.total);
  };

  const fetchAuthors = async () => {
    const response = await axios.get("http://localhost:3000/authors");
    setAuthors(response.data);
  };

  useEffect(() => {
    fetchBooks();
    fetchAuthors();
  }, []);

  return (
    <>
      <h1>Library</h1>

      <section>
        <h2>Books</h2>
        <p>{total} books in the library</p>
        <ul>
          {books.map((book) => (
            <li key={book.id}>
              {book.title} by {book.Author?.name} ({book.published_year})
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Authors</h2>
        <ul>
          {authors.map((author) => (
            <li key={author.id}>{author.name}</li>
          ))}
        </ul>
      </section>
    </>
  );
}

export default App;
