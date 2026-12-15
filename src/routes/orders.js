const express = require("express");
const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Order = require("../models/Order");
const Product = require("../models/Product");
const asyncHandler = require("../utils/asyncHandler");
const HttpError = require("../utils/HttpError");

const router = express.Router();

router.post(
  "/",
  asyncHandler(async (req, res) => {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      throw new HttpError(400, "Request body must be a JSON object");
    }
    const { userId } = req.body;
    if (typeof userId !== "string" || !userId.trim()) {
      throw new HttpError(400, "userId is required");
    }

    const cart = await Cart.findOne({ userId });
    if (!cart || cart.items.length === 0) {
      throw new HttpError(404, "A non-empty cart is required to place an order");
    }

    const orderItems = [];
    for (const item of cart.items) {
      const product = await Product.findById(item.product);
      if (!product) {
        throw new HttpError(409, "A product in the cart is no longer available");
      }
      if (product.stock < item.quantity) {
        throw new HttpError(409, `Insufficient stock for ${product.productName}`);
      }
      orderItems.push({
        product: product._id,
        productName: product.productName,
        price: product.price,
        quantity: item.quantity,
      });
    }

    const decremented = [];
    let order;
    try {
      for (const item of orderItems) {
        const result = await Product.updateOne(
          { _id: item.product, stock: { $gte: item.quantity } },
          { $inc: { stock: -item.quantity } },
        );
        if (result.modifiedCount !== 1) {
          throw new HttpError(409, `Insufficient stock for ${item.productName}`);
        }
        decremented.push(item);
      }

      order = await Order.create({
        userId: userId.trim(),
        items: orderItems,
        totalAmount: orderItems.reduce((total, item) => total + item.price * item.quantity, 0),
      });
      const result = await Cart.deleteOne({ _id: cart._id });
      if (!result.deletedCount) {
        throw new HttpError(409, "Cart changed while checkout was being completed");
      }
    } catch (error) {
      if (order) {
        await Order.deleteOne({ _id: order._id });
      }
      for (const item of decremented) {
        await Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } });
      }
      throw error;
    }

    res.status(201).json(order);
  }),
);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.userId !== undefined) {
      if (typeof req.query.userId !== "string" || !req.query.userId.trim()) {
        throw new HttpError(400, "userId must be a non-empty string");
      }
      filter.userId = req.query.userId.trim();
    }
    const orders = await Order.find(filter).sort({ createdAt: -1 });
    res.json(orders);
  }),
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new HttpError(400, "Invalid order ID");
    }
    const order = await Order.findById(req.params.id);
    if (!order) {
      throw new HttpError(404, "Order not found");
    }
    res.json(order);
  }),
);

module.exports = router;
