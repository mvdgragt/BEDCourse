import "dotenv/config";
import pg from "pg";

// One pool for the whole app. It opens and reuses connections for us.
// DATABASE_URL comes from backend/.env locally, and from compose.yml in Docker.
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

// If Postgres restarts, idle connections break. Without this listener,
// pg emits an 'error' event that nobody handles, and the whole API crashes.
pool.on("error", (err) => {
  console.error("Postgres connection lost:", err.message);
});
