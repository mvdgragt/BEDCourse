import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import { pool } from "../src/db.ts";
import { app as secure } from "../src/secure.ts";
import { app as vulnerable } from "../src/vulnerable.ts";

// These tests need the database: npm run db
afterAll(() => pool.end());

const lab1 = "' OR 1=1--";
const lab3 = "' UNION SELECT username, password FROM users--";
const names = (rows: { name: string }[]) => rows.map((row) => row.name);

describe("vulnerable.ts", () => {
  it("shows unreleased products with the payload from Lab 1", async () => {
    const res = await request(vulnerable).get("/products").query({ category: lab1 });
    expect(names(res.body)).toContain("Secret box");
  });

  it("leaks the passwords with the payload from Lab 3", async () => {
    const res = await request(vulnerable).get("/products").query({ category: lab3 });
    expect(names(res.body)).toContain("administrator");
  });
});

describe("secure.ts", () => {
  it("still works for a normal category", async () => {
    const res = await request(secure).get("/products").query({ category: "Gifts" });
    expect(res.status).toBe(200);
    expect(names(res.body)).toEqual(["Candle", "Mug"]);
  });

  it("sorts by price when I ask for it", async () => {
    const res = await request(secure).get("/products").query({ category: "Gifts", sort: "price" });
    expect(names(res.body)).toEqual(["Mug", "Candle"]);
  });

  it.each([lab1, lab3, "Gifts'--"])("refuses %s", async (category) => {
    const res = await request(secure).get("/products").query({ category });
    expect(res.status).toBe(400);
  });

  it("refuses SQL in the sort parameter", async () => {
    const res = await request(secure)
      .get("/products")
      .query({ category: "Gifts", sort: "price; DROP TABLE users" });
    expect(res.status).toBe(400);
  });
});

// Zod already stops the payloads above. So here I test $1 alone.
describe("$1 without Zod", () => {
  it.each([lab1, lab3, "Gifts'--"])("finds nothing for %s", async (category) => {
    const { rows } = await pool.query(
      "SELECT name, description FROM products WHERE category = $1 AND released = 1",
      [category],
    );
    expect(rows).toEqual([]);
  });

  it("can't be used for a column name in ORDER BY", async () => {
    const byColumn = await pool.query("SELECT name FROM products ORDER BY price");
    const byParameter = await pool.query("SELECT name FROM products ORDER BY $1::text", ["price"]);
    expect(names(byParameter.rows)).not.toEqual(names(byColumn.rows));
  });
});
