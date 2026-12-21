import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

function roundCurrency(amount) {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

async function findOrCreateCart(userId) {
  let cart = await Cart.findOne({ user: userId });
  if (cart) return cart;

  try {
    return await Cart.create({ user: userId, items: [] });
  } catch (error) {
    if (error.code !== 11000) throw error;
    return Cart.findOne({ user: userId });
  }
}

async function loadCart(userId) {
  const cart = await Cart.findOne({ user: userId }).populate({
    path: "items.product",
    select: "name slug price inventory images badge isActive category",
    populate: { path: "category", select: "name slug" },
  });

  if (!cart) {
    return { items: [], itemCount: 0, subtotal: 0 };
  }

  const availableItems = cart.items.filter(
    (item) => item.product && item.product.isActive,
  );
  if (availableItems.length !== cart.items.length) {
    cart.items = availableItems;
    await cart.save();
  }

  const items = availableItems.map((item) => ({
    product: item.product,
    quantity: item.quantity,
    lineTotal: roundCurrency(item.product.price * item.quantity),
  }));
  const itemCount = items.reduce((count, item) => count + item.quantity, 0);
  const subtotal = roundCurrency(
    items.reduce((total, item) => total + item.lineTotal, 0),
  );

  return { items, itemCount, subtotal };
}

function sendCart(res, cart) {
  res.status(200).json({ success: true, data: cart });
}

export const getCart = asyncHandler(async (req, res) => {
  sendCart(res, await loadCart(req.user._id));
});

export const addCartItem = asyncHandler(async (req, res) => {
  const { productId, quantity } = req.validatedBody;
  const product = await Product.findOne({ _id: productId, isActive: true });

  if (!product) {
    throw new ApiError(404, "Product not found.");
  }

  const cart = await findOrCreateCart(req.user._id);
  const existingItem = cart.items.find(
    (item) => item.product.toString() === product._id.toString(),
  );
  const nextQuantity = (existingItem?.quantity || 0) + quantity;

  if (nextQuantity > product.inventory) {
    throw new ApiError(409, "The requested quantity is not available in inventory.");
  }

  if (existingItem) {
    existingItem.quantity = nextQuantity;
  } else {
    cart.items.push({ product: product._id, quantity });
  }

  await cart.save();
  sendCart(res, await loadCart(req.user._id));
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const product = await Product.findOne({
    _id: req.params.productId,
    isActive: true,
  });
  if (!product) {
    throw new ApiError(404, "Product not found.");
  }

  const cart = await Cart.findOne({ user: req.user._id });
  const item = cart?.items.find(
    (cartItem) => cartItem.product.toString() === product._id.toString(),
  );
  if (!cart || !item) {
    throw new ApiError(404, "That product is not in your cart.");
  }

  const { quantity } = req.validatedBody;
  if (quantity > product.inventory) {
    throw new ApiError(409, "The requested quantity is not available in inventory.");
  }

  item.quantity = quantity;
  await cart.save();
  sendCart(res, await loadCart(req.user._id));
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    return sendCart(res, { items: [], itemCount: 0, subtotal: 0 });
  }

  cart.items = cart.items.filter(
    (item) => item.product.toString() !== req.params.productId,
  );
  await cart.save();
  sendCart(res, await loadCart(req.user._id));
});
