# E-Commerce Product & Order Management API

REST API built with Node.js, Express, MongoDB, and Mongoose for the FSD Workshop 1 mid-term assessment.

## Features

- Product CRUD with the required product fields and validation.
- Shopping carts grouped by `userId`, with add, update, remove, and clear operations.
- Checkout creates an order snapshot, checks stock, and decrements inventory.
- Consistent JSON errors and appropriate HTTP status codes.

The supplied photos show all Product Management requirements but only the Shopping Cart module heading. Cart and order routes below therefore use a straightforward assumption: each cart belongs to a `userId`; `POST /api/orders` checks out that user's cart.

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
| GET | `/api/cart/:userId` | Get a user's cart |
| POST | `/api/cart/:userId/items` | Add a product (body: `productId`, `quantity`) |
| PUT | `/api/cart/:userId/items/:productId` | Set item quantity (body: `quantity`) |
| DELETE | `/api/cart/:userId/items/:productId` | Remove an item |
| DELETE | `/api/cart/:userId` | Clear the cart |

Cart quantities must be positive integers and cannot exceed available product stock.

### Orders

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/orders` | Place an order (body: `{ "userId": "..." }`) from the user's current cart |
| GET | `/api/orders?userId=...` | List orders, optionally filtered by user |
| GET | `/api/orders/:id` | Get an order by ID |

Orders store a snapshot of product names and prices at checkout, and inventory is decremented when an order is placed.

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