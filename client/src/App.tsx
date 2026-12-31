import { useEffect, useState } from "react";
import { getAuthors } from "./api/authors";
import { createBook, deleteBook, getBooks, updateBook } from "./api/books";
import { AuthorList } from "./components/AuthorList";
import { BookForm } from "./components/BookForm";
import { BookList } from "./components/BookList";
import type { BookInput } from "./schemas";
import type { Author, Book } from "./types";

function App() {
  const [books, setBooks] = useState<Book[]>([]);
  const [total, setTotal] = useState(0);
  const [authors, setAuthors] = useState<Author[]>([]);

  const fetchBooks = async () => {
    const response = await getBooks();
    setBooks(response.data);
    setTotal(response.total);
  };

  const fetchAuthors = async () => setAuthors(await getAuthors());

  useEffect(() => {
    fetchBooks();
    fetchAuthors();
  }, []);

  const handleAdd = async (input: BookInput) => {
    await createBook(input);
    await fetchBooks();
  };

  const handleSave = async (id: number, input: BookInput) => {
    await updateBook(id, input);
    await fetchBooks();
  };

  const handleDelete = async (book: Book) => {
    if (!window.confirm(`Are you sure you want to delete "${book.title}"?`)) return;
    await deleteBook(book.id);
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
        <BookList books={books} authors={authors} onSave={handleSave} onDelete={handleDelete} />
      </section>

      <section>
        <h2>Authors</h2>
        <AuthorList authors={authors} />
      </section>
    </>
  );
}

export default App;
