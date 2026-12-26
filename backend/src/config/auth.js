import crypto from "node:crypto";

const hash = (value) => crypto.createHash("sha256").update(value).digest("hex");

export const authConfig = {
  issuer: "chainride-admin-api",
  secret: process.env.AUTH_SECRET || "change-this-local-secret-before-production",
  expiresInSeconds: Number(process.env.AUTH_EXPIRES_SECONDS || 3600),
  users: [
    { username: process.env.AUTH_ADMIN_USER || "admin", passwordHash: hash(process.env.AUTH_ADMIN_PASSWORD || "Admin123"), role: "admin" },
    { username: process.env.AUTH_VIEWER_USER || "viewer", passwordHash: hash(process.env.AUTH_VIEWER_PASSWORD || "Viewer123"), role: "viewer" },
  ],
};