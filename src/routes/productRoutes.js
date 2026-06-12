import express from "express";
import { getPublicProduct, getPublicProducts } from "../controllers/productController.js";

const router = express.Router();
router.get("/", getPublicProducts);
router.get("/:id", getPublicProduct);

export default router;
