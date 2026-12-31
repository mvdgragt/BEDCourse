import { useEffect, useState } from "react";
import { getAuthors } from "./api/authors";
import { createBook, deleteBook, getBooks, updateBook } from "./api/books";
import { getErrorMessage, getFieldErrors, getStatus } from "./api/errors";
import { AuthorList } from "./components/AuthorList";
import { BookForm } from "./components/BookForm";
import { BookList } from "./components/BookList";
import type { BookInput, SaveResult } from "./schemas";
import type { Author, Book } from "./types";

function App() {
  const [books, setBooks] = useState<Book[]>([]);
  const [total, setTotal] = useState(0);
  const [authors, setAuthors] = useState<Author[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const fetchBooks = async () => {
    const response = await getBooks();
    setBooks(response.data);
    setTotal(response.total);
  };

  const fetchAuthors = async () => setAuthors(await getAuthors());

  useEffect(() => {
    Promise.all([fetchBooks(), fetchAuthors()])
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  // Every change goes through here: buttons off, send, get the new list, buttons on.
  const save = async (request: () => Promise<unknown>): Promise<SaveResult> => {
    setBusy(true);
    setError("");
    try {
      await request();
      await fetchBooks();
      return { ok: true };
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      if (fieldErrors) return { ok: false, fieldErrors };
      setError(getErrorMessage(err));
      // The book is already gone, for example deleted in another tab.
      if (getStatus(err) === 404) await fetchBooks().catch(() => {});
      return { ok: false };
    } finally {
      setBusy(false);
    }
  };

  const handleAdd = (input: BookInput) => save(() => createBook(input));

  const handleSave = (id: number, input: BookInput) => save(() => updateBook(id, input));

  const handleDelete = async (book: Book) => {
    if (!window.confirm(`Are you sure you want to delete "${book.title}"?`)) return;
    await save(() => deleteBook(book.id));
  };

  return (
    <>
      <h1>Library</h1>
      {error && (
        <p className="page-error" role="alert">
          {error}
        </p>
      )}

      <section>
        <h2>Add a book</h2>
        <BookForm authors={authors} submitLabel="Add book" busy={busy} onSave={handleAdd} />
      </section>

      <section>
        <h2>Books</h2>
        {loading ? (
          <p>Loading…</p>
        ) : (
          <>
            <p>{total} books in the library</p>
            <BookList
              books={books}
              authors={authors}
              busy={busy}
              onSave={handleSave}
              onDelete={handleDelete}
            />
          </>
        )}
      </section>

      <section>
        <h2>Authors</h2>
        <AuthorList authors={authors} />
      </section>
    </>
  );
}

export default App;
