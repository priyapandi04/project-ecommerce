import Category from "../models/Category.js";
import asyncHandler from "../utils/asyncHandler.js";

export const listCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({ isActive: true })
    .select("name slug description image sortOrder")
    .sort({ sortOrder: 1, name: 1 })
    .lean();

  res.status(200).json({
    success: true,
    data: categories,
  });
});
