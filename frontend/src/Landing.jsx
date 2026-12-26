import "./Landing.css";
import { HeroArt, VehicleArt, CampaignArt, Icon, LogoMark } from "./Art.jsx";
import { VEHICLES, FAMILIES } from "./profile.js";
import { PAGES } from "./route.js";

// Thông tin liên hệ mẫu: thay bằng thông tin thật của bạn
const CONTACT = { hotline: "1900 0000", hours: "8:00 to 22:00, every day", email: "support@chainride.example" };

const FAQ = [
  ["Tôi có cần biết về tiền mã hóa không?", "Bạn cần ví MetaMask. Website chạy trên mạng thử nghiệm Sepolia với ETH thử nghiệm, không sử dụng tiền thật."],
  ["Nếu tài xế không đến thì sao?", "Bạn có thể hủy trước khi tài xế xác nhận đã đến và tiền sẽ được hoàn lại vào ví."],
  ["Khi nào tài xế được nhận tiền?", "Ngay sau khi khách xác nhận hoàn thành chuyến. Nếu khách không xác nhận trong 1 giờ, tài xế có thể nhận cước theo hợp đồng."],
  ["Ai xử lý tranh chấp?", "Tài khoản quản trị sẽ xem xét và quyết định hoàn tiền cho khách hoặc chi trả cho tài xế."],
  ["Làm thế nào để trở thành tài xế?", "Kết nối ví, mở khu vực Tài xế và gửi CCCD, bằng lái cùng giấy tờ xe. Hồ sơ sẽ được quản trị viên xét duyệt."],
];

const POINTS = [
  ["Biết trước giá cước", "Khoảng cách và thời gian được tính trước khi bạn đặt chuyến."],
  ["Tiền được giữ an toàn", "Hợp đồng thông minh giữ cước cho đến khi chuyến đi hoàn thành."],
  ["Tài xế được xác minh", "CCCD, bằng lái và giấy tờ xe được kiểm tra trước khi hoạt động."],
  ["Không phí hoa hồng", "Tài xế nhận toàn bộ cước và rút tiền về ví của mình."],
];

const COMPARE = [
  ["Ai giữ tiền của bạn", "Nền tảng", "Hợp đồng thông minh"],
  ["Phí hoa hồng", "Do nền tảng quyết định", "0%, được thực thi bởi hợp đồng"],
  ["Đánh giá", "Do nền tảng quản lý", "Được ghi lên blockchain"],
  ["Chi trả tài xế", "Sau khi nền tảng xử lý", "Ngay khi bạn xác nhận"],
];

const STEPS = [
  ["Đặt chuyến", "Chọn điểm đón và điểm đến trên bản đồ. Giá cước được hiển thị trước khi thanh toán."],
  ["Ký quỹ", "Tiền cước được khóa trong hợp đồng thông minh trong suốt chuyến đi."],
  ["Di chuyển", "Tài xế đã được duyệt nhận chuyến, đến đón và bắt đầu hành trình."],
  ["Thanh toán", "Bạn xác nhận hoàn thành và tài xế nhận tiền."],
];

const SAFETY = [
  ["shield", "Tài xế được duyệt", "Hồ sơ được kiểm tra trước khi tài xế có thể nhận chuyến."],
  ["lock", "Ký quỹ minh bạch", "Tiền cước nằm trong hợp đồng và không bên nào tự ý lấy được."],
  ["flag", "Tranh chấp công bằng", "Tiền được giữ lại cho đến khi quản trị viên đưa ra quyết định."],
  ["star", "Đánh giá minh bạch", "Đánh giá được ghi lên blockchain và không thể chỉnh sửa."],
];

const OUTCOMES = [
  ["Bạn hủy trước khi tài xế đến", "Hoàn tiền toàn bộ"],
  ["Bạn hủy sau khi tài xế đã đến", "10% cho tài xế, 90% hoàn lại cho bạn"],
  ["Không xác nhận sau 1 giờ", "Tài xế có thể nhận cước"],
  ["Một bên mở tranh chấp", "Tiền được giữ lại chờ quyết định"],
];

