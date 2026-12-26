import { keccak256, toUtf8Bytes } from "ethers";

export const short = (a) => a.slice(0, 6) + "…" + a.slice(-4);

// Thứ tự phải khớp với contract (0 = Motorbike ... 6 = 7-seat Premium)
export const VEHICLES = [
  { name: "Xe máy", type: "bike", tier: "Tiêu chuẩn", factor: 1, note: "Nhanh và gọn cho một hành khách" },
  { name: "Xe máy Plus", type: "bike", tier: "Plus", factor: 1.3, note: "Ưu tiên đón khách" },
  { name: "Xe 4 chỗ", type: "car", tier: "Tiêu chuẩn", factor: 2, note: "Thoải mái cho nhóm nhỏ" },
  { name: "Xe 4 chỗ Plus", type: "car", tier: "Plus", factor: 2.4, note: "Ưu tiên đón khách" },
  { name: "Xe 4 chỗ Premium", type: "car", tier: "Premium", factor: 3, note: "Xe mới, tài xế được đánh giá cao" },
  { name: "Xe 7 chỗ", type: "van", tier: "Tiêu chuẩn", factor: 2.5, note: "Rộng rãi cho gia đình và hành lý" },
  { name: "Xe 7 chỗ Premium", type: "van", tier: "Premium", factor: 3.5, note: "Xe mới, tài xế được đánh giá cao" },
];

export const FAMILIES = [
  { type: "bike", title: "Xe máy", text: "Nhanh và gọn cho một người, phù hợp khi di chuyển trong giờ cao điểm." },
  { type: "car", title: "Xe 4 chỗ", text: "Thoải mái cho nhóm nhỏ và các chuyến đi trong thành phố." },
  { type: "van", title: "Xe 7 chỗ", text: "Phù hợp cho gia đình, nhóm đông người và nhiều hành lý." },
];

export const LICENCE_CLASSES = ["A1", "A2", "B1", "B2", "C", "D", "E"];
export const licenceFits = (cls, type) => (type === "bike" ? cls.startsWith("A") : !cls.startsWith("A"));

export const PHOTO_SLOTS = [
  { key: "portrait", label: "Ảnh chân dung", hint: "Rõ khuôn mặt, nền đơn giản", required: true },
  { key: "idFront", label: "CCCD mặt trước", hint: "Nhìn rõ cả bốn góc", required: true },
  { key: "idBack", label: "CCCD mặt sau", hint: "Nhìn rõ cả bốn góc", required: true },
  { key: "licence", label: "Bằng lái xe", hint: "Mặt trước có ảnh chân dung", required: true },
  { key: "vehicleReg", label: "Đăng ký xe", hint: "Giấy chứng nhận đăng ký xe", required: true },
  { key: "vehicle", label: "Ảnh phương tiện", hint: "Biển số phải nhìn rõ", required: true },
  { key: "insurance", label: "Giấy bảo hiểm", hint: "Không bắt buộc", required: false },
];

// Hồ sơ lưu trong trình duyệt (tạm, cho đến khi có backend)
const pkey = (addr) => `driverProfile:${addr.toLowerCase()}`;
const nkey = (addr) => `driverNote:${addr.toLowerCase()}`;

export function loadProfile(addr) {
  try {
    const raw = localStorage.getItem(pkey(addr));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
export function saveProfile(addr, profile) {
  localStorage.setItem(pkey(addr), JSON.stringify(profile)); // có thể ném lỗi nếu đầy bộ nhớ
}
export function getNote(addr) {
  try { return localStorage.getItem(nkey(addr)) || ""; } catch { return ""; }
}
export function setNote(addr, text) {
  try { localStorage.setItem(nkey(addr), text); } catch { /* bỏ qua */ }
}

// Mã băm này là thứ ghi lên blockchain: thông tin + mã băm của từng ảnh
export function profileHash(profile) {
  const photos = Object.fromEntries(Object.entries(profile.photos).map(([k, v]) => [k, keccak256(toUtf8Bytes(v))]));
  return keccak256(toUtf8Bytes(JSON.stringify({ ...profile.info, photos })));
}

// Thu nhỏ ảnh để vừa bộ nhớ trình duyệt (tối đa 900px, JPEG)
export async function shrinkImage(file, max = 900, quality = 0.72) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("Trình duyệt không đọc được tệp ảnh này. Hãy chọn ảnh JPG hoặc PNG."));
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", quality);
  } finally {
    URL.revokeObjectURL(url);
  }
}
