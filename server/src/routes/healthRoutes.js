import { Router } from "express";
import { getReadyStatus } from "../controllers/healthController.js";

const router = Router();

router.get("/", getReadyStatus);

export default router;
