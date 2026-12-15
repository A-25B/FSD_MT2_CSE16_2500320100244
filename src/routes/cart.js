const express = require("express");
const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const asyncHandler = require("../utils/asyncHandler");
const HttpError = require("../utils/HttpError");

const router = express.Router();

function validateUserId(userId) {
  if (typeof userId !== "string" || !userId.trim()) {
    throw new HttpError(400, "userId is required");
  }
}

function validateBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(400, "Request body must be a JSON object");
  }
}

function validateProductId(productId) {
  if (!mongoose.isValidObjectId(productId)) {
    throw new HttpError(400, "Invalid product ID");
  }
}

function validateQuantity(quantity) {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new HttpError(400, "quantity must be a positive integer");
  }
}

router.get(
  "/:userId",
  asyncHandler(async (req, res) => {
    validateBody(req.body);
    validateUserId(req.params.userId);
    const cart = await Cart.findOne({ userId: req.params.userId }).populate("items.product");
    if (!cart) {
      throw new HttpError(404, "Cart not found");
    }
    res.json(cart);
  }),
);

router.post(
  "/:userId/items",
  asyncHandler(async (req, res) => {
    validateBody(req.body);
    validateUserId(req.params.userId);
    validateProductId(req.body.productId);
    validateQuantity(req.body.quantity);

    const product = await Product.findById(req.body.productId);
    if (!product) {
      throw new HttpError(404, "Product not found");
    }

    let cart = await Cart.findOne({ userId: req.params.userId });
    if (!cart) {
      cart = new Cart({ userId: req.params.userId, items: [] });
    }
    const item = cart.items.find((entry) => entry.product.equals(product._id));
    const nextQuantity = (item?.quantity || 0) + req.body.quantity;
    if (nextQuantity > product.stock) {
      throw new HttpError(409, "Requested quantity exceeds available stock");
    }
    if (item) {
      item.quantity = nextQuantity;
    } else {
      cart.items.push({ product: product._id, quantity: req.body.quantity });
    }
    await cart.save();
    await cart.populate("items.product");
    res.status(201).json(cart);
  }),
);

router.put(
  "/:userId/items/:productId",
  asyncHandler(async (req, res) => {
    validateUserId(req.params.userId);
    validateProductId(req.params.productId);
    validateQuantity(req.body.quantity);

    const product = await Product.findById(req.params.productId);
    if (!product) {
      throw new HttpError(404, "Product not found");
    }
    if (req.body.quantity > product.stock) {
      throw new HttpError(409, "Requested quantity exceeds available stock");
    }
    const cart = await Cart.findOne({ userId: req.params.userId });
    if (!cart) {
      throw new HttpError(404, "Cart not found");
    }
    const item = cart.items.find((entry) => entry.product.equals(product._id));
    if (!item) {
      throw new HttpError(404, "Product is not in the cart");
    }
    item.quantity = req.body.quantity;
    await cart.save();
    await cart.populate("items.product");
    res.json(cart);
  }),
);

router.delete(
  "/:userId/items/:productId",
  asyncHandler(async (req, res) => {
    validateUserId(req.params.userId);
    validateProductId(req.params.productId);
    const cart = await Cart.findOne({ userId: req.params.userId });
    if (!cart) {
      throw new HttpError(404, "Cart not found");
    }
    const previousLength = cart.items.length;
    cart.items = cart.items.filter((item) => !item.product.equals(req.params.productId));
    if (cart.items.length === previousLength) {
      throw new HttpError(404, "Product is not in the cart");
    }
    await cart.save();
    res.status(204).end();
  }),
);

router.delete(
  "/:userId",
  asyncHandler(async (req, res) => {
    validateUserId(req.params.userId);
    const result = await Cart.deleteOne({ userId: req.params.userId });
    if (!result.deletedCount) {
      throw new HttpError(404, "Cart not found");
    }
    res.status(204).end();
  }),
);

module.exports = router;
