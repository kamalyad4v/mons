// middleware/errorMiddleware.js
// Single centralized error handler so every error returns a consistent JSON format
// and internal stack traces are NEVER leaked to the client.
// Express recognizes this as an error handler because it takes 4 parameters (err, req, res, next).

const errorMiddleware = (err, req, res, next) => {
  console.error("Server error:", err.message);

  // Invalid MongoDB ObjectId format (e.g. GET /api/products/not-an-id)
  if (err.name === "CastError") {
    return res.status(400).json({ message: "Invalid ID format" });
  }

  // Mongoose schema validation error (e.g. negative price or invalid category enum)
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(", ") });
  }

  // MongoDB duplicate unique key error (e.g. registering an existing email)
  if (err.code === 11000) {
    return res.status(409).json({ message: "Duplicate value: record already exists" });
  }

  // Invalid JSON syntax sent in the request body
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON in request body" });
  }

  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    message: statusCode === 500 ? "Internal server error" : err.message,
  });
};

module.exports = errorMiddleware;
