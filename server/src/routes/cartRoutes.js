import { Router } from "express";
import authenticate from "../middleware/authenticate.js";
import {
  addCartItem,
  getCart,
  removeCartItem,
  updateCartItem,
} from "../controllers/cartController.js";
import { validateBody } from "../utils/validateBody.js";
import { addCartItemSchema, updateCartItemSchema } from "../validators/cart.js";
import ApiError from "../utils/ApiError.js";

const router = Router();

function validateProductId(req, res, next) {
  if (!/^[a-f\d]{24}$/i.test(req.params.productId)) {
    return next(new ApiError(400, "A valid product ID is required."));
  }
  next();
}

router.use(authenticate);
router.get("/", getCart);
router.post("/items", validateBody(addCartItemSchema), addCartItem);
router.patch(
  "/items/:productId",
  validateProductId,
  validateBody(updateCartItemSchema),
  updateCartItem,
);
router.delete("/items/:productId", validateProductId, removeCartItem);

export default router;
