import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { config } from "../config/env.js";

const emptyData = () => ({
  drivers: [],
  rides: [],
  complaints: [],
  emergencies: [],
  auditLogs: [],
  settings: { currency: "ETH", network: "hardhat-local" },
});

async function ensureFile() {
  await fs.mkdir(path.dirname(config.dataFile), { recursive: true });
  try { await fs.access(config.dataFile); } catch { await write(emptyData()); }
}

async function read() {
  await ensureFile();
  return JSON.parse(await fs.readFile(config.dataFile, "utf8"));
}

async function write(data) {
  await fs.mkdir(path.dirname(config.dataFile), { recursive: true });
  await fs.writeFile(config.dataFile, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  return data;
}

export const adminModel = {
  all: read,
  async list(collection) { return (await read())[collection] || []; },
  async settings() { return (await read()).settings; },
  async addAudit(entry) {
    const data = await read();
    const item = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), ...entry };
    data.auditLogs.unshift(item);
    await write(data);
    return item;
  },
  async replace(collection, items) {
    const data = await read();
    data[collection] = items;
    await write(data);
    return data[collection];
  },
};