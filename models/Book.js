import { DataTypes } from "sequelize";
import sequelize from "../sequelize.js";

const currentYear = new Date().getFullYear();

const Book = sequelize.define(
  "Book",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    title: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        len: { args: [1, 100], msg: "title must be 1 to 100 characters" },
      },
    },
    genre: {
      type: DataTypes.STRING(50),
      validate: { len: { args: [0, 50], msg: "genre can be at most 50 characters" } },
    },
    // Bonus: validation. Sequelize checks this before it sends any SQL.
    published_year: {
      type: DataTypes.INTEGER,
      validate: {
        isInt: { msg: "published_year must be a whole number" },
        min: { args: [1450], msg: "published_year must be 1450 or later" },
        max: { args: [currentYear], msg: "published_year cannot be in the future" },
      },
    },
    author_id: { type: DataTypes.INTEGER },
  },
  { tableName: "books", timestamps: false },
);

export default Book;
