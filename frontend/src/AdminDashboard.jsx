import { useEffect, useMemo, useState } from "react";
import { formatEther, parseEther } from "ethers";
import { VEHICLES, short } from "./profile.js";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:4000";
const money = (value) => `${Number(formatEther(value || 0n)).toFixed(4)} ETH`;
const statusText = ["", "Đang chờ", "Đã duyệt", "Bị từ chối"];

function Stat({ number, title, detail, tone = "lime" }) {
  return <article className={`admin-stat ${tone}`}><span className="admin-stat-no">{number}</span><b>{title}</b><strong>{detail}</strong></article>;
}

function Empty({ children = "Chưa có dữ liệu" }) { return <div className="admin-empty">{children}</div>; }

export default function AdminDashboard({ data, contract, busy, send, onLogout }) {
  const [tab, setTab] = useState("overview");
  const [api, setApi] = useState(null);
  const [range, setRange] = useState("7 ngày gần nhất");
  const [pricing, setPricing] = useState({ base: "0.0005", km: "0.0002", minute: "0.00005", surcharge: "0" });
  const [message, setMessage] = useState("");

  useEffect(() => {
    const token = sessionStorage.getItem("chainride_api_token");
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}` };
    Promise.all(["overview", "emergencies", "auditLogs"].map((name) => fetch(`${API}/api/admin/${name}`, { headers }).then((r) => r.ok ? r.json() : Promise.reject(new Error("Không thể tải dữ liệu Admin API")))))
      .then(([overview, emergencies, auditLogs]) => setApi({ ...overview.data, emergencies: emergencies.data, auditLogs: auditLogs.data }))
      .catch(() => setApi(null));
  }, [data?.rides?.length, data?.drivers?.length]);

  const totals = api?.totals || {};
  const drivers = data?.drivers || [];
  const pending = drivers.filter((d) => d.status === 1);
  const activeRides = data?.rides?.filter((r) => r.status > 0 && r.status < 7) || [];
  const emergencies = api?.emergencies || [];
  const recentAudit = api?.auditLogs || [];
  const volume = data?.volume || 0n;
  const payout = data?.rides?.filter((r) => r.status === 7).reduce((sum, r) => sum + (r.fare || 0n), 0n) || 0n;
  const driverRows = useMemo(() => drivers.map((d) => ({ ...d, vehicle: VEHICLES[d.car]?.name || "Không rõ" })), [drivers]);

  async function savePricing(e) {
    e.preventDefault();
    setMessage("");
    try {
      await send(() => contract.setPricing(parseEther(pricing.base), parseEther(pricing.km), parseEther(pricing.minute), parseEther(pricing.surcharge)));
      setMessage("Đã gửi giao dịch cập nhật bảng giá lên MetaMask.");
    } catch (error) { setMessage(error.shortMessage || error.message); }
  }

  const nav = [["overview", "Tổng quan"], ["emergency", `Khẩn cấp${emergencies.length ? ` ${emergencies.length}` : ""}`], ["drivers", `Tài xế${pending.length ? ` ${pending.length}` : ""}`], ["pricing", "Bảng giá"], ["stats", "Thống kê"]];

  return <div className="admin-dashboard">
    <header className="admin-head">
      <div className="admin-brand"><span>●</span> ChainRide <small>Admin</small></div>
      <nav className="admin-nav">{nav.map(([key, label]) => <button key={key} className={tab === key ? "active" : ""} onClick={() => setTab(key)}>{label}</button>)}</nav>
      <div className="admin-account"><span className="admin-online">● Kết nối ví</span><button onClick={onLogout}>Đăng xuất</button></div>
    </header>

    <div className="admin-alert"><b>⚠</b> {emergencies.length ? `${emergencies.length} tình huống khẩn cấp đang chờ xử lý` : "Không có tình huống khẩn cấp mới"}<button onClick={() => setTab("emergency")}>Xử lý ngay</button></div>

    <section className="admin-content">
      <div className="admin-title-row"><div><h1>{tab === "overview" ? "Bảng điều khiển" : nav.find(([key]) => key === tab)?.[1]}</h1><p>Quản trị ChainRide trên mạng thử nghiệm Sepolia.</p></div><label className="admin-range">Kỳ xem<select value={range} onChange={(e) => setRange(e.target.value)}><option>7 ngày gần nhất</option><option>30 ngày gần nhất</option><option>Tất cả thời gian</option></select></label></div>

      {tab === "overview" && <>
        <div className="admin-stats"><Stat number="1" title="Tổng số chuyến" detail={`${totals.rides ?? data?.rides?.length ?? 0} chuyến`} /><Stat number="2" title="Tỷ lệ hoàn thành" detail={data?.rides?.length ? `${Math.round((data.rides.filter((r) => r.status === 7).length / data.rides.length) * 100)}%` : "Chưa có dữ liệu"} /><Stat number="3" title="Tồn tại ví" detail={money(volume)} /><Stat number="4" title="Chi trả tài xế" detail={money(payout)} /><Stat number="5" title="Chờ chi trả" detail={`${activeRides.length} chuyến`} /><Stat number="6" title="Đang hoạt động" detail={`${activeRides.length} chuyến`} /><Stat number="7" title="Tài xế chờ duyệt" detail={`${pending.length} hồ sơ`} /><Stat number="8" title="Khiếu nại mở" detail={`${totals.openComplaints ?? 0} trường hợp`} /></div>
        <div className="admin-grid-2"><section className="admin-panel"><h2>Số chuyến trong ngày</h2><div className="admin-chart"><div className="chart-line" /><span>Không có dữ liệu lịch sử</span></div></section><section className="admin-panel"><h2>Dòng tiền trong ngày (ETH)</h2><div className="admin-chart"><div className="chart-line green" /><span>Dữ liệu sẽ cập nhật khi có giao dịch</span></div></section></div>
        <div className="admin-grid-2"><section className="admin-panel"><h2>Doanh thu theo loại xe (ETH)</h2>{VEHICLES.slice(0, 4).map((v) => <div className="bar-row" key={v.name}><span>{v.name}</span><i><b style={{ width: `${Math.min(100, (data?.rides?.filter((r) => r.car === VEHICLES.indexOf(v)).length || 0) * 20 + 5)}%` }} /></i><strong>0,0000 ETH</strong></div>)}</section><section className="admin-panel"><h2>Tài xế doanh thu cao nhất</h2>{drivers.length ? <table className="admin-table"><tbody>{drivers.slice(0, 5).map((d) => <tr key={d.a}><td>{short(d.a)}</td><td>{d.vehicle}</td><td>Chưa có doanh thu</td></tr>)}</tbody></table> : <Empty />}</section></div>
        <div className="admin-grid-2"><section className="admin-panel"><h2>Việc cần xử lý</h2><p>Khẩn cấp: <b>{emergencies.length}</b> ca đang mở</p><p>Khiếu nại: <b>{totals.openComplaints ?? 0}</b> ca đang mở</p><p>Hồ sơ tài xế: <b>{pending.length}</b> chờ duyệt</p></section><section className="admin-panel"><h2>Hoạt động gần đây</h2>{recentAudit.length ? recentAudit.slice(0, 4).map((a) => <p key={a.id}>{a.action} · {a.actor}</p>) : <Empty>Chưa có hoạt động mới.</Empty>}</section></div>
      </>}

      {tab === "emergency" && <section className="admin-panel admin-wide"><h2>Tình huống khẩn cấp</h2>{emergencies.length ? emergencies.map((item) => <article className="emergency-card" key={item.id}><b>⚠ {item.title || "Tình huống khẩn cấp"}</b><span>{item.status || "Đang mở"}</span><p>{item.note || item.detail || "Chưa có mô tả"}</p><button onClick={() => setMessage("Đã ghi nhận xử lý. Vui lòng tạo audit log nếu cần lưu vết.")}>Ghi nhận xử lý</button></article>) : <Empty>Hiện không có tình huống khẩn cấp.</Empty>}</section>}

      {tab === "drivers" && <section className="admin-panel admin-wide"><h2>Tài xế & chi trả</h2>{driverRows.length ? <table className="admin-table"><thead><tr><th>Tài xế</th><th>Loại xe</th><th>Trạng thái</th><th>Ví nhận tiền</th><th>Thao tác</th></tr></thead><tbody>{driverRows.map((d) => <tr key={d.a}><td>{short(d.a)}</td><td>{d.vehicle}</td><td><em className={`status-pill s${d.status}`}>{statusText[d.status]}</em></td><td>{short(d.a)}</td><td>{d.status === 1 && <><button className="small-action" disabled={busy} onClick={() => send(() => contract.reviewDriver(d.a, true))}>Phê duyệt</button><button className="small-action danger" disabled={busy} onClick={() => send(() => contract.reviewDriver(d.a, false))}>Từ chối</button></>}</td></tr>)}</tbody></table> : <Empty>Chưa có hồ sơ tài xế.</Empty>}</section>}

      {tab === "pricing" && <section className="admin-panel admin-wide"><h2>Cấu hình bảng giá</h2><form className="admin-pricing" onSubmit={savePricing}>{[["base", "Giá cơ bản (ETH)"], ["km", "Giá mỗi km (ETH)"], ["minute", "Giá mỗi phút (ETH)"], ["surcharge", "Phụ phí (ETH)"]].map(([key, label]) => <label key={key}>{label}<input type="number" step="0.00001" min="0" value={pricing[key]} onChange={(e) => setPricing({ ...pricing, [key]: e.target.value })} /></label>)}<button className="primary" disabled={busy}>Lưu bảng giá</button>{message && <p className="admin-message">{message}</p>}</form></section>}
      {tab === "stats" && <section className="admin-panel admin-wide"><h2>Thống kê hệ thống</h2><div className="admin-stats"><Stat number="A" title="Chuyến hoàn thành" detail={`${data?.done || 0}`} /><Stat number="B" title="Tổng khối lượng" detail={money(volume)} /><Stat number="C" title="Tài xế" detail={`${drivers.length}`} /><Stat number="D" title="Audit log" detail={`${recentAudit.length}`} /></div></section>}
    </section>
    <footer className="admin-footer"><div><b>CHAINRIDE ADMIN</b><p>Đây là sản phẩm chạy trên mạng thử nghiệm Sepolia.<br />Không dùng tiền thật.</p></div><div><b>ĐƯỜNG DÂY HỖ TRỢ</b><strong>1900 0000</strong></div></footer>
  </div>;
}