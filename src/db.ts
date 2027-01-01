import pg from "pg";

// Only the throwaway database from compose.yml
export const pool = new pg.Pool({
  connectionString: "postgres://shop:shop@127.0.0.1:5440/shop",
});
