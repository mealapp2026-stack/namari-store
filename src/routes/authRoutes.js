import express from "express";
import { body } from "express-validator";
import { getMe, login, register } from "../controllers/authController.js";
import { protect } from "../middlewares/authMiddleware.js";

const router = express.Router();
const emailRule = body("email").isEmail().withMessage("Enter a valid email address").normalizeEmail();
const passwordRule = body("password").notEmpty().withMessage("Password is required");

router.post("/login", [emailRule, passwordRule], login);
router.post(
  "/register",
  [
    body("name").trim().notEmpty().withMessage("Name is required"),
    emailRule,
    body("password").isLength({ min: 8 }).withMessage("Password must be at least 8 characters"),
  ],
  register,
);
router.get("/me", protect, getMe);

export default router;
