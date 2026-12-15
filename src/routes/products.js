const express = require("express");
const mongoose = require("mongoose");
const Product = require("../models/Product");
const asyncHandler = require("../utils/asyncHandler");
const HttpError = require("../utils/HttpError");

const router = express.Router();
const productFields = ["productName", "category", "price", "stock", "description"];

function validateProductInput(body, { partial = false } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(400, "Request body must be a JSON object");
  }

  for (const field of ["productName", "category", "price"]) {
    if ((!partial || body[field] !== undefined) && body[field] === undefined) {
      throw new HttpError(400, `${field} is required`);
    }
  }

  if (body.productName !== undefined && (typeof body.productName !== "string" || !body.productName.trim())) {
    throw new HttpError(400, "productName must be a non-empty string");
  }
  if (body.category !== undefined && (typeof body.category !== "string" || !body.category.trim())) {
    throw new HttpError(400, "category must be a non-empty string");
  }
  if (body.price !== undefined && (typeof body.price !== "number" || !Number.isFinite(body.price) || body.price <= 0)) {
    throw new HttpError(400, "price must be a number greater than zero");
  }
  if (body.stock !== undefined && (typeof body.stock !== "number" || !Number.isFinite(body.stock) || body.stock < 0)) {
    throw new HttpError(400, "stock must be a non-negative number");
  }
  if (body.description !== undefined && typeof body.description !== "string") {
    throw new HttpError(400, "description must be a string");
  }
  if (Object.keys(body).some((field) => !productFields.includes(field))) {
    throw new HttpError(400, "Request contains an unsupported product field");
  }
}

function validateId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new HttpError(400, "Invalid product ID");
  }
}

router.post(
  "/",
  asyncHandler(async (req, res) => {
    validateProductInput(req.body);
    const product = await Product.create(req.body);
    res.status(201).json(product);
  }),
);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  }),
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    validateId(req.params.id);
    const product = await Product.findById(req.params.id);
    if (!product) {
      throw new HttpError(404, "Product not found");
    }
    res.json(product);
  }),
);

router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    validateId(req.params.id);
    validateProductInput(req.body, { partial: true });
    if (Object.keys(req.body).length === 0) {
      throw new HttpError(400, "Provide at least one product field to update");
    }
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!product) {
      throw new HttpError(404, "Product not found");
    }
    res.json(product);
  }),
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    validateId(req.params.id);
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      throw new HttpError(404, "Product not found");
    }
    res.status(204).end();
  }),
);

module.exports = router;
