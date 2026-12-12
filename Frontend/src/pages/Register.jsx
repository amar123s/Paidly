import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { User, Mail, Lock, Eye, EyeOff } from "lucide-react";
import { api } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import "./login.css";
import "./register.css";

export default function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const longEnough = form.password.length >= 8;

  async function submit(e) {
    e.preventDefault();
    if (!longEnough) return setError("Password must be at least 8 characters.");
    setError("");
    setLoading(true);
    try {
      await api("/api/auth/register", { method: "POST", body: form });
      await login(form.email, form.password);
      navigate("/");
    } catch {
      setError("Could not register. This email may already be in use.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="lg-wrap">
      <aside className="lg-side">
        <div className="lg-logo">Paidly<span>.</span></div>
        <p className="lg-tag">Set up in a minute. Send your first invoice today.</p>
        <ul className="lg-points">
          <li><i className="lg-dot" /><div><b>No spreadsheets</b>Every invoice and client in one place.</div></li>
          <li><i className="lg-dot" /><div><b>You stay in control</b>Nothing is sent until you approve it.</div></li>
          <li><i className="lg-dot" /><div><b>Free to try</b>Runs on the PayPal sandbox.</div></li>
        </ul>
      </aside>

      <form className="lg-form" onSubmit={submit}>
        <h1>Create account</h1>
        <p className="muted lg-sub">Start getting paid on time.</p>

        <div className="lg-field">
          <label htmlFor="name">Full name</label>
          <div className="lg-input">
            <User className="lg-icon" />
            <input id="name" autoComplete="name" placeholder="Your name" value={form.name} onChange={set("name")} required />
          </div>
        </div>

        <div className="lg-field">
          <label htmlFor="email">Email</label>
          <div className="lg-input">
            <Mail className="lg-icon" />
            <input id="email" type="email" autoComplete="email" placeholder="you@company.com" value={form.email} onChange={set("email")} required />
          </div>
        </div>

        <div className="lg-field">
          <label htmlFor="password">Password</label>
          <div className="lg-input">
            <Lock className="lg-icon" />
            <input id="password" type={show ? "text" : "password"} autoComplete="new-password" placeholder="At least 8 characters"
              value={form.password} onChange={set("password")} required />
            <button type="button" className="lg-eye" onClick={() => setShow(!show)} aria-label="Toggle password visibility">
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          <p className={`rg-hint ${longEnough ? "ok" : ""}`}>{longEnough ? "✓ Looks good" : "Use at least 8 characters"}</p>
        </div>

        {error && <p className="lg-error">{error}</p>}

        <button className="btn lg-submit" disabled={loading}>
          {loading ? <span className="lg-spin" /> : "Create account"}
        </button>

        <p className="lg-foot muted">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </div>
  );
}