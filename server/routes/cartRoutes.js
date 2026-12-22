// routes/cartRoutes.js
// All cart routes require a valid JWT.
// router.use(authMiddleware) applies the check to every route declared below it.

const express = require("express");
const {
  getCart,
  addCartItem,
  updateCartItem,
  removeCartItem,
} = require("../controllers/cartController");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// Every cart endpoint requires login so req.user.id is always available.
router.use(authMiddleware);

router.get("/", getCart);
router.post("/items", addCartItem);
router.patch("/items/:productId", updateCartItem);
router.delete("/items/:productId", removeCartItem);

module.exports = router;
