import mongoose from "mongoose";

const genres = [
  "fantasy",
  "dystopian",
  "children",
  "classic",
  "science fiction",
  "mystery",
  "horror",
];

const bookSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, "Title is required"], trim: true },
    genre: {
      type: String,
      enum: {
        values: genres,
        message: `Genre must be one of: ${genres.join(", ")}`,
      },
    },
    publishedYear: {
      type: Number,
      min: [1000, "publishedYear must be 1000 or later"],
      max: [new Date().getFullYear() + 1, "publishedYear is too far in the future"],
    },
    // Like a foreign key, but MongoDB does not check that the author exists.
    author: { type: mongoose.Schema.Types.ObjectId, ref: "Author" },
  },
  { timestamps: true }, // adds createdAt and updatedAt
);

export const Book = mongoose.model("Book", bookSchema);
