// config/db.js
// Keeps the MongoDB connection logic in one isolated file so server.js stays clean
// and the connection helper can be reused in scripts or tests.

const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    // MONGO_URI comes from server/.env loaded by dotenv in server.js.
    // Never hardcode database usernames or passwords in source code.
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing in environment variables");
    }

    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    // Exit with non-zero code so the process stops instead of running without a DB.
    process.exit(1);
  }
};

module.exports = connectDB;
