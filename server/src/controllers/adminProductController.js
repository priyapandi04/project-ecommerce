import Category from "../models/Category.js";
import Product from "../models/Product.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function findActiveCategory(categoryId) {
  const category = await Category.findOne({ _id: categoryId, isActive: true })
    .select("_id")
    .lean();
  if (!category) {
    throw new ApiError(400, "Choose an active category for this product.");
  }
  return category._id;
}

export const listAdminProducts = asyncHandler(async (req, res) => {
  const { search, category, includeInactive, page, limit } = req.validatedQuery;
  const filter = {};
  if (includeInactive !== "true") filter.isActive = true;
  if (category) {
    const categoryDoc = await Category.findOne({ slug: category }).select("_id").lean();
    filter.category = categoryDoc?._id || null;
  }
  if (search) {
    const expression = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: expression }, { slug: expression }, { description: expression }];
  }

  const [products, totalItems] = await Promise.all([
    Product.find(filter)
      .populate("category", "name slug isActive")
      .sort({ createdAt: -1 })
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

export const getAdminProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.productId)
    .populate("category", "name slug isActive")
    .lean();
  if (!product) throw new ApiError(404, "Product not found.");
  res.status(200).json({ success: true, data: product });
});

export const createProduct = asyncHandler(async (req, res) => {
  const { categoryId, ...fields } = req.validatedBody;
  const category = await findActiveCategory(categoryId);
  const product = await Product.create({ ...fields, category });
  const populated = await product.populate("category", "name slug");
  res.status(201).json({ success: true, data: populated });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const updates = { ...req.validatedBody };
  if (updates.categoryId) {
    updates.category = await findActiveCategory(updates.categoryId);
    delete updates.categoryId;
  }
  if (updates.isActive === true && !updates.category) {
    const existing = await Product.findById(req.params.productId).select("category").lean();
    if (!existing) throw new ApiError(404, "Product not found.");
    updates.category = await findActiveCategory(existing.category.toString());
  }

  const product = await Product.findByIdAndUpdate(
    req.params.productId,
    { $set: updates },
    { returnDocument: "after", runValidators: true },
  ).populate("category", "name slug");
  if (!product) throw new ApiError(404, "Product not found.");
  res.status(200).json({ success: true, data: product });
});

export const updateProductInventory = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(
    req.params.productId,
    { $set: { inventory: req.validatedBody.inventory } },
    { returnDocument: "after", runValidators: true },
  )
    .populate("category", "name slug")
    .lean();
  if (!product) throw new ApiError(404, "Product not found.");
  res.status(200).json({ success: true, data: product });
});

export const archiveProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(
    req.params.productId,
    { $set: { isActive: false } },
    { returnDocument: "after" },
  ).lean();
  if (!product) throw new ApiError(404, "Product not found.");
  res.status(200).json({
    success: true,
    data: { id: product._id, isActive: product.isActive },
  });
});
