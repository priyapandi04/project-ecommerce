import bcrypt from "bcryptjs";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { authCookieName, getAuthCookieOptions } from "../utils/cookies.js";
import { signAuthToken } from "../utils/jwt.js";

function getRounds() {
  const rounds = Number(process.env.BCRYPT_ROUNDS || 12);
  return Number.isInteger(rounds) && rounds >= 10 && rounds <= 15 ? rounds : 12;
}

function sendAuthenticated(res, user, statusCode) {
  const token = signAuthToken(user);
  const cookieOptions = getAuthCookieOptions();

  res.cookie(authCookieName, token, {
    ...cookieOptions,
    maxAge: 24 * 60 * 60 * 1000,
  });
  res.status(statusCode).json({
    success: true,
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    },
  });
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.validatedBody;
  const passwordHash = await bcrypt.hash(password, getRounds());
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
  });

  sendAuthenticated(res, user, 201);
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.validatedBody;
  const user = await User.findOne({ email: email.toLowerCase(), isActive: true })
    .select("+passwordHash");

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new ApiError(401, "Email or password is incorrect.");
  }

  sendAuthenticated(res, user, 200);
});

export const logout = asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } });
  res.clearCookie(authCookieName, getAuthCookieOptions());
  res.status(200).json({
    success: true,
    data: { message: "You have been signed out." },
  });
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
      },
    },
  });
});
