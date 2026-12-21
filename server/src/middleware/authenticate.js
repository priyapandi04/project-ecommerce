import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import { getAuthToken } from "../utils/cookies.js";
import { verifyAuthToken } from "../utils/jwt.js";
import asyncHandler from "../utils/asyncHandler.js";

const authenticate = asyncHandler(async (req, res, next) => {
  const token = getAuthToken(req);
  if (!token) {
    throw new ApiError(401, "Please sign in to continue.");
  }

  const payload = verifyAuthToken(token);
  const user = await User.findById(payload.sub)
    .select("name email role isActive tokenVersion")
    .lean();

  if (!user || !user.isActive || user.tokenVersion !== payload.tokenVersion) {
    throw new ApiError(401, "Your session is no longer valid. Please sign in again.");
  }

  req.user = user;
  next();
});

export default authenticate;
