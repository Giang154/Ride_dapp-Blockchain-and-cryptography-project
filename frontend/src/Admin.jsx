import { useEffect, useMemo, useState } from "react";
import { VEHICLES, PHOTO_SLOTS, licenceFits, loadProfile, profileHash, getNote, setNote, short } from "./profile.js";
import { Icon } from "./Art.jsx";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:4000";

const STATUS = ["", "Pending", "Approved", "Rejected"];
const FILTERS = [[0, "All"], [1, "Pending"], [2, "Approved"], [3, "Rejected"]];
const today = () => new Date().toISOString().slice(0, 10);

function autoChecks(p, d) {
  const i = p.info, v = VEHICLES[d.car];
  return [
    [PHOTO_SLOTS.filter((s) => s.required).every((s) => p.photos[s.key]), "All required documents are attached"],
    [i.licExpiry >= today(), `Licence valid until ${i.licExpiry}`],
    [licenceFits(i.licClass, v.type), `Licence class ${i.licClass} fits a ${v.name}`],
    [i.vehicleClass === v.name, "Vehicle class matches the one registered on-chain"],
  ];
}

function Review({ d, p, onClose, contract, send, busy }) {
  const [reason, setReason] = useState(getNote(d.a));
  const [err, setErr] = useState("");
  const [zoom, setZoom] = useState("");
  const hash = useMemo(() => (p ? profileHash(p) : ""), [p]);
  const integrity = !p ? "none" : !d.hash ? "unknown" : hash.toLowerCase() === d.hash.toLowerCase() ? "ok" : "bad";

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && (zoom ? setZoom("") : onClose());
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoom, onClose]);

  async function approve() {
    await send(() => contract.reviewDriver(d.a, true));
    onClose();
  }
  async function reject() {
    if (!reason.trim()) return setErr("Write a reason so the driver knows what to fix.");
    setNote(d.a, reason.trim());
    await send(() => contract.reviewDriver(d.a, false));
    onClose();
  }

  const rows = p ? [
    ["Full name", p.info.fullName], ["Date of birth", p.info.dob], ["Phone", p.info.phone], ["Email", p.info.email],
    ["National ID", p.info.idNumber], ["Address", p.info.address],
    ["Licence", `Class ${p.info.licClass}, no. ${p.info.licNumber}, expires ${p.info.licExpiry}`],
    ["Vehicle", `${p.info.make} ${p.info.model}, ${p.info.color}, ${p.info.year}`],
    ["Plate", p.info.plate], ["Registration no.", p.info.regNo],
  ] : [];

  return (
    <div className="modal" onClick={onClose}>
      <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Driver application" onClick={(e) => e.stopPropagation()}>
        <header>
          <div>
            <h3>{p?.info.fullName || "Driver application"}</h3>
            <p className="muted">{short(d.a)}, {VEHICLES[d.car].name}</p>
          </div>
          <em className={"d" + d.status}>{STATUS[d.status]}</em>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}><Icon name="x" size={18} /></button>
        </header>

        {!p ? (
          <p className="empty">Không có giấy tờ của ví này trên trình duyệt. Hồ sơ hiện được lưu cục bộ, hãy mở khu vực quản trị trên trình duyệt mà tài xế đã sử dụng.</p>
        ) : (
          <>
            <div className={"integrity " + integrity}>
              {integrity === "ok" && <><Icon name="shield" size={18} />Documents match the fingerprint stored on the blockchain.</>}
              {integrity === "bad" && <><Icon name="flag" size={18} />Documents do NOT match the on-chain fingerprint. They may have been changed.</>}
              {integrity === "unknown" && <><Icon name="doc" size={18} />The on-chain fingerprint could not be read, so integrity was not checked.</>}
            </div>

            <h4>Automatic checks</h4>
            <ul className="checklist">
              {autoChecks(p, d).map(([ok, t]) => <li key={t} className={ok ? "ok" : "bad"}><Icon name={ok ? "check" : "x"} size={18} />{t}</li>)}
            </ul>

            <h4>Details</h4>
            <dl className="kv">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>

            <h4>Documents</h4>
            <div className="docs">
              {PHOTO_SLOTS.map((s) => (
                <figure key={s.key}>
                  {p.photos[s.key]
                    ? <button type="button" onClick={() => setZoom(p.photos[s.key])} aria-label={`Enlarge ${s.label}`}><img src={p.photos[s.key]} alt={s.label} /></button>
                    : <div className="nodoc">{s.required ? "Missing" : "Not provided"}</div>}
                  <figcaption>{s.label}</figcaption>
                </figure>
              ))}
            </div>
          </>
        )}

        <div className="review-actions">
          {err && <p className="error" role="alert">{err}</p>}
          {d.status !== 3 && (
            <input value={reason} placeholder="Reason shown to the driver (needed to reject or revoke)" onChange={(e) => { setReason(e.target.value); setErr(""); }} />
          )}
          <div className="row">
            {d.status !== 2 && <button className="primary" disabled={busy} onClick={approve}>Approve driver</button>}
            {d.status !== 3 && <button disabled={busy} onClick={reject}>{d.status === 2 ? "Revoke approval" : "Reject application"}</button>}
          </div>
        </div>
      </div>
      {zoom && <div className="zoom" onClick={(e) => { e.stopPropagation(); setZoom(""); }}><img src={zoom} alt="Enlarged document" /></div>}
    </div>
  );
}

