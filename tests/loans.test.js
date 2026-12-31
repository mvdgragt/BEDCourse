import { UniqueConstraintError } from "sequelize";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import app from "../app.js";
import { testDatabaseConnection } from "../db.js";
import { Author, Loan, Member } from "../models/index.js";
import sequelize from "../sequelize.js";

vi.mock("../utils/reportError.js", () => ({ reportError: vi.fn() }));

describe("GET /authors/:id/books and GET /members/:id/loans", () => {
  it.each([
    [Author, "/authors/1/books"],
    [Member, "/members/1/loans"],
  ])("answers 200, 404 or 500", async (model, url) => {
    const find = vi.spyOn(model, "findByPk");
    find.mockResolvedValueOnce(model.build({ id: 1, name: "Tom" }));
    const found = await request(app).get(url);
    expect(found.status).toBe(200);
    expect(found.body.name).toBe("Tom");

    find.mockResolvedValueOnce(null);
    expect((await request(app).get(url)).status).toBe(404);

    find.mockRejectedValueOnce(new Error("connection refused"));
    expect((await request(app).get(url)).status).toBe(500);
  });
});

describe("loans", () => {
  it("saves a loan and ignores other fields", async () => {
    const create = vi.spyOn(Loan, "create").mockResolvedValue(Loan.build({ member_id: 1, book_id: 3 }));
    const res = await request(app).post("/loans").send({ member_id: 1, book_id: 3, id: 99 });
    expect(res.status).toBe(201);
    expect(create).toHaveBeenCalledWith({ member_id: 1, book_id: 3 });
  });

  it("answers 409 when the book is already borrowed", async () => {
    const parent = { constraint: "one_active_loan_per_book" };
    vi.spyOn(Loan, "create").mockRejectedValue(new UniqueConstraintError({ parent }));
    const res = await request(app).post("/loans").send({ member_id: 1, book_id: 5 });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe("Book is already borrowed");
  });

  it("answers 400 when member_id is missing", async () => {
    const res = await request(app).post("/loans").send({ book_id: 3 });
    expect(res.status).toBe(400);
  });

  it("only asks for loans that are not returned", async () => {
    const findAll = vi.spyOn(Loan, "findAll").mockResolvedValue([]);
    const res = await request(app).get("/loans/active");
    expect(res.status).toBe(200);
    expect(findAll.mock.calls[0][0].where).toEqual({ returned_at: null });
  });
});

describe("testDatabaseConnection", () => {
  it("logs the error instead of crashing when the database is down", async () => {
    const error = new Error("connection refused");
    vi.spyOn(sequelize, "authenticate").mockRejectedValue(error);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await testDatabaseConnection();
    expect(log).toHaveBeenCalledWith("Unable to connect to the database:", error);
  });
});
