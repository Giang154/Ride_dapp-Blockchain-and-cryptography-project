import crypto from "node:crypto";
import { authConfig } from "../config/auth.js";

const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const sign = (value) => crypto.createHmac("sha256", authConfig.secret).update(value).digest("base64url");
const same = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

export function createToken(user) {
  const payload = { sub: user.username, role: user.role, iss: authConfig.issuer, exp: Math.floor(Date.now() / 1000) + authConfig.expiresInSeconds };
  const body = encode(payload);
  return `${body}.${sign(body)}`;
}

export function verifyToken(token) {
  const [body, signature] = String(token || "").split(".");
  if (!body || !signature || !same(sign(body), signature)) throw Object.assign(new Error("Invalid token"), { statusCode: 401 });
  let payload;
  try { payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")); } catch { throw Object.assign(new Error("Invalid token"), { statusCode: 401 }); }
  if (payload.iss !== authConfig.issuer || !payload.exp || payload.exp <= Math.floor(Date.now() / 1000)) {
    throw Object.assign(new Error("Token expired"), { statusCode: 401 });
  }
  return payload;
}

export function bearer(req) {
  const header = req.headers.authorization || "";
  return header.startsWith("Bearer ") ? header.slice(7) : "";
}

export function requireAuth(req, _res, roles = []) {
  const user = verifyToken(bearer(req));
  if (roles.length && !roles.includes(user.role)) throw Object.assign(new Error("Forbidden"), { statusCode: 403 });
  req.user = user;
  return user;
}