// backend/index.js
import express from "express";
import { authMiddleware } from "./middleware/auth.js";
import pkg from "express-openid-connect";
import cors from "cors";

const { requiresAuth } = pkg;
const app = express();
app.use(authMiddleware);

app.use(express.json());
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  }),
);

// Log in, then go straight back to the React app's profile page
app.get("/login", (req, res) => {
  res.oidc.login({ returnTo: "http://localhost:5173/profile" });
});

// The backend has no pages of its own: send visitors to the React app
app.get("/", (req, res) => {
  res.redirect("http://localhost:5173");
});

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

// Protected route
// app.get("/secure-data", verifyToken, (req, res) => {
//   res.json({
//     message: "This is protected data",
//     user: req.user, // Decoded token info
//   });
// });

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