export default function DriversPanel({ drivers, contract, busy, send }) {
  const [flt, setFlt] = useState(0);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState("");
  const [api, setApi] = useState(null);
  useEffect(() => {
    let alive = true;
    const token = sessionStorage.getItem("chainride_api_token");
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    fetch(`${API}/api/health`)
      .then((r) => r.ok ? r.json() : Promise.reject(new Error("API unavailable")))
      .then(() => token ? fetch(`${API}/api/admin/overview`, { headers }).then((r) => r.ok ? r.json() : Promise.reject(new Error("Unauthorized"))).then((result) => result.data) : { totals: null })
      .then((result) => alive && setApi(result))
      .catch(() => alive && setApi(null));
    return () => { alive = false; };
  }, [drivers.length]);
  const sig = drivers.map((d) => d.a + d.status + d.hash).join();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const profiles = useMemo(() => Object.fromEntries(drivers.map((d) => [d.a, loadProfile(d.a)])), [sig]);

  const count = (s) => drivers.filter((d) => !s || d.status === s).length;
  const term = q.trim().toLowerCase();
  const shown = drivers
    .filter((d) => !flt || d.status === flt)
    .filter((d) => {
      if (!term) return true;
      const i = profiles[d.a]?.info;
      return [d.a, i?.fullName, i?.plate, i?.phone].some((x) => x && String(x).toLowerCase().includes(term));
    })
    .sort((a, b) => (a.status === 1 ? 0 : 1) - (b.status === 1 ? 0 : 1));
  const current = drivers.find((d) => d.a === open);

  const totals = api?.totals;
  return (
    <>
      <div className="admin-api-bar">
        <span><i className={api ? "online" : "offline"} />Admin API {api ? "online" : "offline"}</span>
        {totals && <span>{totals.rides} rides · {totals.complaints} complaints · {totals.emergencies} emergencies</span>}
      </div>
      {!drivers.length && <p className="empty">No driver applications yet.</p>}
      {!!drivers.length && (
      <div className="toolbar">
        <div className="chips">
          {FILTERS.map(([s, t]) => <button key={t} aria-pressed={flt === s} onClick={() => setFlt(s)}>{t} <em>{count(s)}</em></button>)}
        </div>
        <label className="search"><Icon name="search" size={18} /><input placeholder="Search name, plate, phone or wallet" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      </div>
      )}
      {drivers.length && shown.length ? (
        <div className="list">
          {shown.map((d) => {
            const p = profiles[d.a];
            return (
              <article key={d.a} className="dcard">
                <div className="dphoto">{p?.photos?.portrait ? <img src={p.photos.portrait} alt="" /> : <Icon name="user" size={30} />}</div>
                <div className="dinfo">
                  <header><b>{p?.info.fullName || short(d.a)}</b><em className={"d" + d.status}>{STATUS[d.status]}</em></header>
                  <p>{VEHICLES[d.car].name}{p ? `, ${p.info.plate}` : ""}</p>
                  <p className="muted">{short(d.a)}</p>
                  <div className="actions"><button className={d.status === 1 ? "primary" : ""} onClick={() => setOpen(d.a)}>Review documents</button></div>
                </div>
              </article>
            );
          })}
        </div>
      ) : drivers.length ? <p className="empty">No applications match this filter.</p> : null}
      {current && <Review d={current} p={profiles[current.a]} onClose={() => setOpen("")} contract={contract} send={send} busy={busy} />}
    </>
  );
}
