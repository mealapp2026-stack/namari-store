import { mkdirSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const backendRoot = fileURLToPath(new URL("../../", import.meta.url));

export const uploadDirectory = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.resolve(backendRoot, "uploads");

mkdirSync(uploadDirectory, { recursive: true });
