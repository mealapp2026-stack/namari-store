import mongoose from "mongoose";

const specificationSchema = new mongoose.Schema(
  {
    key: { type: String, trim: true },
    value: { type: String, trim: true },
  },
  { _id: false },
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0.01 },
    category: { type: String, required: true, trim: true },
    brand: { type: String, trim: true, default: "" },
    image: { type: String, required: true },
    imagePublicId: { type: String, default: "" },
    images: [{ type: String }],
    specifications: [specificationSchema],
    stockStatus: {
      type: String,
      enum: ["In Stock", "Out of Stock", "Pre Order"],
      default: "In Stock",
    },
    isActive: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
  },
  { timestamps: true },
);

productSchema.index({ name: "text", description: "text", brand: "text" });
productSchema.index({ isActive: 1, category: 1, createdAt: -1 });

export default mongoose.model("Product", productSchema);
