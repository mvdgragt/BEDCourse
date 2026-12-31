import type { Author } from "../types";

export function AuthorList({ authors }: Readonly<{ authors: Author[] }>) {
  return (
    <ul>
      {authors.map((author) => (
        <li key={author.id}>{author.name}</li>
      ))}
    </ul>
  );
}
