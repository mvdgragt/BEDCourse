import { useState } from "react";
import type { BookInput, SaveResult } from "../schemas";
import type { Author, Book } from "../types";
import { BookRow } from "./BookRow";

type Props = {
  books: Book[];
  authors: Author[];
  busy: boolean;
  onSave: (id: number, input: BookInput) => Promise<SaveResult>;
  onDelete: (book: Book) => void;
};

export function BookList({ books, authors, busy, onSave, onDelete }: Readonly<Props>) {
  const [editingId, setEditingId] = useState<number | null>(null);

  const handleSave = async (id: number, input: BookInput) => {
    const saved = await onSave(id, input);
    if (saved.ok) setEditingId(null);
    return saved;
  };

  return (
    <ul>
      {books.map((book) => (
        <BookRow
          key={book.id}
          book={book}
          authors={authors}
          busy={busy}
          isEditing={book.id === editingId}
          onEdit={setEditingId}
          onSave={handleSave}
          onDelete={onDelete}
        />
      ))}
    </ul>
  );
}
