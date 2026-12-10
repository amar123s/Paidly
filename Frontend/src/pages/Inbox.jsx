import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import "./Inbox.css";

const usd = (cents = 0) => (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "—";
const daysLate = (d) => (d ? Math.max(0, Math.floor((Date.now() - new Date(d)) / 86_400_000)) : 0);

// matches the tone rules the reminder prompt uses
const tone = (days) =>
  days <= 7
    ? { label: "Friendly", cls: "friendly" }
    : days <= 21
    ? { label: "Firm", cls: "firm" }
    : { label: "Final notice", cls: "final" };

export default function Inbox() {
  const [actions, setActions] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(null);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState("");

  async function load() {
    try {
      setActions(await api("/api/actions"));
    } catch (err) {
      console.error("Inbox load failed:", err);
    } finally {
      setLoaded(true);
    }
  }

  useEffect(() => {
    load();
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, []);

  async function act(id, verb) {
    setBusy(`${id}:${verb}`);
    setErrors((e) => ({ ...e, [id]: "" }));
    try {
      await api(`/api/actions/${id}/${verb}`, { method: "POST" });
      setActions((list) => list.filter((a) => a._id !== id));
      setNotice(verb === "approve" ? "Reminder sent to the client." : "Reminder rejected.");
      setTimeout(() => setNotice(""), 3000);
    } catch (err) {
      setErrors((e) => ({ ...e, [id]: `Could not ${verb}: ${err.message}` }));
      load();
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <div className="ib-head">
        <div>
          <h1>
            Agent inbox
            {actions.length > 0 && <span className="ib-count">{actions.length}</span>}
          </h1>
          <p className="muted">Reminders the agent drafted for overdue invoices.</p>
        </div>
      </div>

      <div className="ib-info">
        <span>🛡️</span>
        <p>
          The agent checks for overdue invoices every morning at 9:00 and writes a reminder.
          <strong> Nothing is sent until you approve it.</strong>
        </p>
      </div>

      {notice && <p className="ib-notice">{notice}</p>}

      {!loaded ? (
        <div className="ib-list">
          {[0, 1].map((n) => <div key={n} className="ib-skel" />)}
        </div>
      ) : actions.length === 0 ? (
        <div className="card ib-empty">
          <div className="ib-empty-icon">📭</div>
          <h2>All caught up</h2>
          <p>When an invoice goes overdue, the agent's draft reminder will show up here for your review.</p>
          <Link to="/" className="btn ghost">View invoices</Link>
        </div>
      ) : (
        <div className="ib-list">
          {actions.map((a) => {
            const inv = a.invoice ?? {};
            const days = daysLate(inv.dueDate);
            const t = tone(days);
            return (
              <article key={a._id} className="card ib-card">
                <header className="ib-top">
                  <div className="ib-client">
                    <div className="ib-avatar">{inv.clientName?.[0]?.toUpperCase() || "?"}</div>
                    <div>
                      <div className="ib-name">{inv.clientName || "Unknown client"}</div>
                      <div className="ib-sub">{inv.itemName}</div>
                    </div>
                  </div>
                  <div className="ib-meta">
                    <div className="ib-amount">{usd(inv.amountCents)}</div>
                    <div className="ib-late">
                      {days > 0 ? `${days}d overdue` : "Due"} · {fmtDate(inv.dueDate)}
                    </div>
                  </div>
                </header>

                <div className="ib-mail">
                  <div className="ib-mail-bar">
                    <span>Draft reminder</span>
                    <span className={`ib-tone ${t.cls}`}>{t.label} tone</span>
                  </div>
                  <div className="ib-mail-body">
                    <div className="ib-subject">{a.subject}</div>
                    <p>{a.message}</p>
                  </div>
                </div>

                {a.reasoning && (
                  <p className="ib-why">
                    <span>✦</span> {a.reasoning}
                  </p>
                )}

                {errors[a._id] && <p className="ib-error">{errors[a._id]}</p>}

                <footer className="ib-actions">
                  <button className="btn ghost" disabled={busy?.startsWith(a._id)} onClick={() => act(a._id, "reject")}>
                    {busy === `${a._id}:reject` ? "Rejecting…" : "Reject"}
                  </button>
                  <button className="btn" disabled={busy?.startsWith(a._id)} onClick={() => act(a._id, "approve")}>
                    {busy === `${a._id}:approve` ? "Sending…" : "Approve and send"}
                  </button>
                </footer>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}