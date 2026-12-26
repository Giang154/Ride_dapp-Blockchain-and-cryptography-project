import { useMemo, useState } from "react";
import { VEHICLES, PHOTO_SLOTS, LICENCE_CLASSES, licenceFits, loadProfile, saveProfile, profileHash, shrinkImage, getNote } from "./profile.js";
import { VehicleArt, ApplyArt, Icon } from "./Art.jsx";

const ymd = (d) => d.toISOString().slice(0, 10);
const yearsAgo = (n) => { const d = new Date(); d.setFullYear(d.getFullYear() - n); return ymd(d); };
const thisYear = new Date().getFullYear();

const PERSONAL = [
  { k: "fullName", label: "Họ và tên", span: 2, autoComplete: "name" },
  { k: "dob", label: "Ngày sinh", type: "date", max: yearsAgo(18), hint: "Bạn phải từ 18 tuổi" },
  { k: "phone", label: "Số điện thoại", type: "tel", pattern: "0[0-9]{9}", placeholder: "0912345678", hint: "10 số, bắt đầu bằng 0" },
  { k: "email", label: "Email", type: "email", autoComplete: "email" },
  { k: "idNumber", label: "Số CCCD", pattern: "[0-9]{9}([0-9]{3})?", hint: "9 hoặc 12 số" },
  { k: "address", label: "Địa chỉ", span: 2, autoComplete: "street-address" },
];
const VEHICLE_FIELDS = [
  { k: "make", label: "Hãng xe", placeholder: "Honda" },
  { k: "model", label: "Mẫu xe", placeholder: "Vision" },
  { k: "color", label: "Màu xe" },
  { k: "year", label: "Năm sản xuất", type: "number", min: 1990, max: thisYear + 1 },
  { k: "plate", label: "Biển số xe", placeholder: "29A-123.45" },
  { k: "regNo", label: "Số đăng ký xe" },
];
const LICENCE_KEYS = ["licClass", "licNumber", "licExpiry"];

const EMPTY = { fullName: "", dob: "", phone: "", email: "", idNumber: "", address: "", licClass: "A1", licNumber: "", licExpiry: "", make: "", model: "", color: "", year: "", plate: "", regNo: "" };

