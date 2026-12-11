import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import "./login.css";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      navigate("/");
    } catch {
      setError("Invalid email or password");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="lg-wrap">
      <aside className="lg-side">
        <div className="lg-logo">Paidly<span>.</span></div>
        <p className="lg-tag">Get paid on time, without chasing clients.</p>
        <ul className="lg-points">
          <li><i className="lg-dot" /><div><b>AI-drafted invoices</b>Describe the job, review, send.</div></li>
          <li><i className="lg-dot" /><div><b>Paid via PayPal</b>Status updates the moment a client pays.</div></li>
          <li><i className="lg-dot" /><div><b>Smart reminders</b>Polite nudges you approve first.</div></li>
        </ul>
      </aside>

      <form className="lg-form" onSubmit={submit}>
        <h1>Welcome back</h1>
        <p className="muted lg-sub">Sign in to your Paidly workspace.</p>

        <div className="lg-field">
          <label htmlFor="email">Email</label>
          <div className="lg-input">
            <Mail className="lg-icon" />
            <input id="email" type="email" autoComplete="email" placeholder="you@company.com"
              value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
        </div>

        <div className="lg-field">
          <label htmlFor="password">Password</label>
          <div className="lg-input">
            <Lock className="lg-icon" />
            <input id="password" type={show ? "text" : "password"} autoComplete="current-password"
              placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button type="button" className="lg-eye" onClick={() => setShow(!show)} aria-label="Toggle password visibility">
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        {error && <p className="lg-error">{error}</p>}

        <button className="btn lg-submit" disabled={loading}>
          {loading ? <span className="lg-spin" /> : "Sign in"}
        </button>

        <p className="lg-foot muted">
          Don't have an account? <Link to="/register">Create one</Link>
        </p>
      </form>
    </div>
  );
}