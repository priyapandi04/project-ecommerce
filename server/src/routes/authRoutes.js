import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import authenticate from "../middleware/authenticate.js";
import { getCurrentUser, login, logout, register } from "../controllers/authController.js";
import { validateBody } from "../utils/validateBody.js";
import { loginSchema, registerSchema } from "../validators/auth.js";
import ApiError from "../utils/ApiError.js";

const router = Router();
const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler(req, res, next) {
    next(new ApiError(429, "Too many sign-in attempts. Please try again later."));
  },
});

router.post("/register", authRateLimit, validateBody(registerSchema), register);
router.post("/login", authRateLimit, validateBody(loginSchema), login);
router.post("/logout", authenticate, logout);
router.get("/me", authenticate, getCurrentUser);

export default router;
