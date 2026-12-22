// controllers/productController.js
// Handles public product browsing (filter/sort/search/paginate), admin CRUD,
// and an isolated CSV bulk-upload function using Node's fs module (Module 6).

const fs = require("fs");
const path = require("path");
const readline = require("readline");
const Product = require("../models/Product");

// GET /api/products (PUBLIC) - supports category, minPrice, maxPrice, search, sort, page, limit
const getProducts = async (req, res, next) => {
  try {
    const { category, minPrice, maxPrice, search, sort, page = 1, limit = 10 } = req.query;
    const filter = {};

    if (category) filter.category = category;
    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined && minPrice !== "") filter.price.$gte = Number(minPrice);
      if (maxPrice !== undefined && maxPrice !== "") filter.price.$lte = Number(maxPrice);
    }
    // Case-insensitive partial name search using MongoDB regex.
    if (search) filter.name = { $regex: search.trim(), $options: "i" };

    // Map query string value to a Mongoose sort object.
    const sortMap = { price_asc: { price: 1 }, price_desc: { price: -1 }, newest: { createdAt: -1 } };
    const sortOption = sortMap[sort] || { createdAt: -1 };

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      Product.find(filter).select("-__v").sort(sortOption).skip(skip).limit(limitNum),
      Product.countDocuments(filter),
    ]);

    res.json({ products, page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) });
  } catch (error) {
    next(error);
  }
};

// GET /api/products/:id (PUBLIC)
const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).select("-__v");
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  } catch (error) {
    next(error);
  }
};

// POST /api/products (ADMIN ONLY)
const createProduct = async (req, res, next) => {
  try {
    const { name, description, category, price, sizes, images } = req.body;
    const product = await Product.create({ name, description, category, price, sizes, images });
    res.status(201).json(product);
  } catch (error) {
    next(error);
  }
};

// PATCH /api/products/:id (ADMIN ONLY)
const updateProduct = async (req, res, next) => {
  try {
    // Only copy fields that were actually sent so partial PATCH updates don't wipe other fields.
    const updates = {};
    const allowed = ["name", "description", "category", "price", "sizes", "images"];
    for (const field of allowed) {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    }

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true } // Return updated doc and re-check schema rules.
    ).select("-__v");
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  } catch (error) {
    next(error);
  }
};

// DELETE /api/products/:id (ADMIN ONLY)
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json({ message: "Product deleted", id: product._id });
  } catch (error) {
    next(error);
  }
};

// POST /api/products/bulk-upload (ADMIN ONLY) — File handling requirement (fs module)
// Reads a local CSV file from server/data/ line by line using fs.createReadStream.
// Expected CSV columns: name,description,category,price,size,stock
const bulkUploadProducts = async (req, res, next) => {
  try {
    // path.basename strips any "../" folders so a user can ONLY read files inside server/data/.
    const safeName = path.basename(req.body.filename || "sample-products.csv");
    const filePath = path.join(__dirname, "..", "data", safeName);
    if (!fs.existsSync(filePath)) return res.status(404).json({ message: `CSV file not found: ${safeName}` });

    const rl = readline.createInterface({ input: fs.createReadStream(filePath), crlfDelay: Infinity });
    const productsToInsert = [];
    let isHeader = true;

    for await (const line of rl) {
      if (!line.trim()) continue; // Skip empty lines.
      if (isHeader) { isHeader = false; continue; } // Skip header row.
      const [name, description, category, price, size, stock] = line.split(",").map((s) => s.trim());
      productsToInsert.push({
        name,
        description,
        category,
        price: Number(price),
        sizes: [{ size, stock: Number(stock) }],
        images: [],
      });
    }

    const inserted = await Product.insertMany(productsToInsert);
    res.status(201).json({ count: inserted.length, products: inserted });
  } catch (error) {
    next(error);
  }
};

module.exports = { getProducts, getProductById, createProduct, updateProduct, deleteProduct, bulkUploadProducts };
