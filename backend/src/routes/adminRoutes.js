import { adminController } from "../controllers/adminController.js";
import { authController } from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";

const collections = new Set(["drivers", "rides", "complaints", "emergencies", "auditLogs"]);

export function adminRoutes(req, res) {
  const path = new URL(req.url, "http://127.0.0.1").pathname;
  if (req.method === "POST" && path === "/api/auth/login") return authController.login(req, res);
  if (req.method === "GET" && path === "/api/auth/me") return authController.me(req, res);
  if (req.method === "POST" && path === "/api/auth/logout") return authController.logout(req, res);
  if (path.startsWith("/api/admin/")) requireAuth(req, res, ["admin"]);
  if (req.method === "GET" && path === "/api/admin/overview") return adminController.overview(req, res);
  if (req.method === "POST" && path === "/api/admin/audit") return adminController.audit(req, res);
  const match = path.match(/^\/api\/admin\/(drivers|rides|complaints|emergencies|auditLogs)$/);
  if (req.method === "GET" && match && collections.has(match[1])) {
    req.params = { collection: match[1] };
    return adminController.collection(req, res);
  }
  return false;
}