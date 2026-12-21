import { Router } from "express";
import authenticate from "../middleware/authenticate.js";
import {
  checkout,
  getOrder,
  getOrderTracking,
  listOrders,
} from "../controllers/orderController.js";
import { validateBody } from "../utils/validateBody.js";
import { validateQuery } from "../utils/validate.js";
import { checkoutSchema } from "../validators/order.js";
import { z } from "zod";

const router = Router();
const orderQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

router.use(authenticate);
router.post("/", validateBody(checkoutSchema), checkout);
router.get("/", validateQuery(orderQuerySchema), listOrders);
router.get("/:orderNumber/tracking", getOrderTracking);
router.get("/:orderNumber", getOrder);

export default router;
