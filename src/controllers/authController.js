import asyncHandler from "express-async-handler";
import { validationResult } from "express-validator";
import User from "../models/User.js";
import { generateToken } from "../utils/generateToken.js";

const validationError = (req, res) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return false;
  res.status(422).json({ message: errors.array()[0].msg, errors: errors.array() });
  return true;
};

const authResponse = (user) => ({
  token: generateToken(user._id),
  user: { id: user._id, name: user.name, email: user.email, role: user.role },
});

export const login = asyncHandler(async (req, res) => {
  if (validationError(req, res)) return;
  const email = req.body.email.toLowerCase();
  const user = await User.findOne({ email }).select("+password");

  if (!user || !(await user.comparePassword(req.body.password))) {
    res.status(401);
    throw new Error("Invalid email or password");
  }

  res.json(authResponse(user));
});

export const register = asyncHandler(async (req, res) => {
  if (process.env.NODE_ENV === "production") {
    res.status(403);
    throw new Error("Admin registration is disabled in production");
  }
  if (validationError(req, res)) return;

  const user = await User.create(req.body);
  res.status(201).json(authResponse(user));
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
    },
  });
});