const NEEDS = [
  ["CCCD", "Ảnh mặt trước và mặt sau"],
  ["Bằng lái xe", "Hạng bằng phù hợp với phương tiện"],
  ["Giấy tờ xe", "Đăng ký xe và ảnh biển số"],
  ["Ví MetaMask", "Thu nhập được chuyển thẳng về ví"],
];

function Points({ items }) {
  return (
    <ol className="lp-points">
      {items.map(([t, d]) => <li key={t}><div><b>{t}</b><span>{d}</span></div></li>)}
    </ol>
  );
}

function Home({ me, connect, pick }) {
  const roles = [["rider", "Đặt chuyến"], ["driver", "Đăng ký tài xế"]];
  return (
    <section className="lp-split lp-home">
      <div className="lp-copy">
        <h1 className="band">ChainRide - Kết nối hành trình, vẹn tròn niềm tin.</h1>
        <Points items={POINTS} />
        <p className="lp-text">ChainRide kết nối hành khách và tài xế trực tiếp. Hợp đồng thông minh giữ tiền cước và thanh toán cho tài xế khi chuyến đi hoàn thành. Đây là dự án sinh viên trên mạng thử nghiệm, không sử dụng tiền thật.</p>
        <div className="lp-cta">
          {me
            ? roles.map(([k, t], i) => <button key={k} className={i ? "" : "primary"} onClick={() => pick(k)}>{t}</button>)
            : <>
                <button className="primary" onClick={connect}>Kết nối MetaMask</button>
                <a className="btn" href="#about">Cách hoạt động</a>
              </>}
        </div>
      </div>
      <div className="lp-art"><HeroArt /></div>
    </section>
  );
}

function About() {
  return (
    <section className="lp-about">
      <div className="lp-copy">
        <h1 className="band">Đặt chuyến không qua trung gian</h1>
        <p className="lp-text">Hợp đồng thông minh đóng vai trò ký quỹ. Hợp đồng giữ tiền, thực hiện các quy tắc đã lập trình và thanh toán cho tài xế khi chuyến đi hoàn thành. Mọi quy tắc đều công khai và áp dụng như nhau cho tất cả mọi người.</p>
        <dl className="lp-stats">
          <div><dt>Phí hoa hồng</dt><dd>0%</dd></div>
          <div><dt>Phí hủy khi tài xế đã đến</dt><dd>10%</dd></div>
          <div><dt>Thời gian tài xế có thể nhận cước</dt><dd>1 giờ</dd></div>
        </dl>
      </div>
      <div className="lp-card lp-table">
        <table>
          <thead><tr><th scope="col"><span className="sr">Nội dung</span></th><th scope="col">Ứng dụng thông thường</th><th scope="col" className="us">ChainRide</th></tr></thead>
          <tbody>{COMPARE.map(([a, b, c]) => <tr key={a}><th scope="row">{a}</th><td>{b}</td><td className="us">{c}</td></tr>)}</tbody>
        </table>
      </div>
      <ol className="lp-flow" aria-label="How a ride works">
        {STEPS.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}
      </ol>
    </section>
  );
}

