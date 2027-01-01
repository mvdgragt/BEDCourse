// backend/index.test.js
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import express from "express";
import { createServer } from "node:http";

// We build a tiny version of your Express app here in the test.
// This is the same verifyToken logic as in your middleware/auth.js.
const verifyToken = async (req, res, next) => {
  const authHeader = req.headers["authorization"] || "";
  const token = authHeader.split(" ")[1];
  if (!token) {
    return res.status(401).json({ error: "No token provided" });
  }
  try {
    // In your real app this calls firebase-admin.
    // Here we accept one fixed 'test-token', so the test
    // can run without a real Firebase project.
    if (token !== "test-token") throw new Error("bad token");
    req.user = { uid: "user-123", email: "test@test.com" };
    next();
  } catch {
    res.status(401).json({ error: "Unauthorized" });
  }
};

// A small test app, with the same route as your real backend
const app = express();
app.use(express.json());
app.get("/api/secure-data", verifyToken, (req, res) => {
  res.json({ message: "This is protected data." });
});

// beforeAll starts the server before the tests run.
// afterAll shuts it down when the tests are done.
let server;
let baseUrl;

beforeAll(async () => {
  server = createServer(app);
  // port 0 = pick any free port
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  baseUrl = `http://localhost:${port}`;
});

afterAll(() => server.close());

describe("GET /api/secure-data", () => {
  // Test 1: no token at all, so it should be blocked
  it("returns 401 when there is no token", async () => {
    const res = await fetch(`${baseUrl}/api/secure-data`);
    expect(res.status).toBe(401);
  });

  // Test 2: a wrong token, so it should also be blocked
  it("returns 401 when the token is wrong", async () => {
    const res = await fetch(`${baseUrl}/api/secure-data`, {
      headers: { Authorization: "Bearer wrong-token" },
    });
    expect(res.status).toBe(401);
  });

  // Test 3: the correct token, so it should get the data
  it("returns 200 and data when the token is correct", async () => {
    const res = await fetch(`${baseUrl}/api/secure-data`, {
      headers: { Authorization: "Bearer test-token" },
    });
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.message).toMatch(/protected data/i);
  });

  // Test 4 (my own): the right token, but without "Bearer" in front of it
  it("returns 401 when the header has no Bearer part", async () => {
    const res = await fetch(`${baseUrl}/api/secure-data`, {
      headers: { Authorization: "test-token" },
    });
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "No token provided" });
  });
});
