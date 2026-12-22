// routes/productRoutes.js
// Public read routes (browsing) + admin-only write routes (authMiddleware THEN adminMiddleware).

const express = require("express");
const {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  bulkUploadProducts,
} = require("../controllers/productController");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

// Public routes — no login needed to browse the catalog.
router.get("/", getProducts);

// Admin CSV bulk upload MUST be declared BEFORE "/:id" so Express doesn't treat "bulk-upload" as an ID.
router.post("/bulk-upload", authMiddleware, adminMiddleware, bulkUploadProducts);

router.get("/:id", getProductById);

// Admin-only routes — authMiddleware verifies identity first, adminMiddleware verifies role second.
router.post("/", authMiddleware, adminMiddleware, createProduct);
router.patch("/:id", authMiddleware, adminMiddleware, updateProduct);
router.delete("/:id", authMiddleware, adminMiddleware, deleteProduct);

module.exports = router;
