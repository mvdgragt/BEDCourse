import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import axios from "axios";
import { z } from "zod";
import { bookFormSchema } from "./schemas";
import type { BookFieldErrors } from "./schemas";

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

  const [title, setTitle] = useState("");
  const [genre, setGenre] = useState("");
  const [publishedYear, setPublishedYear] = useState("");
  const [authorId, setAuthorId] = useState("");
  const [fieldErrors, setFieldErrors] = useState<BookFieldErrors>({});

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

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const result = bookFormSchema.safeParse({
      title,
      genre,
      published_year: publishedYear,
      author_id: authorId,
    });
    if (!result.success) {
      setFieldErrors(z.flattenError(result.error).fieldErrors);
      return;
    }
    setFieldErrors({});

    await axios.post("http://localhost:3000/books", result.data);
    await fetchBooks();
    setTitle("");
    setGenre("");
    setPublishedYear("");
    setAuthorId("");
  };

  const handleDelete = async (book: Book) => {
    if (!window.confirm(`Are you sure you want to delete "${book.title}"?`)) return;
    await axios.delete(`http://localhost:3000/books/${book.id}`);
    setBooks(books.filter(({ id }) => id !== book.id));
    setTotal(total - 1);
  };

  return (
    <>
      <h1>Library</h1>

      <section>
        <h2>Add a book</h2>
        <form onSubmit={handleSubmit} noValidate>
          <label>
            Title
            <input name="title" value={title} onChange={(e) => setTitle(e.target.value)} />
            {fieldErrors.title && <span className="error">{fieldErrors.title[0]}</span>}
          </label>
          <label>
            Genre
            <input name="genre" value={genre} onChange={(e) => setGenre(e.target.value)} />
            {fieldErrors.genre && <span className="error">{fieldErrors.genre[0]}</span>}
          </label>
          <label>
            Published year
            <input
              name="published_year"
              type="number"
              value={publishedYear}
              onChange={(e) => setPublishedYear(e.target.value)}
            />
            {fieldErrors.published_year && <span className="error">{fieldErrors.published_year[0]}</span>}
          </label>
          <label>
            Author
            <select name="author_id" value={authorId} onChange={(e) => setAuthorId(e.target.value)}>
              <option value="">Choose an author</option>
              {authors.map((author) => (
                <option key={author.id} value={author.id}>
                  {author.name}
                </option>
              ))}
            </select>
            {fieldErrors.author_id && <span className="error">{fieldErrors.author_id[0]}</span>}
          </label>
          <button type="submit">Add book</button>
        </form>
      </section>

      <section>
        <h2>Books</h2>
        <p>{total} books in the library</p>
        <ul>
          {books.map((book) => (
            <li key={book.id}>
              {book.title} by {book.Author?.name} ({book.published_year}){" "}
              <button type="button" onClick={() => handleDelete(book)}>
                Delete
              </button>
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
