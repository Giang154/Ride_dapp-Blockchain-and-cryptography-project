// Hình minh họa vẽ riêng cho ChainRide: nét viền đậm, màu phẳng (SVG, không cần tải ảnh ngoài)
const INK = "#2b2b2b", GREEN = "#14c11d", GREEN_D = "#0b8f17", LIME = "#a2dd2f", LIME_D = "#8bbb2a";
const RED = "#e5261b", WINDOW = "#8fdcf0", CLOUD = "#dfe3f7", HUB = "#d4d8f0", MAP = "#f4efe4";
const S = { stroke: INK, strokeWidth: 4, strokeLinejoin: "round", strokeLinecap: "round" };

function Wheel({ cx, cy, r }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={INK} />
      <circle cx={cx} cy={cy} r={r * 0.52} fill={HUB} stroke={INK} strokeWidth="3" />
      <circle cx={cx} cy={cy} r={r * 0.14} fill={INK} stroke="none" />
    </g>
  );
}

function Car() {
  return (
    <g {...S}>
      <path d="M14 98V82Q14 70 28 66L74 58L100 30Q108 22 122 22H196Q210 22 220 30L250 58L286 64Q304 68 304 84V98Q304 102 300 102H18Q14 102 14 98Z" fill={GREEN} />
      <path d="M17 90H301V98H17Z" fill={GREEN_D} stroke="none" />
      <path d="M104 58L122 32H150V58ZM160 32H196Q204 32 210 38L232 58H160Z" fill={WINDOW} strokeWidth="3" />
      <path d="M158 60V90" strokeWidth="3" />
      <path d="M286 70H297Q302 70 302 76V80H286Z" fill="#7fe0ff" strokeWidth="2.5" />
      <path d="M14 78H22V90H14Z" fill={RED} strokeWidth="2.5" />
      <Wheel cx="70" cy="104" r="24" />
      <Wheel cx="250" cy="104" r="24" />
    </g>
  );
}

function Van() {
  return (
    <g {...S}>
      <path d="M14 104V62Q14 50 28 46L70 38L92 12Q98 6 110 6H236Q250 6 258 14L284 44L304 50Q320 54 320 70V104Q320 108 316 108H18Q14 108 14 104Z" fill={GREEN} />
      <path d="M17 96H317V104H17Z" fill={GREEN_D} stroke="none" />
      <path d="M96 40L110 16H138V40ZM148 16H186V40H148ZM196 16H234Q240 16 244 20L266 40H196Z" fill={WINDOW} strokeWidth="3" />
      <path d="M142 42V96M192 42V96" strokeWidth="3" />
      <path d="M112 0H232M122 0V6M222 0V6" strokeWidth="5" />
      <path d="M302 56H314Q318 56 318 62V68H302Z" fill="#7fe0ff" strokeWidth="2.5" />
      <path d="M14 66H22V80H14Z" fill={RED} strokeWidth="2.5" />
      <Wheel cx="70" cy="110" r="24" />
      <Wheel cx="262" cy="110" r="24" />
    </g>
  );
}

function Scooter() {
  return (
    <g {...S}>
      <path d="M190 118L176 50" strokeWidth="6" />
      <path d="M28 106Q26 64 62 58H100Q116 58 120 72L126 98H28Z" fill={GREEN} />
      <path d="M44 54Q44 44 56 44H92Q102 44 102 54Q102 58 96 58H50Q44 58 44 54Z" fill={INK} />
      <path d="M120 98H158V108H120Z" fill={GREEN_D} />
      <path d="M150 108L158 52Q160 44 168 44H176L180 108Z" fill={GREEN} />
      <path d="M172 46L166 14M154 12H184" strokeWidth="6" />
      <circle cx="180" cy="32" r="8" fill="#fff7b0" strokeWidth="3" />
      <path d="M172 100Q190 84 210 100" stroke={GREEN_D} strokeWidth="8" fill="none" />
      <Wheel cx="48" cy="118" r="22" />
      <Wheel cx="190" cy="118" r="22" />
    </g>
  );
}

