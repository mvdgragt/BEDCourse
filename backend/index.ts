// backend/index.ts

import cors from "cors";
import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
// express-openid-connect is a CommonJS package: requiresAuth cannot be a named import
import openid from "express-openid-connect";
import { pool } from "./db.ts";
import { authMiddleware } from "./middleware/auth.ts";
import libraryRoutes from "./routes/library.ts";

const { requiresAuth } = openid;
const app = express();
app.use(authMiddleware);

app.use(express.json());
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  }),
);

// Health check for Docker: is the API alive, and can it reach the database?
app.get("/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok" });
  } catch {
    res.status(503).json({ status: "database unavailable" });
  }
});

// Log in, then go straight back to the React app's profile page
app.get("/login", (_req, res) => {
  res.oidc.login({ returnTo: "http://localhost:5173/profile" });
});

// The backend has no pages of its own: send visitors to the React app
// app.get("/", (_req, res) => {
//   res.redirect("http://localhost:5173");
// });

// Library API: /api/genres, /api/books, /api/books/:id
app.use("/api", libraryRoutes);

// Tells the client whether the user is logged in (no redirect, unlike requiresAuth)
app.get("/auth/status", (req, res) => {
  res.json({ isAuthenticated: req.oidc.isAuthenticated() });
});

app.get("/profile", requiresAuth(), (req, res) => {
  try {
    res.json(req.oidc.user);
  } catch (error) {
    console.log(error);
  }
});

// Errors from the routes end up here: log them, answer with JSON
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
