const assert = require("node:assert/strict");
const test = require("node:test");
const request = require("supertest");
const app = require("../src/app");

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

test("cart rejects invalid product IDs and non-positive quantities", async () => {
  const invalidProduct = await request(app)
    .post("/api/cart/customer-1/items")
    .send({ productId: "not-an-object-id", quantity: 1 });
  const invalidQuantity = await request(app)
    .post("/api/cart/customer-1/items")
    .send({ productId: "507f1f77bcf86cd799439011", quantity: 0 });

  assert.equal(invalidProduct.status, 400);
  assert.equal(invalidQuantity.status, 400);
  assert.match(invalidQuantity.body.error, /positive integer/);
});
