import { useState } from "react";
import type { SubmitEvent } from "react";
import { z } from "zod";
import { bookFormSchema } from "../schemas";
import type { BookFieldErrors, BookInput, SaveResult } from "../schemas";
import type { Author, Book } from "../types";

type Props = {
  authors: Author[];
  book?: Book; // the book you edit, or nothing for a new book
  submitLabel: string;
  busy: boolean;
  onSave: (input: BookInput) => Promise<SaveResult>;
  onCancel?: () => void;
};

// Used for adding (POST) and for editing (PUT), because both need every field.
export function BookForm({ authors, book, submitLabel, busy, onSave, onCancel }: Readonly<Props>) {
  const [title, setTitle] = useState(book?.title ?? "");
  const [genre, setGenre] = useState(book?.genre ?? "");
  const [publishedYear, setPublishedYear] = useState(String(book?.published_year ?? ""));
  const [authorId, setAuthorId] = useState(String(book?.author_id ?? ""));
  const [fieldErrors, setFieldErrors] = useState<BookFieldErrors>({});

  const handleSubmit = async (event: SubmitEvent) => {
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

    // The API checks the fields too, and its messages go to the same place.
    const saved = await onSave(result.data);
    if (saved.fieldErrors) setFieldErrors(saved.fieldErrors);

    // The edit form closes after saving, so only the add form has to be emptied.
    if (saved.ok && !book) {
      setTitle("");
      setGenre("");
      setPublishedYear("");
      setAuthorId("");
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label>
        <span>Title</span>
        <input name="title" value={title} onChange={(e) => setTitle(e.target.value)} />
        {fieldErrors.title && <span className="error">{fieldErrors.title[0]}</span>}
      </label>
      <label>
        <span>Genre</span>
        <input name="genre" value={genre} onChange={(e) => setGenre(e.target.value)} />
        {fieldErrors.genre && <span className="error">{fieldErrors.genre[0]}</span>}
      </label>
      <label>
        <span>Published year</span>
        <input
          name="published_year"
          type="number"
          value={publishedYear}
          onChange={(e) => setPublishedYear(e.target.value)}
        />
        {fieldErrors.published_year && (
          <span className="error">{fieldErrors.published_year[0]}</span>
        )}
      </label>
      <label>
        <span>Author</span>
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
      <div className="buttons">
        <button type="submit" disabled={busy}>{submitLabel}</button>
        {onCancel && (
          <button type="button" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
