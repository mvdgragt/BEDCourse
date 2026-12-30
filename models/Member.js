import mongoose from "mongoose";

// Challenge 9: a loan stored INSIDE the member document.
// We copy the title, so showing a member's loans needs no populate().
const embeddedLoanSchema = new mongoose.Schema({
  book: { type: mongoose.Schema.Types.ObjectId, ref: "Book", required: true },
  title: String,
  borrowedAt: { type: Date, default: Date.now },
  returnedAt: Date,
});

const memberSchema = new mongoose.Schema({
  name: { type: String, required: [true, "Name is required"], trim: true },
  email: {
    type: String,
    required: [true, "Email is required"],
    unique: true, // this creates an index in MongoDB, it is not a validator
    lowercase: true,
    trim: true,
  },
  recentLoans: [embeddedLoanSchema],
});

export const Member = mongoose.model("Member", memberSchema);
