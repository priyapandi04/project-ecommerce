import Category from "../models/Category.js";
import mongoose from "mongoose";
import Product from "../models/Product.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

export const listAdminCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find()
    .sort({ sortOrder: 1, name: 1 })
    .lean();
  res.status(200).json({ success: true, data: categories });
});

export const createCategory = asyncHandler(async (req, res) => {
  const category = await Category.create(req.validatedBody);
  res.status(201).json({ success: true, data: category });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndUpdate(
    req.params.categoryId,
    { $set: req.validatedBody },
    { returnDocument: "after", runValidators: true },
  );
  if (!category) throw new ApiError(404, "Category not found.");
  res.status(200).json({ success: true, data: category });
});

export const archiveCategory = asyncHandler(async (req, res) => {
  const session = await mongoose.startSession();
  let category;
  try {
    await session.withTransaction(async () => {
      category = await Category.findByIdAndUpdate(
        req.params.categoryId,
        { $set: { isActive: false } },
        { returnDocument: "after", session },
      );
      if (!category) throw new ApiError(404, "Category not found.");

      await Product.updateMany(
        { category: category._id },
        { $set: { isActive: false } },
        { session },
      );
    });
  } finally {
    await session.endSession();
  }

  res.status(200).json({
    success: true,
    data: { id: category._id, isActive: category.isActive },
  });
});
