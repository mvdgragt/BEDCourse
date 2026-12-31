import { describe, test, expect } from "vitest";
import {
  AmountSchema,
  OrderIdSchema,
  PizzaSchema,
  PizzaTypeSchema,
} from "./pizzashop";

describe("Pizza Shop Schemas", () => {
  test("PizzaTypeSchema accepts a pizza on the menu", () => {
    expect(PizzaTypeSchema.parse("margherita")).toBe("margherita");
  });

  test("PizzaTypeSchema is case sensitive", () => {
    expect(() => PizzaTypeSchema.parse("Margherita")).toThrow();
  });

  test("PizzaSchema returns an equal object for a valid pizza", () => {
    const pizza = { type: "pepperoni", price: 120 };

    expect(PizzaSchema.parse(pizza)).toEqual(pizza);
  });

  test("PizzaSchema throws when the price is missing", () => {
    expect(() => PizzaSchema.parse({ type: "pepperoni" })).toThrow();
  });

  test("AmountSchema does not accept a number written as a string", () => {
    expect(() => AmountSchema.parse("100")).toThrow();
  });

  test("OrderIdSchema accepts 0", () => {
    expect(OrderIdSchema.parse(0)).toBe(0);
  });
});
