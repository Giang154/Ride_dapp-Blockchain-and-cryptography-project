import { useCallback, useEffect, useState } from "react";
import { BrowserProvider, Contract, JsonRpcProvider, formatEther, parseEther, keccak256, toUtf8Bytes } from "ethers";
import artifact from "./RideEscrow.json";
import deployed from "./deployed.json";
import BookRide from "./BookRide.jsx";
import DriverApply, { ApplicationStatus } from "./DriverApply.jsx";
import DriversPanel from "./Admin.jsx";
import { VEHICLES, short } from "./profile.js";
import { PAGES, usePage } from "./route.js";
import { LogoMark } from "./Art.jsx";
import "./App.css";
import Landing from "./Landing.jsx";
import AdminLogin from "./AdminLogin.jsx";
import AdminDashboard from "./AdminDashboard.jsx";

const ADDRESS = deployed["RideEscrowModule#RideEscrow"];
const ADMIN_WALLET = "0xcd8864cd6780ea487613e840a2e148ac6c0a233a";
const SEPOLIA_CHAIN_ID = "0xaa36a7";
const SEPOLIA_CHAIN = {
  chainId: SEPOLIA_CHAIN_ID,
  chainName: "Sepolia",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: ["https://ethereum-sepolia-rpc.publicnode.com"],
  blockExplorerUrls: ["https://sepolia.etherscan.io"],
};
const SEPOLIA_READ_RPC = "https://ethereum-sepolia-rpc.publicnode.com";
const CARS = VEHICLES.map((v) => v.name);
const STATUS = ["", "Đang tìm tài xế", "Đã nhận chuyến", "Tài xế đã đến", "Đang di chuyển", "Chờ xác nhận", "Đang tranh chấp", "Đã hoàn thành", "Đã hủy", "Đã xử lý"];
const ROLES = { rider: ["Hành khách", ["Đặt chuyến", "Lịch sử"]], driver: ["Tài xế", ["Yêu cầu chuyến", "Lịch sử"]], admin: ["Quản trị", ["Tài xế", "Tranh chấp", "Bảng giá", "Thống kê"]] };
const EVENT_BLOCK_CHUNK = 45_000;
const DEPLOYMENT_BLOCK = 12_401_821;
const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:4000";
const eth = (v) => `${formatEther(v)} ETH`;
// Addresses are kept in the browser until the backend exists
const places = (h) => { try { return localStorage.getItem(h) || "No address saved"; } catch { return "No address saved"; } };
const errText = (e) =>
  e?.code === 4001 || e?.code === "ACTION_REJECTED" || /user rejected|user denied/i.test(e?.message || "")
    ? "Bạn đã hủy yêu cầu trên MetaMask."
    : /could not coalesce|rpc|network|fetch/i.test(e?.message || "")
      ? "Không thể đọc dữ liệu blockchain lúc này. Hãy kiểm tra mạng Sepolia rồi thử tải lại trang."
    : e.reason || e.shortMessage || e.message;

