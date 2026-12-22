// models/Cart.js
// Stores each user's active shopping cart.
// userId is unique so every customer has at most one cart document.

const mongoose = require("mongoose");

const cartItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    size: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, "Quantity must be at least 1"],
    },
  },
  { _id: false }
);

const cartSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    unique: true, // One cart per user; always looked up from req.user.id.
  },
  items: {
    type: [cartItemSchema],
    default: [],
  },
});

module.exports = mongoose.model("Cart", cartSchema);
