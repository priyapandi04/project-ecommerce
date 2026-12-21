import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

const allowedTransitions = {
  pending: ["paid", "cancelled"],
  paid: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export const listAdminOrders = asyncHandler(async (req, res) => {
  const { status, page, limit } = req.validatedQuery;
  const filter = status ? { status } : {};
  const [orders, totalItems] = await Promise.all([
    Order.find(filter)
      .populate("user", "name email")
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

export const updateAdminOrder = asyncHandler(async (req, res) => {
  const session = await mongoose.startSession();
  let updatedOrder;

  try {
    await session.withTransaction(async () => {
      const order = await Order.findOne({
        orderNumber: req.params.orderNumber,
      }).session(session);
      if (!order) throw new ApiError(404, "Order not found.");

      const { status, trackingNumber } = req.validatedBody;
      if (status !== order.status && !allowedTransitions[order.status]?.includes(status)) {
        throw new ApiError(
          409,
          `An order cannot move from ${order.status} to ${status}.`,
        );
      }

      if (status === "cancelled" && order.status !== "cancelled") {
        for (const item of order.items) {
          if (item.product) {
            await Product.updateOne(
              { _id: item.product },
              { $inc: { inventory: item.quantity } },
              { session },
            );
          }
        }
      }

      order.status = status;
      if (trackingNumber !== undefined) {
        order.trackingNumber = trackingNumber;
      }
      updatedOrder = await order.save({ session });
    });
  } finally {
    await session.endSession();
  }

  res.status(200).json({ success: true, data: updatedOrder });
});
