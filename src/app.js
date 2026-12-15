const express = require("express");
const errorHandler = require("./middleware/errorHandler");
const cartRoutes = require("./routes/cart");
const orderRoutes = require("./routes/orders");
const productRoutes = require("./routes/products");

const app = express();

app.use(express.json());
app.get("/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use((req, res) => res.status(404).json({ error: "Route not found" }));
app.use(errorHandler);

module.exports = app;
