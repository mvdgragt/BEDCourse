import axios from "axios";
import { useEffect, useState } from "react";
import useAuth from "../../hooks/useAuth";
import "./Books.css";

const API = "http://localhost:3000/api";

const emptyForm = { title: "", author: "", year: "", genre: "" };

const Books = () => {
  const { isAuthenticated } = useAuth();
  const [books, setBooks] = useState([]);
  const [genres, setGenres] = useState([]);
  const [genre, setGenre] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState(null);

  // GET /api/genres (once)
  useEffect(() => {
    axios.get(`${API}/genres`).then((res) => setGenres(res.data.genres));
  }, []);

  // GET /api/books (again whenever the genre filter changes)
  const loadBooks = () => {
    axios
      .get(`${API}/books`, { params: genre ? { genre } : {} })
      .then((res) => setBooks(res.data.books))
      .catch(() => setError("Could not load books. Is the backend running?"));
  };
  useEffect(loadBooks, [genre]);

  // POST /api/books (needs login: the session cookie is sent with withCredentials)
  const addBook = async (event) => {
    event.preventDefault();
    setError(null);
    try {
      await axios.post(
        `${API}/books`,
        { ...form, year: Number(form.year) },
        { withCredentials: true },
      );
      setForm(emptyForm);
      loadBooks();
    } catch (err) {
      const data = err.response?.data;
      const details = data?.details
        ? Object.values(data.details).flat().join(", ")
        : "";
      setError(
        `${data?.error ?? "Something went wrong"}${details ? `: ${details}` : ""}`,
      );
    }
  };

  // DELETE /api/books/:id (needs login)
  const deleteBook = async (id) => {
    setError(null);
    try {
      await axios.delete(`${API}/books/${id}`, { withCredentials: true });
      loadBooks();
    } catch (err) {
      setError(err.response?.data?.error ?? "Could not delete the book");
    }
  };

  const updateField = (event) =>
    setForm({ ...form, [event.target.name]: event.target.value });

  return (
    <div className="books">
      <h2>Library</h2>

      <label>
        Genre:{" "}
        <select value={genre} onChange={(e) => setGenre(e.target.value)}>
          <option value="">All genres</option>
          {genres.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
      </label>

      {error && <p className="books-error">{error}</p>}

      <table className="books-table">
        <thead>
          <tr>
            <th>Title</th>
            <th>Author</th>
            <th>Year</th>
            <th>Genre</th>
            <th>Available</th>
            {isAuthenticated && <th></th>}
          </tr>
        </thead>
        <tbody>
          {books.map((book) => (
            <tr key={book.id}>
              <td>{book.title}</td>
              <td>{book.author}</td>
              <td>{book.year}</td>
              <td>{book.genre}</td>
              <td>{book.available ? "Yes" : "No"}</td>
              {isAuthenticated && (
                <td>
                  <button type="button" onClick={() => deleteBook(book.id)}>
                    Delete
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {books.length === 0 && <p>No books found.</p>}

      {isAuthenticated ? (
        <form className="books-form" onSubmit={addBook}>
          <h3>Add a book</h3>
          <input
            name="title"
            placeholder="Title"
            value={form.title}
            onChange={updateField}
          />
          <input
            name="author"
            placeholder="Author"
            value={form.author}
            onChange={updateField}
          />
          <input
            name="year"
            type="number"
            placeholder="Year"
            value={form.year}
            onChange={updateField}
          />
          <select name="genre" value={form.genre} onChange={updateField}>
            <option value="">Choose a genre</option>
            {genres.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
          <button type="submit">Add book</button>
        </form>
      ) : (
        <p>Log in to add or delete books.</p>
      )}
    </div>
  );
};

export default Books;
