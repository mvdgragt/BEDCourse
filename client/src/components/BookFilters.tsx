import type { Filters } from "../types";

type Props = {
  filters: Filters;
  genres: string[];
  onChange: (filters: Filters) => void;
};

export function BookFilters({ filters, genres, onChange }: Props) {
  return (
    <div className="filters">
      <label>
        Search
        <input
          name="search"
          type="search"
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
        />
      </label>
      <label>
        Genre
        <select
          name="filter_genre"
          value={filters.genre}
          onChange={(e) => onChange({ ...filters, genre: e.target.value })}
        >
          <option value="">All genres</option>
          {genres.map((genre) => (
            <option key={genre}>{genre}</option>
          ))}
        </select>
      </label>
      <label>
        Sort by
        <select
          name="sort"
          value={filters.sort}
          onChange={(e) => onChange({ ...filters, sort: e.target.value })}
        >
          <option value="id">First added</option>
          <option value="title">Title</option>
          <option value="published_year">Year</option>
        </select>
      </label>
    </div>
  );
}
