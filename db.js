import "dotenv/config";
import mongoose from "mongoose";

// Exported so seed.js can wait until we are connected.
export const connection = mongoose
  // Give up after 5 seconds instead of 30, so you see the error quickly.
  .connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 })
  .then(() => console.log("Connected to MongoDB"))
  .catch((err) =>
    console.error(
      "Could not connect to MongoDB. Is Docker running, and is MONGO_URI set in .env?",
      err.message,
    ),
  );
