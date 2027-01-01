// backend/index.test.js
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import express from "express";
import { createServer } from "node:http";

// A fake requiresAuth(): block the request if there is no user,
// let it through if there is one.
// (The real requiresAuth() redirects to the login page instead of
// sending a 401. A 401 is simpler to test.)
const fakeRequiresAuth = (req, res, next) => {
  if (!req.headers["x-test-user"]) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  req.oidc = { user: { name: "Ada", email: "ada@test.com" } };
  next();
};

// A small test app, with the same routes as your real backend
const app = express();
app.use(express.json());

app.get("/profile", fakeRequiresAuth, (req, res) => {
  res.json(req.oidc.user);
});

app.get("/secure-data", fakeRequiresAuth, (req, res) => {
  res.json({ message: "This is protected data", user: req.oidc.user });
});

// Start the server before the tests, and shut it down after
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

describe("GET /profile", () => {
  // Test 1: nobody logged in, so it should be blocked
  it("returns 401 when the user is not logged in", async () => {
    const res = await fetch(`${baseUrl}/profile`);
    expect(res.status).toBe(401);
  });

  // Test 2: logged in, so it should return the user's data
  it("returns user data when the user is logged in", async () => {
    const res = await fetch(`${baseUrl}/profile`, {
      headers: { "x-test-user": "true" },
    });
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.email).toBe("ada@test.com");
  });
});

describe("GET /secure-data", () => {
  // Test 3: nobody logged in, so it should be blocked
  it("returns 401 when the user is not logged in", async () => {
    const res = await fetch(`${baseUrl}/secure-data`);
    expect(res.status).toBe(401);
  });

  // Test 4: logged in, so it should return the protected data
  it("returns protected data when the user is logged in", async () => {
    const res = await fetch(`${baseUrl}/secure-data`, {
      headers: { "x-test-user": "true" },
    });
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.message).toMatch(/protected data/i);
  });
});
