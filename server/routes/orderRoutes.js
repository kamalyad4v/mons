// routes/orderRoutes.js
// Defines customer order routes (/api/orders) and admin order routes (/api/admin/orders).
// Mounted at /api in server.js.

const express = require("express");
const {
  placeOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  exportOrdersCsv,
} = require("../controllers/orderController");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

// Customer routes — logged in users only; controllers enforce ownership via req.user.id.
router.post("/orders", authMiddleware, placeOrder);
router.get("/orders", authMiddleware, getMyOrders);
router.get("/orders/:id", authMiddleware, getOrderById);

// Admin routes — authMiddleware verifies JWT, adminMiddleware confirms role === "admin".
// "/admin/orders/export" is placed BEFORE any ":id" route so "export" isn't read as an ID.
router.get("/admin/orders/export", authMiddleware, adminMiddleware, exportOrdersCsv);
router.get("/admin/orders", authMiddleware, adminMiddleware, getAllOrders);
router.patch("/admin/orders/:id/status", authMiddleware, adminMiddleware, updateOrderStatus);

module.exports = router;
