import mongoose from "mongoose";

const authorSchema = new mongoose.Schema({
  name: { type: String, required: [true, "Name is required"], trim: true },
});

export const Author = mongoose.model("Author", authorSchema);