export default function DriverApply({ account, contract, busy, send, rejected }) {
  const prev = useMemo(() => loadProfile(account), [account]);
  const [info, setInfo] = useState({ ...EMPTY, ...(prev?.info || {}) });
  const [car, setCar] = useState(prev?.info?.car ?? 0);
  const [photos, setPhotos] = useState(prev?.photos || {});
  const [err, setErr] = useState("");
  const note = rejected ? getNote(account) : "";
  const type = VEHICLES[car].type;
  const classes = LICENCE_CLASSES.filter((c) => licenceFits(c, type));

  const set = (k, v) => setInfo((s) => ({ ...s, [k]: v }));
  const chooseCar = (i) => {
    setCar(i);
    if (!licenceFits(info.licClass, VEHICLES[i].type)) set("licClass", LICENCE_CLASSES.find((c) => licenceFits(c, VEHICLES[i].type)));
  };

  async function pickPhoto(key, file) {
    if (!file) return;
    try {
      const url = await shrinkImage(file);
      setPhotos((p) => ({ ...p, [key]: url }));
      setErr("");
    } catch (e) { setErr(e.message); }
  }

  const filled = (keys) => keys.filter((k) => String(info[k]).trim()).length;
  const groups = [
    ["Thông tin cá nhân", filled(PERSONAL.map((f) => f.k)), PERSONAL.length],
    ["Bằng lái xe", filled(LICENCE_KEYS), LICENCE_KEYS.length],
    ["Phương tiện", filled(VEHICLE_FIELDS.map((f) => f.k)), VEHICLE_FIELDS.length],
    ["Giấy tờ", PHOTO_SLOTS.filter((s) => s.required && photos[s.key]).length, PHOTO_SLOTS.filter((s) => s.required).length],
  ];
  const done = groups.reduce((n, g) => n + g[1], 0);
  const total = groups.reduce((n, g) => n + g[2], 0);

  function onSubmit(e) {
    e.preventDefault();
    setErr("");
    if (!licenceFits(info.licClass, type)) return setErr(`Bằng ${info.licClass} không phù hợp với ${VEHICLES[car].name}. Hãy chọn hạng bằng phù hợp.`);
    const missing = PHOTO_SLOTS.filter((s) => s.required && !photos[s.key]).map((s) => s.label);
    if (missing.length) return setErr("Hãy thêm các ảnh sau: " + missing.join(", ") + ".");
    const profile = { info: { ...info, car, vehicleClass: VEHICLES[car].name, submittedAt: new Date().toISOString() }, photos };
    try { saveProfile(account, profile); }
    catch { return setErr("Bộ nhớ trình duyệt đã đầy. Hãy xóa ảnh tùy chọn hoặc dữ liệu trang web rồi thử lại."); }
    send(() => contract.registerDriver(car, profileHash(profile)));
  }

  const field = (f) => (
    <label key={f.k} className={f.span === 2 ? "span2" : ""}>
      {f.label}
      <input required type={f.type || "text"} value={info[f.k]} pattern={f.pattern} min={f.min} max={f.max} placeholder={f.placeholder} autoComplete={f.autoComplete}
        title={f.hint} onChange={(e) => set(f.k, e.target.value)} />
      {f.hint && <small>{f.hint}</small>}
    </label>
  );

  return (
    <div className="apply">
      <div>
        <header className="apply-head">
          <h2>Đăng ký trở thành tài xế ChainRide</h2>
          <p>Hoàn thành bốn phần thông tin. Quản trị viên sẽ kiểm tra giấy tờ trước khi bạn nhận chuyến.</p>
        </header>
        {rejected && (
          <div className="callout warn" role="status">
            <b>Hồ sơ trước đó bị từ chối.</b> {note ? <>Lý do: {note}. </> : null}Hãy cập nhật và gửi lại hồ sơ.
          </div>
        )}
        <form id="apply-form" onSubmit={onSubmit}>
          <fieldset className="card">
            <legend><span>1</span>Thông tin cá nhân</legend>
            <div className="fgrid">{PERSONAL.map(field)}</div>
          </fieldset>

          <fieldset className="card">
            <legend><span>2</span>Phương tiện</legend>
            <div className="vclasses" role="radiogroup" aria-label="Hạng phương tiện">
              {VEHICLES.map((v, i) => (
                <label key={v.name} className={"vclass" + (car === i ? " on" : "")}>
                  <input type="radio" name="car" checked={car === i} onChange={() => chooseCar(i)} />
                  <VehicleArt type={v.type} />
                  <b>{v.name}</b>
                  <span>{v.note}</span>
                </label>
              ))}
            </div>
            <div className="fgrid">{VEHICLE_FIELDS.map(field)}</div>
          </fieldset>

          <fieldset className="card">
            <legend><span>3</span>Bằng lái xe</legend>
            <div className="fgrid">
              <label>Hạng bằng lái
                <select value={info.licClass} onChange={(e) => set("licClass", e.target.value)}>{classes.map((c) => <option key={c}>{c}</option>)}</select>
                <small>Hạng bằng phù hợp với {VEHICLES[car].name}</small>
              </label>
              <label>Số bằng lái<input required value={info.licNumber} onChange={(e) => set("licNumber", e.target.value)} /></label>
              <label>Ngày hết hạn<input required type="date" min={ymd(new Date())} value={info.licExpiry} onChange={(e) => set("licExpiry", e.target.value)} /></label>
            </div>
          </fieldset>

          <fieldset className="card">
            <legend><span>4</span>Giấy tờ</legend>
            <p className="muted">Ảnh JPG hoặc PNG. Hãy đảm bảo mọi thông tin đều rõ ràng.</p>
            <div className="uploads">
              {PHOTO_SLOTS.map((s) => (
                <div className="upload-wrap" key={s.key}>
                  <label className={"upload" + (photos[s.key] ? " has" : "")}>
                    <input type="file" accept="image/*" onChange={(e) => { pickPhoto(s.key, e.target.files[0]); e.target.value = ""; }} />
                    {photos[s.key] ? <img src={photos[s.key]} alt={s.label} /> : <span className="upload-empty"><Icon name="camera" size={28} />Thêm ảnh</span>}
                    <b>{s.label}</b>
                    <small>{s.hint}</small>
                  </label>
                  {photos[s.key] && (
                    <button type="button" className="upload-x" aria-label={`Remove ${s.label}`} onClick={() => setPhotos((p) => { const n = { ...p }; delete n[s.key]; return n; })}><Icon name="x" size={16} /></button>
                  )}
                </div>
              ))}
            </div>
          </fieldset>
        </form>
      </div>

      <aside className="apply-side">
        <div className="card">
          <ApplyArt />
          <h3>Hồ sơ của bạn</h3>
          <div className="meter" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}><i style={{ width: `${(done / total) * 100}%` }} /></div>
          <ul className="checklist">
            {groups.map(([name, n, t]) => (
              <li key={name} className={n === t ? "ok" : ""}><Icon name="check" size={18} />{name}<em>{n}/{t}</em></li>
            ))}
          </ul>
          <label className="agree">
            <input type="checkbox" form="apply-form" required />
            Tôi xác nhận thông tin và giấy tờ cung cấp là chính xác.
          </label>
          {err && <p className="error" role="alert">{err}</p>}
          <button type="submit" form="apply-form" className="primary wide" disabled={busy}>Gửi hồ sơ</button>
        </div>
        <div className="card">
          <h3>Bước tiếp theo</h3>
          <ol className="next">
            <li>Bạn xác nhận hồ sơ trên MetaMask. Chỉ mã hash của giấy tờ được ghi lên blockchain.</li>
            <li>Quản trị viên kiểm tra giấy tờ và duyệt hoặc từ chối hồ sơ.</li>
            <li>Khi được duyệt, yêu cầu chuyến phù hợp sẽ xuất hiện tại đây.</li>
          </ol>
        </div>
      </aside>
    </div>
  );
}

