// DO NOT USE THIS CODE. It is broken on purpose, to show SQL injection.
import express from "express";
import { pool } from "./db.ts";

export const app = express();

app.get("/products", async (req, res) => {
  try {
    // user input concatenated straight into the SQL string -- DO NOT do this
    const result = await pool.query(
      `SELECT name, description FROM products WHERE category = '${req.query.category}' AND released = 1`,
    );
    res.json(result.rows);
  } catch {
    res.status(500).json({ error: "Something went wrong" });
  }
});

if (import.meta.main) {
  // 127.0.0.1: only reachable from this computer
  app.listen(3001, "127.0.0.1", () =>
    console.log("VULNERABLE app on http://127.0.0.1:3001"),
  );
}
