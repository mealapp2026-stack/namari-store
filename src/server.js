import "dotenv/config";
import cors from "cors";
import express from "express";
import morgan from "morgan";
import { connectDB } from "./config/db.js";
import { uploadDirectory } from "./config/paths.js";
import { validateEnvironment } from "./config/validateEnv.js";
import { errorHandler, notFound } from "./middlewares/errorMiddleware.js";
import adminProductRoutes from "./routes/adminProductRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import productRoutes from "./routes/productRoutes.js";

const app = express();
app.set("trust proxy", 1);

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim());

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));
app.use("/uploads", express.static(uploadDirectory));

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/admin/products", adminProductRoutes);
app.use(notFound);
app.use(errorHandler);

const port = process.env.PORT || 5001;

const startServer = async () => {
  try {
    validateEnvironment();
    await connectDB();
    app.listen(port, "0.0.0.0", () => console.log(`API running on port ${port}`));
  } catch (error) {
    console.error(`Server startup failed: ${error.message}`);
    if (error.name === "MongooseServerSelectionError") {
      console.error(
        "Check MONGODB_URI and confirm MongoDB Atlas Network Access permits connections from Render.",
      );
    }
    process.exit(1);
  }
};

startServer();
