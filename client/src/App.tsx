import { useEffect, useState } from "react";
import axios from "axios";
import { BookForm } from "./BookForm";
import type { BookInput } from "./schemas";
import type { Author, Book } from "./types";

function App() {
  const [books, setBooks] = useState<Book[]>([]);
  const [total, setTotal] = useState(0);
  const [authors, setAuthors] = useState<Author[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);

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

  const handleAdd = async (input: BookInput) => {
    await axios.post("http://localhost:3000/books", input);
    await fetchBooks();
  };

  const handleEdit = async (id: number, input: BookInput) => {
    await axios.put(`http://localhost:3000/books/${id}`, input);
    await fetchBooks();
    setEditingId(null);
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
        <BookForm authors={authors} submitLabel="Add book" onSave={handleAdd} />
      </section>

      <section>
        <h2>Books</h2>
        <p>{total} books in the library</p>
        <ul>
          {books.map((book) => (
            <li key={book.id}>
              {book.id === editingId ? (
                <BookForm
                  authors={authors}
                  book={book}
                  submitLabel="Save"
                  onSave={(input) => handleEdit(book.id, input)}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <>
                  {book.title} by {book.Author?.name} ({book.published_year}){" "}
                  <button type="button" onClick={() => setEditingId(book.id)}>
                    Edit
                  </button>{" "}
                  <button type="button" onClick={() => handleDelete(book)}>
                    Delete
                  </button>
                </>
              )}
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
