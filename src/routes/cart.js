const express = require("express");
const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const asyncHandler = require("../utils/asyncHandler");
const HttpError = require("../utils/HttpError");

const router = express.Router();
const cartFields = ["userName", "productId", "quantity"];

function validateBody(body, allowedFields) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(400, "Request body must be a JSON object");
  }
  if (Object.keys(body).some((field) => !allowedFields.includes(field))) {
    throw new HttpError(400, "Request contains an unsupported cart field");
  }
}

function validateUserName(userName) {
  if (typeof userName !== "string" || !userName.trim()) {
    throw new HttpError(400, "userName is required");
  }
}

function validateId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new HttpError(400, "Invalid cart item ID");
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

router.post(
  "/",
  asyncHandler(async (req, res) => {
    validateBody(req.body, cartFields);
    validateUserName(req.body.userName);
    validateProductId(req.body.productId);
    validateQuantity(req.body.quantity);

    const product = await Product.findById(req.body.productId);
    if (!product) {
      throw new HttpError(404, "Product not found");
    }

    const userName = req.body.userName.trim();
    const existingItem = await Cart.findOne({ userName, productId: product._id });
    const nextQuantity = (existingItem?.quantity || 0) + req.body.quantity;
    if (nextQuantity > product.stock) {
      throw new HttpError(409, "Requested quantity exceeds available stock");
    }

    const cartItem = existingItem
      ? await Cart.findOneAndUpdate(
          { _id: existingItem._id, quantity: existingItem.quantity },
          { $set: { quantity: nextQuantity } },
          { new: true, runValidators: true },
        )
      : await Cart.create({
          userName,
          productId: product._id,
          quantity: req.body.quantity,
        });

    if (!cartItem) {
      throw new HttpError(409, "Cart item changed; retry the request");
    }
    await cartItem.populate("productId");
    res.status(201).json(cartItem);
  }),
);

router.get(
  "/:userName",
  asyncHandler(async (req, res) => {
    validateUserName(req.params.userName);
    const items = await Cart.find({ userName: req.params.userName.trim() })
      .populate("productId")
      .sort({ addedAt: 1 });
    res.json(items);
  }),
);

router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    validateBody(req.body, ["quantity"]);
    validateId(req.params.id);
    validateQuantity(req.body.quantity);

    const cartItem = await Cart.findById(req.params.id);
    if (!cartItem) {
      throw new HttpError(404, "Cart item not found");
    }

    const product = await Product.findById(cartItem.productId);
    if (!product) {
      throw new HttpError(404, "Product not found");
    }
    if (req.body.quantity > product.stock) {
      throw new HttpError(409, "Requested quantity exceeds available stock");
    }

    cartItem.quantity = req.body.quantity;
    await cartItem.save();
    await cartItem.populate("productId");
    res.json(cartItem);
  }),
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    validateId(req.params.id);
    const cartItem = await Cart.findByIdAndDelete(req.params.id);
    if (!cartItem) {
      throw new HttpError(404, "Cart item not found");
    }
    res.status(204).end();
  }),
);

module.exports = router;
