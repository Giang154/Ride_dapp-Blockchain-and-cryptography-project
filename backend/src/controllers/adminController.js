import { adminService } from "../services/adminService.js";

const json = (res, status, body) => {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
  return true;
};

export const adminController = {
  async overview(_req, res) { return json(res, 200, { success: true, data: await adminService.overview() }); },
  async collection(req, res) { return json(res, 200, { success: true, data: await adminService.collection(req.params.collection) }); },
  async audit(req, res) {
    return json(res, 201, { success: true, data: await adminService.audit({ ...req.body, actor: req.user.sub }) });
  },
};

export { json };