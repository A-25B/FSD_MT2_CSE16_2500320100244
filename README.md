# E-Commerce Product & Order Management API

REST API built with Node.js, Express, MongoDB, and Mongoose for the FSD Workshop 1 mid-term assessment.

## Features

- Product CRUD with the required product fields and validation.
- Shopping cart items associated with a `userName` and referenced product.
- Checkout creates an order snapshot, checks stock, and decrements inventory.
- Consistent JSON errors and appropriate HTTP status codes.

The Shopping Cart and Order endpoints follow the supplied Module 2 and Module 3 requirements. Checkout creates an order for the cart items belonging to the supplied `userName`.

## Setup

1. Install Node.js 20.19 or newer and run `npm install`.
2. Copy `.env.example` to `.env` and set `MONGODB_URI` to your MongoDB connection string.
3. Start the API with `npm start` (or `npm run dev` during development).

The default URI expects MongoDB running locally on port 27017.

## API

All responses use JSON except successful delete requests, which return `204 No Content`.

### Products

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/products` | Create a product |
| GET | `/api/products` | List products |
| GET | `/api/products/:id` | Get a product by ID |
| PUT | `/api/products/:id` | Update product details |
| DELETE | `/api/products/:id` | Delete a product |

Product fields: `productName` (string, required), `category` (string, required), `price` (number greater than zero, required), `stock` (non-negative number, defaults to `0`), and `description` (string, defaults to an empty string). `createdAt` is set automatically.

Example:

```json
{
  "productName": "Desk lamp",
  "category": "Lighting",
  "price": 24.99,
  "stock": 12,
  "description": "LED desk lamp"
}
```

### Shopping cart

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/cart` | Add/update a product (body: `userName`, `productId`, `quantity`) |
| GET | `/api/cart/:userName` | Retrieve a user's cart items |
| PUT | `/api/cart/:id` | Update a cart item's quantity (body: `quantity`) |
| DELETE | `/api/cart/:id` | Remove a cart item |

Each cart item stores `userName`, `productId` (a Product reference), `quantity`, and `addedAt`. Quantities must be positive integers and cannot exceed available product stock. Adding a product already in the cart increases its quantity.

### Orders

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/orders` | Place a new order from the user's cart (body: `{ "userName": "..." }`) |
| GET | `/api/orders` | Retrieve all orders (optional `?userName=...` filter) |
| GET | `/api/orders/:id` | Retrieve an order by ID |

Orders store `userName`, `products` (product reference, name, price, and quantity), `totalAmount`, `orderStatus` (string, initially `placed`), and `orderDate`. Inventory is decremented when an order is placed.

### Status codes

- `200` for successful reads and updates.
- `201` for successful creates.
- `204` for successful deletes.
- `400` for invalid input or malformed IDs.
- `404` when a requested resource does not exist.
- `409` when stock is insufficient or a duplicate resource conflicts.
- `500` for unexpected server errors.

## Testing

```sh
npm test
```