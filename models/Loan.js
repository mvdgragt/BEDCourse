import mongoose from "mongoose";

const loanSchema = new mongoose.Schema({
  book: { type: mongoose.Schema.Types.ObjectId, ref: "Book", required: true },
  member: { type: mongoose.Schema.Types.ObjectId, ref: "Member", required: true },
  borrowedAt: { type: Date, default: Date.now },
  returnedAt: Date, // missing = the book is still borrowed
});

// Only one open loan per book. The route checks this too, but the index also
// protects us when two people borrow the same book at the same moment.
loanSchema.index(
  { book: 1 },
  { unique: true, partialFilterExpression: { returnedAt: null } },
);

export const Loan = mongoose.model("Loan", loanSchema);
