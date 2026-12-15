import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import "./Invoices.css";

const usd = (cents = 0) => (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });

const FILTERS = [
  { key: "ALL", label: "All", statuses: null },
  { key: "DRAFT", label: "Drafts", statuses: ["DRAFT"] },
  { key: "PROGRESS", label: "In progress", statuses: ["APPROVED", "SENDING"] },
  { key: "SENT", label: "Awaiting payment", statuses: ["SENT"] },
  { key: "PAID", label: "Paid", statuses: ["PAID"] },
  { key: "OTHER", label: "Failed / cancelled", statuses: ["FAILED", "CANCELLED"] },
];

const isOverdue = (i) => i.status === "SENT" && i.dueDate && new Date(i.dueDate) < new Date();
const daysOverdue = (i) => Math.max(1, Math.floor((Date.now() - new Date(i.dueDate)) / 86_400_000));
const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "—";

export default function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [stats, setStats] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  async function load() {
    try {
      const [inv, st] = await Promise.all([api("/api/invoices"), api("/api/stats")]);
      setInvoices(inv);
      setStats(st);
    } catch (err) {
      console.error("Load failed:", err);
    } finally {
      setLoaded(true);
    }
  }

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);

  async function approve(id) {
    setBusyId(id);
    setError("");
    try {
      await api(`/api/invoices/${id}/approve`, { method: "POST" });
      await load();
    } catch (err) {
      setError(`Could not approve: ${err.message}`);
    } finally {
      setBusyId(null);
    }
  }

  async function remove(inv) {
    const msg = inv.status === "SENT" ? "Cancel this invoice? The client will be notified."
        : "Delete this invoice permanently?";
    if(!window.confirm(msg)) return;
    setBusyId(inv._Id);
    setError("");
    try{
      await api(`/api/invoices/${inv._id}`,{method:"DELETE"});
      await load();
    }catch(err){
      setError(`Could not ${inv.status === "SENT" ? "cancel" : "delete"}: ${err.message}`);
    }finally{
      setBusyId(null);
    }
  }

  const sum = (s) => stats?.byStatus.find((x) => x._id === s)?.totalCents || 0;
  const count = (s) => stats?.byStatus.find((x) => x._id === s)?.count || 0;

  const counts = useMemo(
    () =>
      Object.fromEntries(
        FILTERS.map((f) => [f.key, f.statuses ? invoices.filter((i) => f.statuses.includes(i.status)).length : invoices.length])
      ),
    [invoices]
  );

  const visible = useMemo(() => {
    const active = FILTERS.find((f) => f.key === filter);
    const q = query.trim().toLowerCase();
    return invoices.filter(
      (i) =>
        (!active.statuses || active.statuses.includes(i.status)) &&
        (!q || `${i.clientName} ${i.clientEmail} ${i.itemName}`.toLowerCase().includes(q))
    );
  }, [invoices, filter, query]);

  const overdueCount = stats?.overdue ?? 0;

  return (
    <>
      <div className="iv-head">
        <div>
          <h1>Invoices</h1>
          <p className="muted">Everything you've billed, and what's still owed.</p>
        </div>
        <Link to="/new" className="btn">+ New invoice</Link>
      </div>

      <div className="iv-stats">
        <div className="card iv-stat green">
          <p className="iv-stat-label">Collected</p>
          <div className="iv-stat-value">{usd(sum("PAID"))}</div>
          <p className="iv-stat-sub">{count("PAID")} paid invoice{count("PAID") === 1 ? "" : "s"}</p>
        </div>
        <div className="card iv-stat blue">
          <p className="iv-stat-label">Outstanding</p>
          <div className="iv-stat-value">{usd(sum("SENT"))}</div>
          <p className="iv-stat-sub">{count("SENT")} awaiting payment</p>
        </div>
        <div className={`card iv-stat ${overdueCount ? "red" : ""}`}>
          <p className="iv-stat-label">Overdue</p>
          <div className="iv-stat-value">{overdueCount}</div>
          <p className="iv-stat-sub">{overdueCount ? "Need a nudge" : "All on time"}</p>
        </div>
        <div className="card iv-stat amber">
          <p className="iv-stat-label">Drafts</p>
          <div className="iv-stat-value">{count("DRAFT")}</div>
          <p className="iv-stat-sub">{count("DRAFT") ? "Ready to approve" : "Nothing pending"}</p>
        </div>
      </div>

      <div className="iv-toolbar">
        <div className="iv-tabs">
          {FILTERS.map((f) => (
            <button key={f.key} className={`iv-tab ${filter === f.key ? "on" : ""}`} onClick={() => setFilter(f.key)}>
              {f.label} <span>{counts[f.key]}</span>
            </button>
          ))}
        </div>
        <input
          className="iv-search"
          placeholder="Search client or item"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {error && <p className="iv-error">{error}</p>}

      <div className="card iv-card">
        {!loaded ? (
          <div className="iv-skeletons">
            {[0, 1, 2].map((n) => <div key={n} className="iv-skel" />)}
          </div>
        ) : invoices.length === 0 ? (
          <div className="iv-empty">
            <div className="iv-empty-icon">🧾</div>
            <h2>No invoices yet</h2>
            <p>Describe a job in plain words and let AI draft your first invoice.</p>
            <Link to="/new" className="btn">Create invoice</Link>
          </div>
        ) : visible.length === 0 ? (
          <div className="iv-empty">
            <div className="iv-empty-icon">🔍</div>
            <h2>No matches</h2>
            <p>Try a different filter or search term.</p>
          </div>
        ) : (
          <div className="iv-scroll">
            <table className="iv-table">
              <thead>
                <tr><th>Client</th><th>Item</th><th>Amount</th><th>Due</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {visible.map((i) => (
                  <tr key={i._id}>
                    <td>
                      <div className="iv-client">
                        <div className="iv-avatar">{i.clientName?.[0]?.toUpperCase() || "?"}</div>
                        <div>
                          <div className="iv-name">{i.clientName}</div>
                          <div className="iv-sub">{i.clientEmail}</div>
                        </div>
                      </div>
                    </td>
                    <td className="muted">{i.itemName}</td>
                    <td className="iv-amount">{usd(i.amountCents)}</td>
                    <td>
                      {isOverdue(i) ? (
                        <div className="iv-late">{fmtDate(i.dueDate)}<span>{daysOverdue(i)}d overdue</span></div>
                      ) : (
                        <span className="muted">{fmtDate(i.dueDate)}</span>
                      )}
                    </td>
                    <td><span className={`badge ${i.status}`}>{i.status}</span></td>
                    <td className="iv-actions">
                      {i.status === "DRAFT" && (
                        <button className="btn ghost" disabled={busyId === i._id} onClick={() => approve(i._id)}>
                          {busyId === i._id ? "Approving…" : "Approve"}
                        </button>
                      )}
                      {["DRAFT", "FAILED", "SENT"].includes(i.status) && (
                        <button className="btn ghost danger" disabled={busyId === i._id} onClick={() => remove(i)}>
                          {i.status === "SENT" ? "Cancel" : "Delete"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}