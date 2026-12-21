import { Router } from "express";
import { getProduct, listProducts } from "../controllers/productController.js";
import requireDatabase from "../middleware/requireDatabase.js";
import { validateQuery } from "../utils/validate.js";
import { productQuerySchema } from "../validators/productQuery.js";

const router = Router();

router.get("/", validateQuery(productQuerySchema), requireDatabase, listProducts);
router.get("/:slugOrId", requireDatabase, getProduct);

export default router;
