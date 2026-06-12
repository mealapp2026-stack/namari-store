import fs from "fs/promises";
import path from "path";
import asyncHandler from "express-async-handler";
import { validationResult } from "express-validator";
import { uploadDirectory } from "../config/paths.js";
import Product from "../models/Product.js";

const parseSpecifications = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((item) => item.key && item.value) : [];
  } catch {
    return [];
  }
};

const imageUrl = (req) =>
  req.file ? `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}` : null;

const deleteLocalImage = async (url) => {
  if (!url?.includes("/uploads/")) return;
  const filename = url.split("/uploads/").pop();
  try {
    await fs.unlink(path.resolve(uploadDirectory, filename));
  } catch (error) {
    if (error.code !== "ENOENT") console.error("Image cleanup failed:", error.message);
  }
};

const validate = (req, res) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return false;
  res.status(422).json({ message: errors.array()[0].msg, errors: errors.array() });
  return true;
};

const normalizedPayload = (req) => ({
  name: req.body.name,
  description: req.body.description,
  price: Number(req.body.price),
  category: req.body.category,
  brand: req.body.brand || "",
  stockStatus: req.body.stockStatus || "In Stock",
  specifications: parseSpecifications(req.body.specifications),
  ...(req.body.isFeatured !== undefined && {
    isFeatured: String(req.body.isFeatured) === "true",
  }),
  ...(req.body.isActive !== undefined && {
    isActive: String(req.body.isActive) === "true",
  }),
});

export const getPublicProducts = asyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 12, 1), 50);
  const filter = { isActive: true };

  if (req.query.category && req.query.category !== "All") filter.category = req.query.category;
  if (req.query.featured === "true") filter.isFeatured = true;
  if (req.query.search) {
    filter.$or = [
      { name: { $regex: req.query.search, $options: "i" } },
      { brand: { $regex: req.query.search, $options: "i" } },
      { description: { $regex: req.query.search, $options: "i" } },
    ];
  }

  const sortMap = {
    newest: { createdAt: -1 },
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    name: { name: 1 },
  };
  const sort = sortMap[req.query.sort] || sortMap.newest;
  const [products, total, categories] = await Promise.all([
    Product.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
    Product.countDocuments(filter),
    Product.distinct("category", { isActive: true }),
  ]);

  res.json({
    products,
    categories: categories.sort(),
    pagination: { page, pages: Math.ceil(total / limit), total, limit },
  });
});

export const getPublicProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, isActive: true });
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }
  res.json(product);
});

export const getAdminProducts = asyncHandler(async (req, res) => {
  const products = await Product.find().sort({ createdAt: -1 });
  const [total, active, featured] = await Promise.all([
    Product.countDocuments(),
    Product.countDocuments({ isActive: true }),
    Product.countDocuments({ isFeatured: true }),
  ]);
  res.json({
    products,
    stats: { total, active, inactive: total - active, featured },
  });
});

export const createProduct = asyncHandler(async (req, res) => {
  if (validate(req, res)) return;
  const uploadedImage = imageUrl(req);
  if (!uploadedImage && !req.body.image) {
    res.status(422);
    throw new Error("Product image is required");
  }

  const product = await Product.create({
    ...normalizedPayload(req),
    image: uploadedImage || req.body.image,
    images: uploadedImage ? [uploadedImage] : [req.body.image],
    isActive: req.body.isActive === undefined ? true : String(req.body.isActive) === "true",
  });
  res.status(201).json(product);
});

export const updateProduct = asyncHandler(async (req, res) => {
  if (validate(req, res)) return;
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }

  const uploadedImage = imageUrl(req);
  const oldImage = product.image;
  Object.assign(product, normalizedPayload(req));
  if (uploadedImage) {
    product.image = uploadedImage;
    product.images = [uploadedImage, ...product.images.filter((item) => item !== oldImage)];
  } else if (req.body.image) {
    product.image = req.body.image;
  }

  await product.save();
  if (uploadedImage) await deleteLocalImage(oldImage);
  res.json(product);
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }
  await product.deleteOne();
  await Promise.all(product.images.map(deleteLocalImage));
  res.json({ message: "Product deleted" });
});

export const toggleProductStatus = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }
  product.isActive = !product.isActive;
  await product.save();
  res.json(product);
});
