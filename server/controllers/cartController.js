// controllers/cartController.js
// Manages the logged-in user's cart ONLY.
// SECURITY: We NEVER read a userId or cartId from req.body or req.params —
// ownership is guaranteed by always querying with req.user.id from the verified JWT.

const Cart = require("../models/Cart");
const Product = require("../models/Product");

// Helper: find the logged-in user's cart, or create an empty one on first access.
const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ userId });
  if (!cart) cart = await Cart.create({ userId, items: [] });
  return cart;
};

// GET /api/cart
const getCart = async (req, res, next) => {
  try {
    const cart = await getOrCreateCart(req.user.id);
    await cart.populate("items.productId", "name price category sizes images");
    res.json(cart);
  } catch (error) {
    next(error);
  }
};

// POST /api/cart/items - body: { productId, size, quantity }
const addCartItem = async (req, res, next) => {
  try {
    const { productId, size, quantity = 1 } = req.body;
    const qty = Number(quantity);

    if (!productId || !size || qty < 1) {
      return res.status(400).json({ message: "productId, size, and quantity (>= 1) are required" });
    }

    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: "Product not found" });

    // Check stock availability for the requested size before allowing it in the cart.
    const sizeEntry = product.sizes.find((s) => s.size === size);
    if (!sizeEntry) return res.status(400).json({ message: `Size "${size}" not available for this product` });

    const cart = await getOrCreateCart(req.user.id);
    const existingItem = cart.items.find(
      (item) => item.productId.toString() === productId && item.size === size
    );
    const newQty = (existingItem ? existingItem.quantity : 0) + qty;

    if (newQty > sizeEntry.stock) {
      return res.status(400).json({ message: `Only ${sizeEntry.stock} left in stock for size ${size}` });
    }

    if (existingItem) existingItem.quantity = newQty;
    else cart.items.push({ productId, size, quantity: qty });

    await cart.save();
    await cart.populate("items.productId", "name price category sizes images");
    res.status(201).json(cart);
  } catch (error) {
    next(error);
  }
};

// PATCH /api/cart/items/:productId - body: { size, quantity }
const updateCartItem = async (req, res, next) => {
  try {
    const { size, quantity } = req.body;
    const qty = Number(quantity);
    if (qty < 1) return res.status(400).json({ message: "Quantity must be at least 1" });

    const cart = await Cart.findOne({ userId: req.user.id });
    if (!cart) return res.status(404).json({ message: "Cart not found" });

    const item = cart.items.find(
      (i) => i.productId.toString() === req.params.productId && (!size || i.size === size)
    );
    if (!item) return res.status(404).json({ message: "Item not found in cart" });

    const product = await Product.findById(item.productId);
    const sizeEntry = product && product.sizes.find((s) => s.size === item.size);
    if (!sizeEntry || qty > sizeEntry.stock) {
      return res.status(400).json({ message: `Insufficient stock for size ${item.size}` });
    }

    item.quantity = qty;
    await cart.save();
    await cart.populate("items.productId", "name price category sizes images");
    res.json(cart);
  } catch (error) {
    next(error);
  }
};

// DELETE /api/cart/items/:productId (optional ?size= query to remove a specific size only)
const removeCartItem = async (req, res, next) => {
  try {
    const size = req.query.size || req.body?.size;
    const cart = await Cart.findOne({ userId: req.user.id });
    if (!cart) return res.status(404).json({ message: "Cart not found" });

    cart.items = cart.items.filter(
      (i) => !(i.productId.toString() === req.params.productId && (!size || i.size === size))
    );
    await cart.save();
    await cart.populate("items.productId", "name price category sizes images");
    res.json(cart);
  } catch (error) {
    next(error);
  }
};

module.exports = { getCart, addCartItem, updateCartItem, removeCartItem };