function Vehicles() {
  return (
    <section className="lp-stack">
      <div className="lp-head">
        <h1 className="band">Chọn phương tiện phù hợp</h1>
        <p className="lp-text">Một công thức công khai tính giá cước gồm phí cơ bản, quãng đường và thời gian. Mỗi hạng xe có hệ số riêng để bạn luôn biết vì sao chuyến đi có mức giá đó.</p>
      </div>
      <div className="lp-vehicles">
        {FAMILIES.map((f) => (
          <article className="lp-card lp-vcard" key={f.type}>
            <figure><VehicleArt type={f.type} /></figure>
            <div className="lp-vbody">
              <h3>{f.title}</h3>
              <p>{f.text}</p>
              <ul className="lp-tiers">
                {VEHICLES.filter((v) => v.type === f.type).map((v) => (
                  <li key={v.name}><b>{v.tier}</b><span>{v.note}</span><em>x{v.factor}</em></li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function Safety() {
  return (
    <section className="lp-stack">
      <div className="lp-head">
        <h1 className="band">An toàn cho cả hai bên</h1>
        <p className="lp-text">Các quy tắc bảo vệ công bằng cho hành khách và tài xế, được thực thi bằng mã nguồn thay vì phụ thuộc vào một công ty.</p>
      </div>
      <div className="lp-two">
        <div className="lp-safety">
          {SAFETY.map(([icon, t, d]) => (
            <div className="lp-card" key={t}><span className="lp-ico"><Icon name={icon} size={24} /></span><h3>{t}</h3><p>{d}</p></div>
          ))}
        </div>
        <div className="lp-card lp-table">
          <h3>Nếu có sự cố</h3>
          <table>
            <tbody>{OUTCOMES.map(([a, b]) => <tr key={a}><th scope="row">{a}</th><td className="us">{b}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function Drive({ me, connect, pick }) {
  return (
    <section className="lp-split">
      <div className="lp-copy">
        <h1 className="band">Trở thành tài xế ChainRide</h1>
        <p className="lp-text">Chương trình dành cho tài xế đầu tiên: không phí hoa hồng và thu nhập được chuyển về ví ngay khi khách xác nhận. Hãy chuẩn bị bốn nhóm thông tin sau để đăng ký.</p>
        <Points items={NEEDS} />
        <div className="lp-cta">
          <button className="primary" onClick={() => (me ? pick("driver") : connect())}>{me ? "Đăng ký làm tài xế" : "Kết nối ví để đăng ký"}</button>
        </div>
      </div>
      <div className="lp-art"><CampaignArt /></div>
    </section>
  );
}

function Support() {
  return (
    <section className="lp-split lp-support">
      <div className="lp-copy">
        <h1 className="band">Chúng tôi có thể hỗ trợ gì?</h1>
        <div className="lp-faq">
          {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
        </div>
      </div>
      <aside className="lp-card lp-hot">
        <h3>Đường dây hỗ trợ</h3>
        <a className="hotline" href={`tel:${CONTACT.hotline.replace(/\s/g, "")}`}><Icon name="phone" size={30} />{CONTACT.hotline}</a>
        <p>8:00 đến 22:00, mỗi ngày</p>
        <a className="mail" href={`mailto:${CONTACT.email}`}><Icon name="mail" size={20} />{CONTACT.email}</a>
        <p className="muted">Hãy chuẩn bị mã chuyến và địa chỉ ví để chúng tôi hỗ trợ nhanh hơn.</p>
      </aside>
    </section>
  );
}

function Footer() {
  return (
    <footer className="lp-foot">
      <div className="lp-foot-grid">
        <div>
          <b className="lp-foot-logo"><LogoMark size={20} />ChainRide</b>
          <p>Đặt chuyến ngang hàng trên Ethereum. Dự án sinh viên chạy trên mạng thử nghiệm và không sử dụng tiền thật.</p>
        </div>
        <div>
          <h4>Khám phá</h4>
          {PAGES.filter(([k]) => k !== "home").map(([k, t]) => <a key={k} href={"#" + k}>{t}</a>)}
        </div>
        <div>
          <h4>Câu hỏi thường gặp</h4>
          {FAQ.slice(0, 3).map(([q]) => <a key={q} href="#support">{q}</a>)}
        </div>
        <div>
          <h4>Đường dây hỗ trợ</h4>
          <a className="foot-hot" href={`tel:${CONTACT.hotline.replace(/\s/g, "")}`}>{CONTACT.hotline}</a>
          <p>{CONTACT.hours}</p>
          <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
        </div>
      </div>
      <p className="lp-copyright">© 2026 ChainRide. Dự án sinh viên, chỉ chạy trên mạng thử nghiệm.</p>
    </footer>
  );
}

export default function Landing({ page = "home", me, connect, pick }) {
  const View = { home: Home, about: About, vehicles: Vehicles, safety: Safety, drive: Drive, support: Support }[page] || Home;
  return (
    <div className="lp">
      <main className="lp-main" key={page}><View me={me} connect={connect} pick={pick} /></main>
      <Footer />
    </div>
  );
}
