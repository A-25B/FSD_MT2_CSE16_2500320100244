const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  productName: {
    type: String,
    required: [true, "productName is required"],
    trim: true,
  },
  category: {
    type: String,
    required: [true, "category is required"],
    trim: true,
  },
  price: {
    type: Number,
    required: [true, "price is required"],
    min: [Number.EPSILON, "price must be greater than zero"],
  },
  stock: {
    type: Number,
    default: 0,
    min: [0, "stock cannot be negative"],
  },
  description: {
    type: String,
    default: "",
    trim: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Product", productSchema);
