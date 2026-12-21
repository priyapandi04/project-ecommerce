import { randomBytes, randomUUID } from "node:crypto";
import mongoose from "mongoose";
import Cart from "../models/Cart.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

function roundCurrency(amount) {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

function createOrderNumber() {
  return `MOR-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString("hex").toUpperCase()}`;
}

export const checkout = asyncHandler(async (req, res) => {
  const session = await mongoose.startSession();
  let createdOrder;

  try {
    await session.withTransaction(async () => {
      const cart = await Cart.findOne({ user: req.user._id })
        .session(session)
        .populate("items.product");

      if (!cart?.items.length) {
        throw new ApiError(400, "Your cart is empty.");
      }

      const orderItems = [];
      let subtotal = 0;

      for (const item of cart.items) {
        const product = item.product;
        if (!product || !product.isActive) {
          throw new ApiError(409, "A product in your cart is no longer available.");
        }

        const stockUpdate = await Product.updateOne(
          {
            _id: product._id,
            isActive: true,
            inventory: { $gte: item.quantity },
          },
          { $inc: { inventory: -item.quantity } },
          { session },
        );

        if (stockUpdate.modifiedCount !== 1) {
          throw new ApiError(409, `${product.name} does not have enough inventory.`);
        }

        const unitPrice = roundCurrency(product.price);
        const lineTotal = roundCurrency(unitPrice * item.quantity);
        subtotal = roundCurrency(subtotal + lineTotal);
        orderItems.push({
          product: product._id,
          name: product.name,
          slug: product.slug,
          image: product.images[0]?.url || "",
          unitPrice,
          quantity: item.quantity,
        });
      }

      const order = new Order({
        orderNumber: createOrderNumber(),
        user: req.user._id,
        items: orderItems,
        shippingAddress: req.validatedBody.shippingAddress,
        subtotal,
        total: subtotal,
        status: "paid",
        payment: {
          method: "mock",
          status: "paid",
          reference: `MOCK-${randomUUID()}`,
        },
      });

      createdOrder = await order.save({ session });
      cart.items = [];
      await cart.save({ session });
    });
  } finally {
    await session.endSession();
  }

  res.status(201).json({
    success: true,
    data: createdOrder,
  });
});

export const listOrders = asyncHandler(async (req, res) => {
  const { page, limit } = req.validatedQuery;
  const filter = { user: req.user._id };
  const [orders, totalItems] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Order.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: orders,
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
    },
  });
});

export const getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({
    orderNumber: req.params.orderNumber,
    user: req.user._id,
  }).lean();
  if (!order) {
    throw new ApiError(404, "Order not found.");
  }

  res.status(200).json({ success: true, data: order });
});

export const getOrderTracking = asyncHandler(async (req, res) => {
  const order = await Order.findOne({
    orderNumber: req.params.orderNumber,
    user: req.user._id,
  })
    .select("orderNumber status trackingNumber updatedAt")
    .lean();
  if (!order) {
    throw new ApiError(404, "Order not found.");
  }

  res.status(200).json({ success: true, data: order });
});
