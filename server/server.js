// server.js
// Entry point of the StridePeak backend:
// 1. Loads environment variables  2. Connects to MongoDB
// 3. Configures middleware        4. Mounts routes  5. Starts HTTP server

// Load .env FIRST so MONGO_URI, JWT_SECRET, and CLIENT_URL exist everywhere below.
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const errorMiddleware = require("./middleware/errorMiddleware");

const authRoutes = require("./routes/authRoutes");
const productRoutes = require("./routes/productRoutes");
const cartRoutes = require("./routes/cartRoutes");
const orderRoutes = require("./routes/orderRoutes");

const app = express();

// Restrict browser requests to the configured frontend origin only.
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
  })
);

// Parse incoming JSON request bodies and attach them to req.body.
app.use(express.json());

// Simple health-check endpoint to confirm the server is running.
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", brand: "StridePeak" });
});

// Mount feature routers.
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
// Mounted at /api because orderRoutes defines both /orders and /admin/orders paths.
app.use("/api", orderRoutes);

// Catch requests to endpoints that do not exist.
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
});

// Centralized error middleware MUST be registered last (after all routes).
app.use(errorMiddleware);

const PORT = process.env.PORT || 5000;

// Connect to MongoDB BEFORE listening so the server never accepts requests without a DB.
const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`StridePeak API running on http://localhost:${PORT}`);
  });
};

startServer();
