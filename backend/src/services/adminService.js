import { adminModel } from "../models/adminModel.js";

const open = (items) => items.filter((item) => !["closed", "completed", "resolved", "cancelled"].includes(String(item.status).toLowerCase()));

export const adminService = {
  async overview() {
    const data = await adminModel.all();
    return {
      generatedAt: new Date().toISOString(),
      totals: {
        drivers: data.drivers.length,
        pendingDrivers: data.drivers.filter((x) => String(x.status).toLowerCase() === "pending").length,
        rides: data.rides.length,
        activeRides: open(data.rides).length,
        complaints: data.complaints.length,
        openComplaints: open(data.complaints).length,
        emergencies: data.emergencies.length,
        openEmergencies: open(data.emergencies).length,
      },
      settings: data.settings,
    };
  },
  async collection(name) { return adminModel.list(name); },
  async audit(payload) {
    if (!payload?.action) throw Object.assign(new Error("action is required"), { statusCode: 400 });
    return adminModel.addAudit({ action: payload.action, actor: payload.actor || "unknown", metadata: payload.metadata || {} });
  },
};