import { useState } from "react";
import type { BookInput } from "../schemas";
import type { Author, Book } from "../types";
import { BookRow } from "./BookRow";

type Props = {
  books: Book[];
  authors: Author[];
  onSave: (id: number, input: BookInput) => Promise<void>;
  onDelete: (book: Book) => void;
};

export function BookList({ books, authors, onSave, onDelete }: Props) {
  const [editingId, setEditingId] = useState<number | null>(null);

  const handleSave = async (id: number, input: BookInput) => {
    await onSave(id, input);
    setEditingId(null);
  };

  return (
    <ul>
      {books.map((book) => (
        <BookRow
          key={book.id}
          book={book}
          authors={authors}
          isEditing={book.id === editingId}
          onEdit={setEditingId}
          onSave={handleSave}
          onDelete={onDelete}
        />
      ))}
    </ul>
  );
}
