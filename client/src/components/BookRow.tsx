import type { BookInput } from "../schemas";
import type { Author, Book } from "../types";
import { BookForm } from "./BookForm";

type Props = {
  book: Book;
  authors: Author[];
  isEditing: boolean;
  onEdit: (id: number | null) => void;
  onSave: (id: number, input: BookInput) => Promise<void>;
  onDelete: (book: Book) => void;
};

export function BookRow({ book, authors, isEditing, onEdit, onSave, onDelete }: Props) {
  if (isEditing) {
    return (
      <li>
        <BookForm
          authors={authors}
          book={book}
          submitLabel="Save"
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
      <button type="button" onClick={() => onEdit(book.id)}>
        Edit
      </button>{" "}
      <button type="button" onClick={() => onDelete(book)}>
        Delete
      </button>
    </li>
  );
}
