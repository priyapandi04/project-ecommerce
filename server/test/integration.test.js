import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import request from "supertest";
import app from "../src/app.js";
import { connectToDatabase } from "../src/config/database.js";
import Cart from "../src/models/Cart.js";
import Category from "../src/models/Category.js";
import Order from "../src/models/Order.js";
import Product from "../src/models/Product.js";
import User from "../src/models/User.js";

test(
  "Atlas auth, cart, checkout, and order workflow",
  { skip: process.env.RUN_DB_INTEGRATION_TESTS !== "true" },
  async () => {
    await connectToDatabase();
    const category = await Category.findOne({ isActive: true });
    assert.ok(category, "Seed the catalog before running the database workflow test.");

    const suffix = randomUUID();
    const email = `checkout-${suffix}@example.test`;
    const adminEmail = `admin-${suffix}@example.test`;
    const adminCategorySlug = `integration-category-${suffix}`;
    const adminProductSlug = `integration-admin-product-${suffix}`;
    const product = await Product.create({
      name: "Integration Test Product",
      slug: `integration-test-${suffix}`,
      description: "Temporary product for the authenticated order workflow test.",
      price: 19.99,
      category: category._id,
      images: [{ url: "https://example.test/test-product.png", alt: "Test product" }],
      inventory: 3,
      isActive: true,
    });
    let user;
    let adminUser;
    let adminCategory;
    let adminProduct;

    try {
      const agent = request.agent(app);
      const registerResponse = await agent.post("/api/v1/auth/register").send({
        name: "Integration Test Customer",
        email,
        password: "correct-horse-battery",
      });

      assert.equal(registerResponse.status, 201);
      assert.equal(registerResponse.body.data.user.role, "customer");
      assert.equal(registerResponse.body.data.user.email, email);
      assert.equal(JSON.stringify(registerResponse.body).includes("passwordHash"), false);
      const initialCookie = registerResponse.headers["set-cookie"][0].split(";")[0];

      user = await User.findOne({ email }).select("_id");
      assert.ok(user);

      const currentUser = await agent.get("/api/v1/auth/me");
      assert.equal(currentUser.status, 200);
      assert.equal(currentUser.body.data.user.id, user._id.toString());

      const rejectedStock = await agent.post("/api/v1/cart/items").send({
        productId: product._id.toString(),
        quantity: 4,
      });
      assert.equal(rejectedStock.status, 409);

      const addedItem = await agent.post("/api/v1/cart/items").send({
        productId: product._id.toString(),
        quantity: 2,
      });
      assert.equal(addedItem.status, 200);
      assert.equal(addedItem.body.data.subtotal, 39.98);

      const updatedCart = await agent
        .patch(`/api/v1/cart/items/${product._id}`)
        .send({ quantity: 1 });
      assert.equal(updatedCart.status, 200);
      assert.equal(updatedCart.body.data.items[0].quantity, 1);

      const removedItem = await agent.delete(`/api/v1/cart/items/${product._id}`);
      assert.equal(removedItem.status, 200);
      assert.equal(removedItem.body.data.itemCount, 0);

      const addedAgain = await agent.post("/api/v1/cart/items").send({
        productId: product._id.toString(),
        quantity: 2,
      });
      assert.equal(addedAgain.body.data.itemCount, 2);

      const checkoutResponse = await agent.post("/api/v1/orders").send({
        shippingAddress: {
          fullName: "Integration Test Customer",
          addressLine1: "1 Test Street",
          city: "Test City",
          region: "Test Region",
          postalCode: "12345",
          country: "Test Country",
        },
      });
      assert.equal(checkoutResponse.status, 201);
      assert.equal(checkoutResponse.body.data.status, "paid");
      assert.equal(checkoutResponse.body.data.payment.method, "mock");
      assert.equal(checkoutResponse.body.data.total, 39.98);
      const orderNumber = checkoutResponse.body.data.orderNumber;

      const remainingCart = await agent.get("/api/v1/cart");
      assert.equal(remainingCart.body.data.itemCount, 0);

      const orderHistory = await agent.get("/api/v1/orders");
      assert.equal(orderHistory.body.pagination.totalItems, 1);
      const tracking = await agent.get(`/api/v1/orders/${orderNumber}/tracking`);
      assert.equal(tracking.body.data.status, "paid");

      const customerAdminResponse = await agent.get("/api/v1/admin/overview");
      assert.equal(customerAdminResponse.status, 403);

      adminUser = await User.create({
        name: "Integration Test Administrator",
        email: adminEmail,
        passwordHash: await bcrypt.hash("integration-admin-password", 10),
        role: "admin",
      });
      const adminAgent = request.agent(app);
      const adminLogin = await adminAgent.post("/api/v1/auth/login").send({
        email: adminEmail,
        password: "integration-admin-password",
      });
      assert.equal(adminLogin.status, 200);
      assert.equal(adminLogin.body.data.user.role, "admin");

      const overview = await adminAgent.get("/api/v1/admin/overview");
      assert.equal(overview.status, 200);
      assert.ok(overview.body.data.orderCount >= 1);

      const categoryResponse = await adminAgent.post("/api/v1/admin/categories").send({
        name: "Integration Category",
        slug: adminCategorySlug,
        description: "Temporary category for admin CRUD verification.",
      });
      assert.equal(categoryResponse.status, 201);
      adminCategory = categoryResponse.body.data;

      const productResponse = await adminAgent.post("/api/v1/admin/products").send({
        name: "Integration Admin Product",
        slug: adminProductSlug,
        description: "Temporary product for admin CRUD verification.",
        price: 12.5,
        categoryId: adminCategory._id,
        images: [{ url: "https://example.test/admin-product.png" }],
        inventory: 2,
      });
      assert.equal(productResponse.status, 201);
      adminProduct = productResponse.body.data;

      const inventoryResponse = await adminAgent
        .patch(`/api/v1/admin/products/${adminProduct._id}/inventory`)
        .send({ inventory: 9 });
      assert.equal(inventoryResponse.status, 200);
      assert.equal(inventoryResponse.body.data.inventory, 9);

      const productUpdate = await adminAgent
        .patch(`/api/v1/admin/products/${adminProduct._id}`)
        .send({ price: 15 });
      assert.equal(productUpdate.status, 200);
      assert.equal(productUpdate.body.data.price, 15);

      const archivedProduct = await adminAgent.delete(
        `/api/v1/admin/products/${adminProduct._id}`,
      );
      assert.equal(archivedProduct.status, 200);
      assert.equal(archivedProduct.body.data.isActive, false);

      const archivedCategory = await adminAgent.delete(
        `/api/v1/admin/categories/${adminCategory._id}`,
      );
      assert.equal(archivedCategory.status, 200);
      assert.equal(archivedCategory.body.data.isActive, false);

      const processingOrder = await adminAgent
        .patch(`/api/v1/admin/orders/${orderNumber}`)
        .send({ status: "processing" });
      assert.equal(processingOrder.status, 200);

      const shippedOrder = await adminAgent
        .patch(`/api/v1/admin/orders/${orderNumber}`)
        .send({ status: "shipped", trackingNumber: "TEST-TRACK-123" });
      assert.equal(shippedOrder.status, 200);
      const updatedTracking = await agent.get(`/api/v1/orders/${orderNumber}/tracking`);
      assert.equal(updatedTracking.body.data.status, "shipped");
      assert.equal(updatedTracking.body.data.trackingNumber, "TEST-TRACK-123");

      const logoutResponse = await agent.post("/api/v1/auth/logout");
      assert.equal(logoutResponse.status, 200);
      const revokedCookieResponse = await request(app)
        .get("/api/v1/auth/me")
        .set("Cookie", initialCookie);
      assert.equal(revokedCookieResponse.status, 401);

      const loginResponse = await agent.post("/api/v1/auth/login").send({
        email,
        password: "correct-horse-battery",
      });
      assert.equal(loginResponse.status, 200);
      assert.equal(loginResponse.body.data.user.id, user._id.toString());
    } finally {
      if (user) {
        await Cart.deleteOne({ user: user._id });
        await Order.deleteMany({ user: user._id });
        await User.deleteOne({ _id: user._id });
      }
      if (adminUser) await User.deleteOne({ _id: adminUser._id });
      if (adminProduct) await Product.deleteOne({ _id: adminProduct._id });
      if (adminCategory) await Category.deleteOne({ _id: adminCategory._id });
      await Product.deleteOne({ _id: product._id });
      await mongoose.disconnect();
    }
  },
);
