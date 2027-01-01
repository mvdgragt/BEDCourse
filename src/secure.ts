import express from "express";
import { z } from "zod";
import { pool } from "./db.ts";

// WHY $1 STOPS THE ATTACK, AND CONCATENATION DOESN'T
//
// Concatenation: the input becomes part of the SQL text BEFORE the database
// reads it. The database can't see which part I wrote and which part the
// visitor wrote. So a ' in the input can end the string, and the rest is
// read as SQL.
//
// $1: the SQL text and the value are sent separately. The database reads the
// SQL first, with an empty place for the value. Then it fills in the value.
// The query can't change anymore, so ' OR 1=1-- is only a strange category
// name that no product has.
//
// WHY COLUMN NAMES AND ORDER BY CAN'T BE PARAMETERIZED
//
// $1 can only be a VALUE. The database must know the tables and columns when
// it reads the query, before it gets the values. ORDER BY $1 with "price"
// would sort by the text 'price', which is the same for every row, and not by
// the price column. So for column names I use a whitelist: the visitor picks a
// key, and only text that I wrote myself goes into the SQL.

const sortColumns = {
  name: "name",
  price: "price",
} as const;

const querySchema = z.object({
  category: z.enum(["Gifts", "Lifestyle", "Office"]),
  sort: z.enum(["name", "price"]).default("name"),
});

export const app = express();

app.get("/products", async (req, res) => {
  const parsed = querySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: z.flattenError(parsed.error).fieldErrors });
    return;
  }
  const { category, sort } = parsed.data;

  try {
    const result = await pool.query(
      `SELECT name, description FROM products
       WHERE category = $1 AND released = 1
       ORDER BY ${sortColumns[sort]}`,
      [category],
    );
    res.json(result.rows);
  } catch (error) {
    // Details only in my own log. An SQL error on the page helps an attacker.
    console.error(error);
    res.status(500).json({ error: "Something went wrong" });
  }
});

if (import.meta.main) {
  app.listen(3002, "127.0.0.1", () =>
    console.log("Secure app on http://127.0.0.1:3002"),
  );
}
