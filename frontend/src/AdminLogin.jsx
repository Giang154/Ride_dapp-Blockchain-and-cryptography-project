import { useState } from "react";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:4000";

export default function AdminLogin({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`${API}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Đăng nhập quản trị thất bại");
      sessionStorage.setItem("chainride_api_token", result.token);
      onLogin(result.user);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="box admin-login" onSubmit={submit} aria-label="Admin login">
      <h2>Đăng nhập quản trị</h2>
      <p className="muted">Đăng nhập bằng tài khoản quản trị để mở bảng điều khiển.</p>
      <label>Tên đăng nhập<input required autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} /></label>
      <label>Mật khẩu<input required type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" disabled={busy}>{busy ? "Đang đăng nhập…" : "Đăng nhập quản trị"}</button>
    </form>
  );
}