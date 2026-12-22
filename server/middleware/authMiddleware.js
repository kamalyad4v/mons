// middleware/authMiddleware.js
// Answers: "WHO are you?"
// Verifies the JWT sent in the Authorization header before protected routes run.
// If this middleware were removed, anyone could call cart/order routes without logging in.

const jwt = require("jsonwebtoken");

const authMiddleware = (req, res, next) => {
  // Expected header format: "Authorization: Bearer <token>"
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Authentication required: no token provided" });
  }

  // Split "Bearer <token>" on space and take the token part.
  const token = authHeader.split(" ")[1];

  try {
    // Checks BOTH the cryptographic signature (using JWT_SECRET) and token expiry.
    // If someone edits the token payload (e.g. changes role to "admin"), verify() throws.
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach decoded identity ({ id, role }) to req.user for downstream controllers.
    req.user = { id: decoded.id, role: decoded.role };
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

module.exports = authMiddleware;
