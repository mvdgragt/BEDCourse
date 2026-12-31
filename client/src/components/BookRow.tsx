import type { BookInput, SaveResult } from "../schemas";
import type { Author, Book } from "../types";
import { BookForm } from "./BookForm";

type Props = {
  book: Book;
  authors: Author[];
  busy: boolean;
  isEditing: boolean;
  onEdit: (id: number | null) => void;
  onSave: (id: number, input: BookInput) => Promise<SaveResult>;
  onDelete: (book: Book) => void;
};

export function BookRow({ book, authors, busy, isEditing, onEdit, onSave, onDelete }: Readonly<Props>) {
  if (isEditing) {
    return (
      <li>
        <BookForm
          authors={authors}
          book={book}
          submitLabel="Save"
          busy={busy}
          onSave={(input) => onSave(book.id, input)}
          onCancel={() => onEdit(null)}
        />
      </li>
    );
  }

  return (
    <li>
      {book.title} by {book.Author?.name ?? "unknown author"} ({book.published_year ?? "unknown year"}
      ){" "}
      <button type="button" onClick={() => onEdit(book.id)} disabled={busy}>
        Edit
      </button>{" "}
      <button type="button" onClick={() => onDelete(book)} disabled={busy}>
        Delete
      </button>
    </li>
  );
}
