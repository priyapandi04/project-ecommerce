import Category from "../models/Category.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";

export const getAdminOverview = asyncHandler(async (req, res) => {
  const [productCount, categoryCount, orderCount, customerCount, inventoryCount, sales] =
    await Promise.all([
      Product.countDocuments({ isActive: true }),
      Category.countDocuments({ isActive: true }),
      Order.countDocuments(),
      User.countDocuments({ role: "customer", isActive: true }),
      Product.countDocuments({ isActive: true, inventory: { $lte: 5 } }),
      Order.aggregate([
        { $match: { "payment.status": "paid" } },
        { $group: { _id: null, total: { $sum: "$total" } } },
      ]),
    ]);

  res.status(200).json({
    success: true,
    data: {
      productCount,
      categoryCount,
      orderCount,
      customerCount,
      lowInventoryCount: inventoryCount,
      paidSales: sales[0]?.total || 0,
    },
  });
});
