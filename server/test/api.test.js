import assert from "node:assert/strict";
import test from "node:test";
import request from "supertest";
import app from "../src/app.js";

test("liveness endpoint reports the API process is running", async () => {
  const response = await request(app).get("/health/live");

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, {
    success: true,
    data: { status: "live" },
  });
});

test("readiness endpoint reports an unavailable database", async () => {
  const response = await request(app).get("/api/v1/health");

  assert.equal(response.status, 503);
  assert.equal(response.body.data.database, "disconnected");
});

test("product list rejects an unsupported sort option", async () => {
  const response = await request(app).get("/api/v1/products?sort=arbitrary");

  assert.equal(response.status, 400);
  assert.equal(response.body.error.message, "Invalid query parameters.");
});

test("registration rejects attempts to set protected fields", async () => {
  const response = await request(app)
    .post("/api/v1/auth/register")
    .send({
      name: "Sample Customer",
      email: "customer@example.test",
      password: "example-password",
      role: "admin",
    });

  assert.equal(response.status, 400);
  assert.equal(response.body.error.message, "Invalid request body.");
});

test("malformed JSON receives a client error response", async () => {
  const response = await request(app)
    .post("/api/v1/auth/login")
    .set("Content-Type", "application/json")
    .send('{"email":');

  assert.equal(response.status, 400);
  assert.equal(response.body.error.message, "Request body contains invalid JSON.");
});

test("cart and order endpoints require authentication", async () => {
  const cartResponse = await request(app).get("/api/v1/cart");
  const orderResponse = await request(app).get("/api/v1/orders");

  assert.equal(cartResponse.status, 401);
  assert.equal(orderResponse.status, 401);
});

test("unknown API routes return a consistent not-found response", async () => {
  const response = await request(app).get("/api/v1/not-a-route");

  assert.equal(response.status, 404);
  assert.equal(response.body.success, false);
  assert.match(response.body.error.message, /Route not found/);
});
