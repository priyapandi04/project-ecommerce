import jwt from "jsonwebtoken";
import ApiError from "./ApiError.js";

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new ApiError(503, "Authentication is not configured. Set a JWT_SECRET of at least 32 characters.");
  }
  return secret;
}

export function signAuthToken(user) {
  return jwt.sign(
    { tokenVersion: user.tokenVersion },
    getSecret(),
    {
      subject: user._id.toString(),
      expiresIn: process.env.JWT_EXPIRES_IN || "1d",
    },
  );
}

export function verifyAuthToken(token) {
  try {
    return jwt.verify(token, getSecret());
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(401, "Your session is invalid or has expired. Please sign in again.");
  }
}
