import crypto from "node:crypto";
import { authConfig } from "../config/auth.js";
import { createToken, requireAuth } from "../middleware/auth.js";
import { json } from "./adminController.js";

const digest = (value) => crypto.createHash("sha256").update(String(value || "")).digest("hex");

export const authController = {
  login(req, res) {
    const { username, password } = req.body || {};
    const passwordHash = digest(password);
    const user = authConfig.users.find((item) => item.username === username && crypto.timingSafeEqual(Buffer.from(item.passwordHash), Buffer.from(passwordHash)));
    if (!user) return json(res, 401, { success: false, error: "Invalid username or password" });
    return json(res, 200, { success: true, tokenType: "Bearer", expiresIn: authConfig.expiresInSeconds, token: createToken(user), user: { username: user.username, role: user.role } });
  },
  me(req, res) {
    const user = requireAuth(req, res);
    return json(res, 200, { success: true, user: { username: user.sub, role: user.role, expiresAt: user.exp } });
  },
  logout(_req, res) {
    return json(res, 200, { success: true, message: "Logout complete. Delete the Bearer token on the client." });
  },
};