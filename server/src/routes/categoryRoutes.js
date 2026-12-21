import { Router } from "express";
import { listCategories } from "../controllers/categoryController.js";
import requireDatabase from "../middleware/requireDatabase.js";

const router = Router();

router.get("/", requireDatabase, listCategories);

export default router;
