export type Book = {
  id: number;
  title: string;
  genre: string;
  published_year: number;
  author_id: number;
  Author?: { name: string };
};

export type Author = { id: number; name: string };
