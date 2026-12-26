import path from "node:path";

export const config = {
  port: Number(process.env.PORT || 4000),
  host: process.env.HOST || "127.0.0.1",
  dataFile: process.env.DATA_FILE || path.resolve(process.cwd(), "data/admin.json"),
  corsOrigin: process.env.CORS_ORIGIN || "http://127.0.0.1:5173",
};