function Cloud({ x, y, s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} {...S} strokeWidth="3.5">
      <path d="M10 52H118Q128 52 128 43Q128 33 116 31Q118 13 98 13Q90 13 84 19Q78 4 58 4Q36 4 32 24Q14 24 14 40Q4 42 4 47Q4 52 10 52Z" fill={CLOUD} />
      <path d="M40 40Q44 30 56 30" stroke="#fff" strokeWidth="4" fill="none" />
    </g>
  );
}

function Bush({ x, y, s = 1 }) {
  return (
    <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 44Q-2 22 20 20Q24 0 50 4Q68 8 70 24Q92 22 94 44Z" fill={LIME_D} {...S} />
  );
}

function MapPin({ x, y, s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke="#b9c0c6" strokeWidth="3" strokeLinejoin="round">
      <path d="M0 28C0 28 -14 14 -14 6A14 14 0 0 1 14 6C14 14 0 28 0 28Z" />
      <circle cx="0" cy="6" r="4.5" />
    </g>
  );
}

const Dash = ({ d }) => <path d={d} stroke={LIME} strokeWidth="4" strokeDasharray="10 9" fill="none" />;

export function LogoMark({ size = 30 }) {
  return (
    <svg width={size} height={size * 1.25} viewBox="0 0 32 40" aria-hidden="true">
      <path d="M16 38C16 38 3 24 3 15a13 13 0 0 1 26 0C29 24 16 38 16 38Z" fill={RED} />
      <circle cx="16" cy="15" r="5.5" fill="#fff" />
    </svg>
  );
}

const LABEL = { bike: "A green scooter", car: "A green 4-seat car", van: "A green 7-seat car" };

export function VehicleArt({ type = "car" }) {
  return (
    <svg viewBox="0 0 340 190" role="img" aria-label={LABEL[type]}>
      <Dash d="M0 178H44V150" />
      <Dash d="M340 40H300" />
      <Cloud x="246" y="6" s=".5" />
      <MapPin x="38" y="40" s=".9" />
      {type === "bike" && <g transform="translate(40 30)"><Scooter /></g>}
      {type === "car" && <g transform="translate(14 42)"><Car /></g>}
      {type === "van" && <g transform="translate(8 34)"><Van /></g>}
    </svg>
  );
}

export function HeroArt() {
  return (
    <svg viewBox="0 0 640 480" role="img" aria-label="A phone showing a map with a red pin, with a green car and a scooter in front">
      <Dash d="M8 440H70V396H168V352" />
      <Dash d="M640 132H500V224" />
      <Dash d="M180 70V150H236" />
      <MapPin x="110" y="64" />
      <MapPin x="600" y="250" s="1.1" />
      <MapPin x="52" y="300" s=".9" />

      <rect x="250" y="16" width="200" height="400" rx="34" fill={INK} />
      <rect x="260" y="26" width="180" height="380" rx="26" fill={MAP} />
      <rect x="312" y="30" width="76" height="14" rx="7" fill={INK} />
      <g stroke="#fff" strokeWidth="10" fill="none" strokeLinecap="round">
        <path d="M262 112H438M262 222H438M308 28V404M396 28V404M262 336L438 262" />
      </g>
      <g fill="#e6dcc5"><rect x="318" y="238" width="68" height="40" rx="6" /><rect x="268" y="124" width="34" height="86" rx="6" /></g>
      <g fill={LIME} {...S} strokeWidth="3"><rect x="400" y="124" width="30" height="30" transform="rotate(45 415 139)" /><rect x="272" y="290" width="26" height="26" transform="rotate(45 285 303)" /></g>
      <path d="M350 238C350 238 304 190 304 154A46 46 0 0 1 396 154C396 190 350 238 350 238Z" fill={RED} {...S} strokeWidth="5" />
      <circle cx="350" cy="154" r="17" fill={MAP} {...S} />

      <Cloud x="452" y="132" s="1.25" />
      <Cloud x="64" y="150" s=".7" />
      <Bush x="14" y="360" s="1.15" />
      <g transform="translate(44 262) scale(1.1)"><Car /></g>
      <Bush x="430" y="392" s="1.1" />
      <Bush x="548" y="396" s=".85" />
      <g transform="translate(396 292)"><Scooter /></g>
    </svg>
  );
}

