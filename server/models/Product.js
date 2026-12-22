// models/Product.js
// Defines a StridePeak athletic product (footwear, apparel, or accessories).
// Stock is tracked per size so "Size 9" and "Size 10" can sell out independently.

const mongoose = require("mongoose");

const sizeSchema = new mongoose.Schema(
  {
    size: {
      type: String,
      required: true,
      trim: true,
    },
    stock: {
      type: Number,
      required: true,
      min: [0, "Stock cannot be negative"],
      default: 0,
    },
  },
  { _id: false } // Subdocument doesn't need its own ObjectId.
);

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "Product name is required"],
    trim: true,
  },
  description: {
    type: String,
    required: [true, "Product description is required"],
    trim: true,
  },
  category: {
    type: String,
    enum: ["shoes", "apparel", "accessories"],
    required: [true, "Category is required"],
  },
  price: {
    type: Number,
    required: [true, "Price is required"],
    min: [0, "Price cannot be negative"],
  },
  sizes: {
    type: [sizeSchema],
    default: [],
  },
  images: {
    type: [String], // Placeholder image URLs or labels.
    default: [],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Product", productSchema);
