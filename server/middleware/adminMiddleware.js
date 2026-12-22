// middleware/adminMiddleware.js
// Answers: "WHAT are you allowed to do?"
// Runs AFTER authMiddleware so req.user is already verified and populated.
//
// Contrast with ownership checks:
// - authMiddleware  = identity check ("Are you logged in?")
// - adminMiddleware = ROLE check ("Are you an admin?")
// - ownership check = RELATIONSHIP check ("Does THIS cart/order belong to you?")

const adminMiddleware = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied: admin role required" });
  }

  next();
};

module.exports = adminMiddleware;
