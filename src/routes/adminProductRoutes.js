import express from "express";
import { body } from "express-validator";
import {
  createProduct,
  deleteProduct,
  getAdminProducts,
  toggleProductStatus,
  updateProduct,
} from "../controllers/productController.js";
import { protect } from "../middlewares/authMiddleware.js";
import { upload } from "../middlewares/uploadMiddleware.js";

const router = express.Router();
const productRules = [
  body("name").trim().notEmpty().withMessage("Product name is required"),
  body("price").isFloat({ gt: 0 }).withMessage("Price must be greater than 0"),
  body("category").trim().notEmpty().withMessage("Category is required"),
  body("description").trim().notEmpty().withMessage("Description is required"),
  body("stockStatus")
    .optional()
    .isIn(["In Stock", "Out of Stock", "Pre Order"])
    .withMessage("Invalid stock status"),
];

router.use(protect);
router.get("/", getAdminProducts);
router.post("/", upload.single("imageFile"), productRules, createProduct);
router.put("/:id", upload.single("imageFile"), productRules, updateProduct);
router.delete("/:id", deleteProduct);
router.patch("/:id/toggle-status", toggleProductStatus);

export default router;
