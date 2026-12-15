const assert = require("node:assert/strict");
const test = require("node:test");
const request = require("supertest");
const app = require("../src/app");
const Cart = require("../src/models/Cart");
const Order = require("../src/models/Order");

test("product creation requires productName, category, and price", async () => {
  const response = await request(app).post("/api/products").send({
    productName: "Desk lamp",
    category: "Lighting",
  });

  assert.equal(response.status, 400);
  assert.match(response.body.error, /price is required/);
});

test("product creation rejects non-positive prices and negative stock", async () => {
  const invalidPrice = await request(app).post("/api/products").send({
    productName: "Desk lamp",
    category: "Lighting",
    price: 0,
    stock: 2,
  });
  const invalidStock = await request(app).post("/api/products").send({
    productName: "Desk lamp",
    category: "Lighting",
    price: 10,
    stock: -1,
  });

  assert.equal(invalidPrice.status, 400);
  assert.match(invalidPrice.body.error, /greater than zero/);
  assert.equal(invalidStock.status, 400);
  assert.match(invalidStock.body.error, /non-negative number/);
});

test("cart item schema stores username, product reference, quantity, and addedAt", () => {
  assert.equal(Cart.schema.path("userName").instance, "String");
  assert.equal(Cart.schema.path("productId").options.ref, "Product");
  assert.equal(Cart.schema.path("quantity").instance, "Number");
  assert.equal(Cart.schema.path("addedAt").instance, "Date");
});

test("cart endpoints validate item input and IDs before database access", async () => {
  const invalidProduct = await request(app)
    .post("/api/cart")
    .send({ userName: "customer-1", productId: "not-an-object-id", quantity: 1 });
  const invalidQuantity = await request(app)
    .post("/api/cart")
    .send({ userName: "customer-1", productId: "507f1f77bcf86cd799439011", quantity: 0 });
  const invalidItemId = await request(app)
    .put("/api/cart/not-an-object-id")
    .send({ quantity: 1 });
  const invalidDeleteId = await request(app).delete("/api/cart/not-an-object-id");
  const invalidUserName = await request(app).get("/api/cart/%20");

  assert.equal(invalidProduct.status, 400);
  assert.equal(invalidQuantity.status, 400);
  assert.match(invalidQuantity.body.error, /positive integer/);
  assert.equal(invalidItemId.status, 400);
  assert.equal(invalidDeleteId.status, 400);
  assert.equal(invalidUserName.status, 400);
});

test("order schema matches Module 3 fields and stores product details", async () => {
  assert.equal(Order.schema.path("userName").instance, "String");
  assert.equal(Order.schema.path("products").schema.path("productId").options.ref, "Product");
  assert.equal(Order.schema.path("totalAmount").instance, "Number");
  assert.equal(Order.schema.path("orderStatus").instance, "String");
  assert.equal(Order.schema.path("orderDate").instance, "Date");

  const order = new Order({
    userName: "customer-1",
    products: [{
      productId: "507f1f77bcf86cd799439011",
      productName: "Desk lamp",
      price: 24.99,
      quantity: 2,
    }],
    totalAmount: 49.98,
  });
  await order.validate();
  assert.equal(order.orderStatus, "placed");
  assert.ok(order.orderDate instanceof Date);
  assert.equal(order.products[0].productName, "Desk lamp");
});

test("order retrieval rejects malformed IDs and order creation requires a username", async () => {
  const invalidId = await request(app).get("/api/orders/not-an-object-id");
  const missingUserName = await request(app).post("/api/orders").send({});

  assert.equal(invalidId.status, 400);
  assert.equal(missingUserName.status, 400);
  assert.match(missingUserName.body.error, /userName is required/);
});