export function CampaignArt() {
  return (
    <svg viewBox="0 0 440 360" role="img" aria-label="Zero percent commission badge with a green car">
      <Dash d="M0 330H60V290H140" />
      <Dash d="M440 70H350V120" />
      <MapPin x="60" y="60" />
      <MapPin x="400" y="260" />
      <circle cx="220" cy="150" r="118" fill={LIME} {...S} strokeWidth="5" />
      <text x="220" y="170" textAnchor="middle" fontSize="96" fontWeight="800" fill={INK}>0%</text>
      <text x="220" y="206" textAnchor="middle" fontSize="19" fontWeight="700" fill={INK}>platform commission</text>
      <Cloud x="300" y="20" s=".8" />
      <Bush x="20" y="268" s="1.1" />
      <g transform="translate(86 228) scale(.9)"><Car /></g>
      <Bush x="330" y="286" s=".9" />
    </svg>
  );
}

export function ApplyArt() {
  return (
    <svg viewBox="0 0 300 170" role="img" aria-label="An ID card with a tick">
      <rect x="14" y="20" width="204" height="130" rx="14" fill="#fff" {...S} />
      <path d="M14 34a14 14 0 0114-14h176a14 14 0 0114 14v16H14z" fill={LIME} {...S} />
      <circle cx="64" cy="92" r="17" fill={LIME_D} {...S} strokeWidth="3" />
      <path d="M32 140q0-26 32-26t32 26z" fill={LIME_D} {...S} strokeWidth="3" />
      <rect x="116" y="80" width="86" height="8" rx="4" fill={CLOUD} />
      <rect x="116" y="98" width="64" height="8" rx="4" fill={CLOUD} />
      <rect x="116" y="116" width="76" height="8" rx="4" fill={CLOUD} />
      <circle cx="232" cy="118" r="34" fill={GREEN} {...S} strokeWidth="5" />
      <path d="M216 118l11 11 21-23" stroke="#fff" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const ICONS = {
  shield: ["M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z", "M8.5 12l2.5 2.5 4.5-5"],
  lock: ["M6 11h12v9H6z", "M8.5 11V8a3.5 3.5 0 017 0v3"],
  star: ["M12 3.5l2.6 5.4 5.9.8-4.3 4.2 1 5.9L12 16.9l-5.2 2.9 1-5.9L3.5 9.7l5.9-.8z"],
  doc: ["M7 3h7l4 4v14H7z", "M14 3v4h4", "M9.5 12h6", "M9.5 16h6"],
  pin: ["M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z", "M12 7.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z"],
  camera: ["M4 8h3l2-3h6l2 3h3v11H4z", "M12 9.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z"],
  check: ["M5 12.5l4.5 4.5L19 7.5"],
  flag: ["M5 21V4", "M5 4h12l-2.5 4L17 12H5"],
  user: ["M12 12a4 4 0 100-8 4 4 0 000 8z", "M4.5 20c0-4 3.5-6 7.5-6s7.5 2 7.5 6"],
  search: ["M11 18a7 7 0 100-14 7 7 0 000 14z", "M20 20l-4-4"],
  phone: ["M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"],
  mail: ["M3 6h18v12H3z", "M3 7l9 7 9-7"],
  x: ["M6 6l12 12M18 6L6 18"],
};

export function Icon({ name, size = 22 }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {(ICONS[name] || []).map((d, i) => <path key={i} d={d} />)}
    </svg>
  );
}
