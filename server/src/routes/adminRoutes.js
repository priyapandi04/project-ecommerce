import { Router } from "express";
import { getAdminOverview } from "../controllers/adminController.js";
import {
  archiveCategory,
  createCategory,
  listAdminCategories,
  updateCategory,
} from "../controllers/adminCategoryController.js";
import {
  listAdminOrders,
  updateAdminOrder,
} from "../controllers/adminOrderController.js";
import {
  archiveProduct,
  createProduct,
  getAdminProduct,
  listAdminProducts,
  updateProduct,
  updateProductInventory,
} from "../controllers/adminProductController.js";
import authenticate from "../middleware/authenticate.js";
import requireAdmin from "../middleware/requireAdmin.js";
import validateObjectId from "../middleware/validateObjectId.js";
import { validateBody } from "../utils/validateBody.js";
import { validateQuery } from "../utils/validate.js";
import {
  adminOrderQuerySchema,
  adminProductQuerySchema,
  createCategorySchema,
  createProductSchema,
  inventorySchema,
  updateCategorySchema,
  updateOrderStatusSchema,
  updateProductSchema,
} from "../validators/admin.js";

const router = Router();

router.use(authenticate, requireAdmin);
router.get("/overview", getAdminOverview);

router.get("/products", validateQuery(adminProductQuerySchema), listAdminProducts);
router.post("/products", validateBody(createProductSchema), createProduct);
router.get("/products/:productId", validateObjectId("productId"), getAdminProduct);
router.patch(
  "/products/:productId/inventory",
  validateObjectId("productId"),
  validateBody(inventorySchema),
  updateProductInventory,
);
router.patch(
  "/products/:productId",
  validateObjectId("productId"),
  validateBody(updateProductSchema),
  updateProduct,
);
router.delete("/products/:productId", validateObjectId("productId"), archiveProduct);

router.get("/categories", listAdminCategories);
router.post("/categories", validateBody(createCategorySchema), createCategory);
router.patch(
  "/categories/:categoryId",
  validateObjectId("categoryId"),
  validateBody(updateCategorySchema),
  updateCategory,
);
router.delete(
  "/categories/:categoryId",
  validateObjectId("categoryId"),
  archiveCategory,
);

router.get("/orders", validateQuery(adminOrderQuerySchema), listAdminOrders);
router.patch(
  "/orders/:orderNumber",
  validateBody(updateOrderStatusSchema),
  updateAdminOrder,
);

export default router;
