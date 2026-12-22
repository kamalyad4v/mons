// controllers/orderController.js
// Handles checkout (cart -> order), ownership-checked order views, admin management,
// and streaming CSV export using Node's built-in stream module (Module 7).

const { Readable } = require("stream");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const Order = require("../models/Order");

const VALID_STATUSES = ["placed", "shipped", "delivered", "cancelled"];

// POST /api/orders (AUTH) — Convert logged-in user's cart into an order
const placeOrder = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ userId: req.user.id });
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: "Your cart is empty" });
    }

    // STEP 1: Re-validate stock for EVERY item BEFORE making any database writes.
    // Another shopper may have bought the last pair after this item was added to the cart.
    const verifiedItems = [];
    for (const item of cart.items) {
      const product = await Product.findById(item.productId);
      if (!product) return res.status(400).json({ message: "One of the products no longer exists" });

      const sizeEntry = product.sizes.find((s) => s.size === item.size);
      if (!sizeEntry || sizeEntry.stock < item.quantity) {
        return res.status(400).json({ message: `Insufficient stock for ${product.name} (size ${item.size})` });
      }
      verifiedItems.push({ product, sizeEntry, quantity: item.quantity });
    }

    // STEP 2: Decrement stock and build the order snapshot using DB prices (never client prices).
    const orderItems = [];
    let totalAmount = 0;
    for (const { product, sizeEntry, quantity } of verifiedItems) {
      sizeEntry.stock -= quantity;
      await product.save();
      orderItems.push({
        productId: product._id,
        name: product.name, // Snapshot name so later edits don't rewrite history.
        size: sizeEntry.size,
        quantity,
        price: product.price, // Snapshot DB price so future price changes don't affect old orders.
      });
      totalAmount += product.price * quantity;
    }

    // STEP 3: Save the order (including delivery details) and clear the cart.
    const { shippingAddress = "", phone = "" } = req.body || {};
    const order = await Order.create({
      userId: req.user.id,
      items: orderItems,
      totalAmount,
      status: "placed",
      shippingAddress: String(shippingAddress).trim(),
      phone: String(phone).trim(),
    });
    cart.items = [];
    await cart.save();

    res.status(201).json(order);
  } catch (error) {
    next(error);
  }
};

// GET /api/orders (AUTH) — Ownership: strictly filtered to req.user.id
const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ userId: req.user.id }).select("-__v").sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    next(error);
  }
};

// GET /api/orders/:id (AUTH) — Ownership check returns 404 (not 403) so we don't leak existence
const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, userId: req.user.id }).select("-__v");
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json(order);
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/orders (ADMIN ONLY) — All orders, paginated
const getAllOrders = async (req, res, next) => {
  try {
    const pageNum = Math.max(1, Number(req.query.page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const [orders, total] = await Promise.all([
      Order.find().select("-__v").populate("userId", "name email")
        .sort({ createdAt: -1 }).skip((pageNum - 1) * limitNum).limit(limitNum),
      Order.countDocuments(),
    ]);
    res.json({ orders, page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/admin/orders/:id/status (ADMIN ONLY)
const updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ message: `Status must be one of: ${VALID_STATUSES.join(", ")}` });
    }
    const order = await Order.findByIdAndUpdate(
      req.params.id, { status }, { new: true, runValidators: true }
    ).select("-__v");
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json(order);
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/orders/export (ADMIN ONLY) — Streams orders as CSV using Readable piped to res
const exportOrdersCsv = async (req, res, next) => {
  try {
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", 'attachment; filename="orders.csv"');

    // Async generator yields one CSV line at a time straight from a MongoDB cursor
    // instead of loading every order into memory as one giant string.
    async function* generateCsvRows() {
      yield "orderId,customerEmail,itemCount,totalAmount,status,createdAt\n";
      const cursor = Order.find().populate("userId", "email").sort({ createdAt: -1 }).cursor();
      for await (const order of cursor) {
        const email = (order.userId && order.userId.email) || "unknown";
        yield `${order._id},${email},${order.items.length},${order.totalAmount},${order.status},${order.createdAt.toISOString()}\n`;
      }
    }

    const csvStream = Readable.from(generateCsvRows());
    csvStream.on("error", (err) => {
      console.error("CSV stream error:", err.message);
      if (!res.headersSent) next(err);
      else res.end();
    });
    csvStream.pipe(res);
  } catch (error) {
    next(error);
  }
};

module.exports = { placeOrder, getMyOrders, getOrderById, getAllOrders, updateOrderStatus, exportOrdersCsv };
