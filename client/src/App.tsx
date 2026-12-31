import { useEffect, useState } from "react";
import { getAuthors } from "./api/authors";
import { createBook, deleteBook, getBooks, updateBook } from "./api/books";
import { getErrorMessage, getFieldErrors, getStatus } from "./api/errors";
import { getGenres } from "./api/stats";
import { AuthorList } from "./components/AuthorList";
import { BookFilters } from "./components/BookFilters";
import { BookForm } from "./components/BookForm";
import { BookList } from "./components/BookList";
import type { BookInput, SaveResult } from "./schemas";
import type { Author, Book, BooksResponse, Filters } from "./types";

function App() {
  const [result, setResult] = useState<BooksResponse>({ page: 1, limit: 1, total: 0, data: [] });
  const [filters, setFilters] = useState<Filters>({ search: "", genre: "", sort: "id" });
  const [page, setPage] = useState(1);
  const [genres, setGenres] = useState<string[]>([]);
  const [authors, setAuthors] = useState<Author[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const lastPage = Math.max(1, Math.ceil(result.total / result.limit));

  useEffect(() => {
    getAuthors()
      .then(setAuthors)
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  // Runs again when a filter or the page changes. It waits a moment, so typing a word
  // is one request and not one per letter. "ignore" skips an old answer that comes too late.
  useEffect(() => {
    let ignore = false;
    const timer = setTimeout(async () => {
      try {
        const [books, allGenres] = await Promise.all([getBooks(filters, page), getGenres()]);
        if (ignore) return;
        setResult(books);
        setGenres(allGenres);
        setError("");
      } catch (err) {
        if (!ignore) setError(getErrorMessage(err));
      } finally {
        if (!ignore) setLoading(false);
      }
    }, 250);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [filters, page]);

  const refresh = async () => {
    let books = await getBooks(filters, page);
    // The last book on this page is gone, so go to the last page that still has books.
    if (books.data.length === 0 && page > 1) {
      const newPage = Math.max(1, Math.ceil(books.total / books.limit));
      setPage(newPage);
      books = await getBooks(filters, newPage);
    }
    setResult(books);
    setGenres(await getGenres());
  };

  const handleFilters = (newFilters: Filters) => {
    setFilters(newFilters);
    setPage(1);
  };

  // Every change goes through here: buttons off, send, get the new list, buttons on.
  const save = async (request: () => Promise<unknown>): Promise<SaveResult> => {
    setBusy(true);
    setError("");
    try {
      await request();
      await refresh();
      return { ok: true };
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      if (fieldErrors) return { ok: false, fieldErrors };
      setError(getErrorMessage(err));
      // The book is already gone, for example deleted in another tab.
      if (getStatus(err) === 404) await refresh().catch(() => {});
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
            <BookFilters filters={filters} genres={genres} onChange={handleFilters} />
            <p>
              {result.total} {result.total === 1 ? "book" : "books"}{" "}
              {filters.search || filters.genre ? "found" : "in the library"}
            </p>
            <BookList
              books={result.data}
              authors={authors}
              busy={busy}
              onSave={handleSave}
              onDelete={handleDelete}
            />
            <div className="buttons">
              <button type="button" onClick={() => setPage(page - 1)} disabled={busy || page <= 1}>
                Previous
              </button>
              <span>
                Page {page} of {lastPage}
              </span>
              <button
                type="button"
                onClick={() => setPage(page + 1)}
                disabled={busy || page >= lastPage}
              >
                Next
              </button>
            </div>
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
