import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";
import Cart from "../src/models/Cart.js";
import Order from "../src/models/Order.js";
import Product from "../src/models/Product.js";
import User from "../src/models/User.js";
import { productQuerySchema } from "../src/validators/productQuery.js";

test("user schema normalizes email and defaults to the customer role", async () => {
  const user = new User({
    name: "Sample Customer",
    email: "CUSTOMER@example.com",
    passwordHash: "hashed-password",
  });

  assert.equal(user.email, "customer@example.com");
  assert.equal(user.role, "customer");
  await user.validate();
});

test("product schema rejects negative prices and fractional inventory", async () => {
  const product = new Product({
    name: "Sample Product",
    slug: "sample-product",
    description: "A sample item.",
    price: -1,
    category: new mongoose.Types.ObjectId(),
    inventory: 1.5,
  });

  await assert.rejects(() => product.validate(), mongoose.Error.ValidationError);
});

test("cart schema requires positive whole-number quantities", async () => {
  const cart = new Cart({
    user: new mongoose.Types.ObjectId(),
    items: [{ product: new mongoose.Types.ObjectId(), quantity: 0 }],
  });

  await assert.rejects(() => cart.validate(), mongoose.Error.ValidationError);
});

test("order schema rejects empty item lists", async () => {
  const order = new Order({
    orderNumber: "MOR-TEST-1",
    user: new mongoose.Types.ObjectId(),
    items: [],
    shippingAddress: {
      fullName: "Sample Customer",
      addressLine1: "1 Main Street",
      city: "Sample City",
      region: "Sample Region",
      postalCode: "12345",
      country: "Sample Country",
    },
    subtotal: 0,
    total: 0,
  });

  await assert.rejects(() => order.validate(), mongoose.Error.ValidationError);
});

test("product query applies pagination defaults and rejects inverted price bounds", () => {
  const validQuery = productQuerySchema.parse({});
  assert.equal(validQuery.page, 1);
  assert.equal(validQuery.limit, 12);
  assert.equal(validQuery.sort, "featured");

  const invalidQuery = productQuerySchema.safeParse({ minPrice: "50", maxPrice: "20" });
  assert.equal(invalidQuery.success, false);
});