export function ApplicationStatus({ account, car }) {
  const p = loadProfile(account);
  const steps = [["Application submitted", "done"], ["Admin reviews your documents", "now"], ["You are approved", ""], ["Start accepting rides", ""]];
  return (
    <div className="status">
      <div className="card">
        <h3>Hồ sơ đang được xét duyệt</h3>
        <p className="muted">Yêu cầu chuyến sẽ xuất hiện sau khi quản trị viên duyệt hồ sơ. Trang này sẽ tự cập nhật.</p>
        <ol className="timeline">
          {steps.map(([t, s]) => <li key={t} className={s}>{t}</li>)}
        </ol>
      </div>
      <div className="card">
        <h3>Thông tin đã gửi</h3>
        {p ? (
          <>
            <dl className="kv">
              <div><dt>Họ tên</dt><dd>{p.info.fullName}</dd></div>
              <div><dt>Phương tiện</dt><dd>{VEHICLES[car].name}, {p.info.make} {p.info.model}</dd></div>
              <div><dt>Biển số</dt><dd>{p.info.plate}</dd></div>
              <div><dt>Bằng lái</dt><dd>Hạng {p.info.licClass}, hết hạn {p.info.licExpiry}</dd></div>
            </dl>
            <div className="thumbs">{Object.entries(p.photos).map(([k, v]) => <img key={k} src={v} alt={k} />)}</div>
          </>
        ) : <p className="muted">Thông tin hồ sơ không được lưu trên trình duyệt này.</p>}
      </div>
    </div>
  );
}
