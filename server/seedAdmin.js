// seedAdmin.js
// Idempotent script to create (or promote) a dedicated admin account in MongoDB.
// Reads credentials from environment variables so no password is ever hardcoded in git.
//
// Usage (PowerShell):
//   $env:ADMIN_EMAIL="admin@mons.com"; $env:ADMIN_PASSWORD="your-strong-password"; node seedAdmin.js
//
// Or set ADMIN_NAME / ADMIN_EMAIL / ADMIN_PASSWORD in server/.env and run:
//   node seedAdmin.js

require("dotenv").config();
const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const User = require("./models/User");

const SALT_ROUNDS = 10;

const run = async () => {
  const name = (process.env.ADMIN_NAME || "MONS Admin").trim();
  const email = (process.env.ADMIN_EMAIL || "").toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD || "";

  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing in environment variables");
  }
  if (!email) {
    throw new Error("ADMIN_EMAIL is required");
  }
  if (!password || password.length < 8) {
    throw new Error("ADMIN_PASSWORD is required and must be at least 8 characters");
  }

  await mongoose.connect(process.env.MONGO_URI);

  const existing = await User.findOne({ email });
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  if (existing) {
    existing.name = name;
    existing.passwordHash = passwordHash;
    existing.role = "admin";
    await existing.save();
    console.log(`ADMIN_UPDATED: email=${existing.email}, role=${existing.role}, id=${existing._id}`);
  } else {
    const admin = await User.create({
      name,
      email,
      passwordHash,
      role: "admin",
    });
    console.log(`ADMIN_CREATED: email=${admin.email}, role=${admin.role}, id=${admin._id}`);
  }

  await mongoose.disconnect();
};

run().catch(async (err) => {
  console.error("ADMIN_SEED_ERROR:", err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
