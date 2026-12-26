import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { formatEther } from "ethers";

const TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;
// [tên phương tiện, số phút đón mô phỏng]
const TIERS = [["Xe máy", 3], ["Xe máy Plus", 4], ["Xe 4 chỗ", 5], ["Xe 4 chỗ Plus", 6], ["Xe 4 chỗ Premium", 8], ["Xe 7 chỗ", 7], ["Xe 7 chỗ Premium", 10]];
const api = async (url) => {
  const res = await fetch(`https://api.mapbox.com/${url}&access_token=${TOKEN}`);
  if (!res.ok) throw new Error(`Map service error (${res.status})`);
  return res.json();
};

export default function BookRide({ contract, busy, onBook }) {
  const box = useRef(null), map = useRef(null);
  const [ready, setReady] = useState(false);
  const [pts, setPts] = useState({ from: null, to: null });
  const [text, setText] = useState({ from: "", to: "" });
  const [trip, setTrip] = useState(null);
  const [car, setCar] = useState(0);
  const [err, setErr] = useState("");

  const setPoint = (key, at, label) => {
    setPts((p) => ({ ...p, [key]: { at, label } }));
    setText((t) => ({ ...t, [key]: label }));
  };

  async function search(key) {
    try {
      setErr("");
      const f = (await api(`search/geocode/v6/forward?q=${encodeURIComponent(text[key])}&limit=1&proximity=ip`)).features[0];
      if (!f) return setErr("Không tìm thấy địa chỉ.");
      setPoint(key, f.geometry.coordinates, f.properties.full_address || f.properties.name);
      map.current.flyTo({ center: f.geometry.coordinates, zoom: 14 });
    } catch (e) { setErr(e.message); }
  }

  useEffect(() => {
    if (!TOKEN) return setErr("Missing VITE_MAPBOX_TOKEN in frontend/.env.local");
    mapboxgl.accessToken = TOKEN;
    const m = new mapboxgl.Map({ container: box.current, style: "mapbox://styles/mapbox/streets-v12", center: [105.83, 21.02], zoom: 11 });
    map.current = m;
    m.addControl(new mapboxgl.GeolocateControl());
    let count = 0;
    m.on("click", async (e) => {
      const at = e.lngLat.toArray(), key = count++ % 2 ? "to" : "from";
      let label = at.map((n) => n.toFixed(5)).join(", ");
      try { label = (await api(`search/geocode/v6/reverse?longitude=${at[0]}&latitude=${at[1]}`)).features[0]?.properties.full_address || label; } catch { /* keep coordinates */ }
      setPoint(key, at, label);
    });
    m.on("load", () => {
      m.addSource("route", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({ id: "route", type: "line", source: "route", paint: { "line-color": "#0f6b5c", "line-width": 5 } });
      setReady(true);
    });
    return () => m.remove();
  }, []);

  useEffect(() => {
    if (!ready) return;
    let stale = false;
    const markers = [["from", "#0f6b5c"], ["to", "#ffb800"]].filter(([k]) => pts[k]).map(([k, color]) => new mapboxgl.Marker({ color }).setLngLat(pts[k].at).addTo(map.current));
    setTrip(null);
    map.current.getSource("route").setData({ type: "FeatureCollection", features: [] });
    if (pts.from && pts.to) (async () => {
      try {
        setErr("");
        const r = (await api(`directions/v5/mapbox/driving-traffic/${pts.from.at};${pts.to.at}?geometries=geojson&overview=full`)).routes[0];
        if (!r) throw new Error("Không tìm thấy tuyến đường.");
        const meters = Math.round(r.distance), mins = Math.max(1, Math.ceil(r.duration / 60));
        const fares = await Promise.all(TIERS.map((_, i) => contract.quote(i, meters, mins)));
        if (stale) return;
        map.current.getSource("route").setData({ type: "Feature", geometry: r.geometry });
        setTrip({ meters, mins, fares });
      } catch (e) { if (!stale) setErr(e.shortMessage || e.message); }
    })();
    return () => { stale = true; markers.forEach((x) => x.remove()); };
  }, [pts, ready]);

  return (
    <div className="split">
      <div className="box">
        {[["from", "Điểm đón"], ["to", "Điểm đến"]].map(([k, label]) => (
          <form key={k} className="row" onSubmit={(e) => { e.preventDefault(); search(k); }}>
            <label>{label}<input required value={text[k]} placeholder="Nhập địa chỉ hoặc chọn trên bản đồ" onChange={(e) => setText({ ...text, [k]: e.target.value })} /></label>
            <button>Tìm kiếm</button>
          </form>
        ))}
        {err && <p className="error">{err}</p>}
        <div ref={box} style={{ height: 420, borderRadius: 14, marginTop: 10 }} />
      </div>
      <aside className="box">
        {!trip ? <p>Chọn điểm đón và điểm đến để xem giá cước.</p> : <>
          <p>{(trip.meters / 1000).toFixed(1)} km, khoảng {trip.mins} phút</p>
          {TIERS.map(([name, wait], i) => (
            <button key={name} aria-pressed={car === i} onClick={() => setCar(i)} style={{ display: "block", width: "100%", textAlign: "left", marginBottom: 8 }}>
              <b>{name}</b>, {formatEther(trip.fares[i])} ETH<br />
              <small>Đón trong khoảng {wait} phút (mô phỏng), chuyến đi {trip.mins} phút</small>
            </button>
          ))}
          <button className="primary" disabled={busy} onClick={() => onBook(car, `${pts.from.label} đến ${pts.to.label}`, trip.meters, trip.mins, trip.fares[car])}>Đặt {TIERS[car][0]}</button>
        </>}
      </aside>
    </div>
  );
}