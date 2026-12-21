import mongoose from "mongoose";
import Category from "../models/Category.js";
import Product from "../models/Product.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getSort(sort) {
  const sortOptions = {
    featured: { isFeatured: -1, createdAt: -1 },
    price_asc: { price: 1, _id: 1 },
    price_desc: { price: -1, _id: 1 },
    rating: { ratingAverage: -1, ratingCount: -1 },
    newest: { createdAt: -1 },
  };

  return sortOptions[sort];
}

export const listProducts = asyncHandler(async (req, res) => {
  const { search, category, minPrice, maxPrice, sort, page, limit } = req.validatedQuery;
  const filter = { isActive: true };

  if (category) {
    const matchingCategory = await Category.findOne({
      slug: category.toLowerCase(),
      isActive: true,
    })
      .select("_id")
      .lean();
    filter.category = matchingCategory?._id || null;
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = minPrice;
    if (maxPrice !== undefined) filter.price.$lte = maxPrice;
  }

  if (search) {
    const expression = new RegExp(escapeRegex(search), "i");
    const matchingCategories = await Category.find({
      isActive: true,
      name: expression,
    })
      .select("_id")
      .lean();

    filter.$or = [
      { name: expression },
      { description: expression },
      { category: { $in: matchingCategories.map((item) => item._id) } },
    ];
  }

  const [products, totalItems] = await Promise.all([
    Product.find(filter)
      .populate("category", "name slug")
      .sort(getSort(sort))
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: products,
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
    },
  });
});

export const getProduct = asyncHandler(async (req, res) => {
  const { slugOrId } = req.params;
  const lookup = mongoose.isValidObjectId(slugOrId)
    ? { _id: slugOrId, isActive: true }
    : { slug: slugOrId.toLowerCase(), isActive: true };
  const product = await Product.findOne(lookup)
    .populate("category", "name slug")
    .lean();

  if (!product) {
    throw new ApiError(404, "Product not found.");
  }

  res.status(200).json({
    success: true,
    data: product,
  });
});
