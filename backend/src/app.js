import http from "node:http";
import { config } from "./config/env.js";
import { adminRoutes } from "./routes/adminRoutes.js";
import { json } from "./controllers/adminController.js";

const MAX_BODY_BYTES = 1_000_000;

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (Buffer.byteLength(raw) > MAX_BODY_BYTES) {
        reject(Object.assign(new Error("Payload too large"), { statusCode: 413 }));
        req.destroy();
      }
    });
    req.on("end", () => {
      if (!raw) return resolve({});
      try { return resolve(JSON.parse(raw)); } catch {
        return reject(Object.assign(new Error("Invalid JSON"), { statusCode: 400 }));
      }
    });
    req.on("error", reject);
  });
}

function setCors(req, res) {
  const requestOrigin = req.headers.origin;
  const allowedOrigins = config.corsOrigin.split(",").map((origin) => origin.trim());
  if (requestOrigin && allowedOrigins.includes(requestOrigin)) res.setHeader("Access-Control-Allow-Origin", requestOrigin);
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Max-Age", "86400");
}

export function createApp() {
  return http.createServer(async (req, res) => {
    setCors(req, res);
    if (req.method === "OPTIONS") return res.writeHead(204).end();

    try {
      const path = new URL(req.url, `http://${config.host}`).pathname;
      if (req.method === "GET" && path === "/api/health") {
        return json(res, 200, { success: true, service: "chainride-admin-api", uptime: process.uptime() });
      }
      if (req.method === "POST") req.body = await readBody(req);
      if (await adminRoutes(req, res)) return;
      return json(res, 404, { success: false, error: "Route not found" });
    } catch (error) {
      if (res.headersSent) return res.end();
      return json(res, error.statusCode || 500, { success: false, error: error.message || "Internal server error" });
    }
  });
}