export default function App() {
  const isAdminPath = window.location.pathname.replace(/\/$/, "") === "/admin";
  const [me, setMe] = useState(null);
  const [role, setRole] = useState(() => {
    if (isAdminPath) return "admin";
    const saved = sessionStorage.getItem("role") || "";
    return saved === "admin" ? "" : saved;
  });
  const [tab, setTab] = useState(0);
  const [data, setData] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [apiUser, setApiUser] = useState(null);
  const page = usePage();
  const [f, setF] = useState({ base: "0.0005", perKm: "0.0002", perMin: "0.00005", extra: "0" });
  const c = me?.contract;

  useEffect(() => {
    if (!isAdminPath) return undefined;
    setRole("admin");
    const token = sessionStorage.getItem("chainride_api_token");
    if (!token) return undefined;
    fetch(`${API}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("Admin session expired")))
      .then((result) => setApiUser(result.user))
      .catch(() => sessionStorage.removeItem("chainride_api_token"));
    return undefined;
  }, [isAdminPath]);
  const input = (k, label, type = "text") => (
    <label>{label}<input required type={type} min="0" step="any" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>
  );

  async function connect() {
    setMsg("");
    try {
      if (!window.ethereum) throw new Error("MetaMask is not installed.");
      await window.ethereum.request({ method: "eth_requestAccounts" });
      try {
        await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: SEPOLIA_CHAIN_ID }] });
      } catch (e) {
        if (e?.code !== 4902) throw e;
        await window.ethereum.request({ method: "wallet_addEthereumChain", params: [SEPOLIA_CHAIN] });
        await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: SEPOLIA_CHAIN_ID }] });
      }
      const provider = new BrowserProvider(window.ethereum);
      const network = await provider.getNetwork();
      if (network.chainId !== 11155111n) throw new Error("Please select Sepolia (chain ID 11155111) in MetaMask.");
      if ((await provider.getCode(ADDRESS)) === "0x") throw new Error("Contract not found at the Sepolia address configured for this website.");
      const signer = await provider.getSigner();
      const contract = new Contract(ADDRESS, artifact.abi, signer);
      const readProvider = new JsonRpcProvider(SEPOLIA_READ_RPC, 11155111, { staticNetwork: true });
      const readContract = new Contract(ADDRESS, artifact.abi, readProvider);
      const account = await signer.getAddress();
      const contractAdmin = (await readContract.admin()).toLowerCase();
      const isConfiguredAdmin = account.toLowerCase() === ADMIN_WALLET;
      if (isAdminPath && !isConfiguredAdmin) {
        throw new Error(`Admin wallet required. Connect ${ADMIN_WALLET}.`);
      }
      if (isAdminPath && contractAdmin !== ADMIN_WALLET) {
        throw new Error(`The Sepolia contract belongs to ${contractAdmin}. Redeploy RideEscrow from ${ADMIN_WALLET} before using admin transactions.`);
      }
      sessionStorage.setItem("connected", "1");
      setMe({ account, contract, readContract, readProvider, provider, isAdmin: contractAdmin === account.toLowerCase() && isConfiguredAdmin });
    } catch (e) { setMsg(errText(e)); }
  }

  function disconnect() {
    sessionStorage.removeItem("connected");
    sessionStorage.removeItem("role");
    sessionStorage.removeItem("chainride_api_token");
    setMe(null); setRole(""); setData(null); setTab(0); setMsg("");
    setApiUser(null);
  }

  function logoutAdmin() {
    sessionStorage.removeItem("chainride_api_token");
    setApiUser(null);
    setRole("");
  }

  const load = useCallback(async () => {
    if (!me) return;
    const { contract: actionContract, readContract: k, account } = me;
    const read = k || actionContract;
    const n = Number(await read.rideCount());
    const rides = await Promise.all(Array.from({ length: n }, async (_, i) => {
      const r = await read.getRide(n - i);
      return { id: n - i, passenger: r.passenger, driver: r.driver, fare: r.fare, hash: r.tripHash, km: Number(r.meters) / 1000, min: Number(r.mins), car: Number(r.vehicle), status: Number(r.status), rated: await read.hasRated(n - i, account) };
    }));
    const walletDriver = role === "driver" ? await read.drivers(account) : null;
    const currentDriver = walletDriver ? { a: account, status: Number(walletDriver[0]), car: Number(walletDriver[1]), hash: walletDriver[2] } : null;
    const events = [];
    if (role === "admin") {
      try {
        const latestBlock = await (me.readProvider || me.provider).getBlockNumber();
        const driverFilter = read.filters.DriverUpdated();
        for (let fromBlock = DEPLOYMENT_BLOCK; fromBlock <= latestBlock; fromBlock += EVENT_BLOCK_CHUNK) {
          const toBlock = Math.min(fromBlock + EVENT_BLOCK_CHUNK - 1, latestBlock);
          events.push(...await read.queryFilter(driverFilter, fromBlock, toBlock));
        }
      } catch (error) {
        console.warn("Không thể đọc lịch sử tài xế từ Sepolia:", error);
      }
    }
    const drivers = await Promise.all([...new Set(events.map((e) => e.args[0]))].map(async (a) => {
      const d = await read.drivers(a);
      // the profile fingerprint is a bytes32 field of the driver record
      const hash = Array.from(d).find((v) => typeof v === "string" && /^0x[0-9a-fA-F]{64}$/.test(v)) || "";
      return { a, status: Number(d[0]), car: Number(d[1]), hash };
    }));
    const [bal, done, volume, sum, count] = await Promise.all([read.balances(account), read.completedCount(), read.totalVolume(), read.ratingSum(account), read.ratingCount(account)]);
    setData({ rides, drivers, currentDriver, bal, done, volume, stars: count > 0n ? (Number(sum) / Number(count)).toFixed(1) : "Chưa có" });
  }, [me, role]);

  useEffect(() => {
    // Reconnect silently only if the person connected earlier in this tab. A fresh visit shows "Connect wallet".
    if (sessionStorage.getItem("connected") === "1") {
      window.ethereum?.request({ method: "eth_accounts" }).then((a) => a.length && connect());
    }
    const reload = () => window.location.reload();
    window.ethereum?.on("accountsChanged", reload);
    return () => window.ethereum?.removeListener("accountsChanged", reload);
  }, []);
  useEffect(() => {
    const run = () => load().catch((e) => setMsg(errText(e)));
    run();
    const t = setInterval(run, 4000);
    return () => clearInterval(t);
  }, [load]);
  async function send(action) {
    setBusy(true); setMsg("");
    try { await (await action()).wait(); await load(); }
    catch (e) { setMsg(errText(e)); }
    setBusy(false);
  }
  const submit = (action) => (e) => { e.preventDefault(); send(action); };
  const btn = (label, action, main) => <button key={label} className={main ? "primary" : ""} disabled={busy} onClick={() => send(action)}>{label}</button>;
  const pick = (r) => { sessionStorage.setItem("role", r); setRole(r); setTab(0); };

  function card(r) {
    const rider = r.passenger === me.account, driver = r.driver === me.account, s = r.status;
    return (
      <article key={r.id}>
        <header><b>Ride #{r.id}</b><em className={"s" + s}>{STATUS[s]}</em></header>
        <p>{places(r.hash)}</p>
        <p>{CARS[r.car]}, {r.km} km, {r.min} min. Fare <b>{eth(r.fare)}</b></p>
        {(rider || driver) && r.driver.slice(0, 4) && !/^0x0{40}$/.test(r.driver) && <p>Rider {short(r.passenger)}, driver {short(r.driver)}</p>}
        <div className="actions">
          {role === "driver" && s === 1 && !rider && btn("Accept ride", () => c.acceptRide(r.id), true)}
          {driver && s === 2 && btn("I have arrived", () => c.markArrived(r.id), true)}
          {rider && s === 3 && btn("I am in the car", () => c.startRide(r.id), true)}
          {driver && s === 4 && btn("Finish ride", () => c.finishRide(r.id), true)}
          {rider && s === 5 && btn("Confirm and pay", () => c.release(r.id), true)}
          {driver && s === 5 && btn("Claim fare (timeout)", () => c.release(r.id))}
          {(rider || driver) && s <= 3 && btn("Cancel ride", () => c.cancel(r.id))}
          {(rider || driver) && s >= 3 && s <= 5 && btn("Dispute", () => c.dispute(r.id))}
          {role === "admin" && s === 6 && [btn("Pay the driver", () => c.resolve(r.id, true)), btn("Refund the rider", () => c.resolve(r.id, false))]}
          {(rider || driver) && s === 7 && !r.rated && [1, 2, 3, 4, 5].map((n) => btn(n + " ★", () => c.rate(r.id, n)))}
        </div>
      </article>
    );
  }
  const list = (items, empty) => items.length ? <div className="list">{items.map(card)}</div> : <p className="empty">{empty}</p>;

  function body() {
    if (!data) return <p>Đang tải…</p>;
    const mine = data.rides.filter((r) => (role === "rider" ? r.passenger : r.driver) === me.account);
    const active = mine.filter((r) => r.status <= 6);
    const history = list(mine.filter((r) => r.status > 6), "Chưa có chuyến đã hoàn thành.");
    if (role === "rider") return tab === 1 ? history : active.length ? list(active) : (
      <BookRide contract={c} busy={busy} onBook={(car, text, meters, mins, value) => send(() => {
        const hash = keccak256(toUtf8Bytes(text + Date.now()));
        localStorage.setItem(hash, text);
        return c.requestRide(car, hash, meters, mins, { value });
      })} />
    );
    if (role === "driver") {
      const d = data.currentDriver;
      if (!d || d.a !== me.account) return <p>Đang tải hồ sơ tài xế…</p>;
      if (d.status === 0 || d.status === 3) return <DriverApply account={me.account} contract={c} busy={busy} send={send} rejected={d.status === 3} />;
      if (d.status === 1) return <ApplicationStatus account={me.account} car={d.car} />;
      if (tab === 1) return history;
      return active.length ? list(active) : list(data.rides.filter((r) => r.status === 1 && r.car === d.car && r.passenger !== me.account), `Chưa có yêu cầu ${CARS[d.car].toLowerCase()}.`);
    }
    if (tab === 0) return <DriversPanel drivers={data.drivers} contract={c} busy={busy} send={send} />;
    if (tab === 1) return list(data.rides.filter((r) => r.status === 6), "Chưa có tranh chấp.");
    if (tab === 2) return (
      <form className="box" onSubmit={submit(() => c.setPricing(parseEther(f.base), parseEther(f.perKm), parseEther(f.perMin), parseEther(f.extra)))}>
        {input("base", "Giá cơ bản (ETH)")}{input("perKm", "Giá mỗi km")}{input("perMin", "Giá mỗi phút")}{input("extra", "Phụ phí")}
        <button className="primary" disabled={busy}>Lưu bảng giá</button>
      </form>
    );
    return <>
      <div className="stats"><p><b>{data.rides.length}</b>chuyến đã đặt</p><p><b>{String(data.done)}</b>chuyến hoàn thành</p><p><b>{formatEther(data.volume)}</b>ETH đã thanh toán</p></div>
      {list(data.rides, "Chưa có chuyến nào.")}
    </>;
  }

  const active = me && ROLES[role] && (role !== "admin" || (me.isAdmin && apiUser?.role === "admin"));
  const adminAccess = isAdminPath && (
    !apiUser
      ? <AdminLogin onLogin={setApiUser} />
      : !me
        ? <div className="box admin-entry"><h2>Kết nối ví quản trị</h2><p className="muted">Đăng nhập thành công. Hãy kết nối ví MetaMask đã triển khai hợp đồng RideEscrow.</p><button className="primary" onClick={connect}>Kết nối MetaMask</button></div>
        : !me.isAdmin
          ? <div className="box admin-entry"><h2>Yêu cầu ví quản trị</h2><p className="error">Ví hiện tại không phải ví Admin của hợp đồng.</p><button onClick={disconnect}>Ngắt kết nối và thử ví khác</button></div>
          : null
  );
  return (
    <div className={isAdminPath ? "app admin-app" : "app"}>
      <div className="shell">
        <div className="sheet">
          <nav>
            <a className="logo" href="#home" onClick={() => active && pick("")}><LogoMark size={22} />ChainRide</a>
            {!active && (
              <div className="lp-links">
                {PAGES.map(([k, t]) => (
                  <a key={k} href={"#" + k} className={page === k ? "on" : ""} aria-current={page === k ? "page" : undefined}>{t}</a>
                ))}
              </div>
            )}
            <div className="nav-end">
              {active && <button onClick={() => role === "admin" ? logoutAdmin() : pick("")}>{role === "admin" ? "Đăng xuất quản trị" : "Đổi khu vực"}</button>}
              {me
                ? <><span className="addr">{short(me.account)}</span><button className="ghost" onClick={disconnect}>Ngắt kết nối</button></>
                : <button className="primary" onClick={connect}>Kết nối ví</button>}
            </div>
          </nav>

          {(msg || busy) && (
            <div className="msgs">
              {msg && <p className="error" role="alert">{msg}<button className="ghost" onClick={() => setMsg("")}>Đóng</button></p>}
              {busy && <p className="notice" role="status">Đang xử lý, vui lòng xác nhận trên MetaMask.</p>}
            </div>
          )}

          {adminAccess || (!active && role === "admin" && me?.isAdmin ? (
            <AdminLogin onLogin={setApiUser} />
          ) : !active ? (
            <Landing page={page} me={me} connect={connect} pick={pick} />
          ) : (
            <div className="page">
              {role === "admin" ? <AdminDashboard data={data} contract={c} busy={busy} send={send} onLogout={logoutAdmin} /> : <>
                <div className="summary"><h2>{ROLES[role][0]}</h2><span>Đánh giá: {data?.stars}</span><span>Số dư: {data && eth(data.bal)}</span>{data?.bal > 0n && btn("Rút tiền", () => c.withdraw(), true)}</div>
                <div className="tabs">{ROLES[role][1].map((t, i) => <button key={t} aria-pressed={tab === i} onClick={() => setTab(i)}>{t}</button>)}</div>
                {body()}
              </>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
