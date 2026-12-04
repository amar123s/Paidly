import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client.js";
import "../pages/NewInvoice.css";

const empty = { clientName: "", clientEmail: "", itemName: "", amount: "", dueDate: "", note: "" };

const EXAMPLES = [
  "Designed a logo for Ravi at Acme, $250, ravi@acme.com, due in 2 weeks",
  "Built a 5-page website for Meera, $1200, meera@studio.in, due in 30 days",
];

const addDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString("en-CA"); // YYYY-MM-DD in local time
};

function Row({ label, value, placeholder }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd className={value ? "" : "ni-ph"}>{value || placeholder}</dd>
    </div>
  );
}

export default function NewInvoice() {
  const navigate = useNavigate();
  const [notes, setNotes] = useState("");
  const [form, setForm] = useState(empty);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [aiFilled, setAiFilled] = useState(false);
  const [error, setError] = useState("");

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function generate() {
    setLoading(true);
    setError("");
    setAiFilled(false);
    try {
      const { draft } = await api("/api/agent/draft-invoice", { method: "POST", body: { notes } });
      setForm({
        clientName: draft.clientName || "",
        clientEmail: draft.clientEmail || "",
        itemName: draft.itemName || "",
        amount: draft.amountCents ? (draft.amountCents / 100).toFixed(2) : "",
        dueDate: draft.dueDate ? String(draft.dueDate).slice(0, 10) : "",
        note: draft.note || "",
      });
      setAiFilled(true);
    } catch (err) {
      console.error("AI draft failed:", err);
      setError(`AI draft failed (${err.message}). You can fill the form yourself below.`);
    } finally {
      setLoading(false);
    }
  }

  async function save(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api("/api/invoices", {
        method: "POST",
        body: {
          clientName: form.clientName,
          clientEmail: form.clientEmail,
          itemName: form.itemName,
          amountCents: Math.round(Number(form.amount) * 100),
          note: form.note || undefined,
          dueDate: form.dueDate || undefined,
        },
      });
      navigate("/");
    } catch (err) {
      setError(`Could not save: ${err.message}`);
      setSaving(false);
    }
  }

  const money = Number(form.amount || 0).toLocaleString("en-US", { style: "currency", currency: "USD" });
  const dueLabel = form.dueDate
    ? new Date(`${form.dueDate}T00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })
    : "";

  return (
    <>
      <div className="ni-head">
        <div>
          <h1>New invoice</h1>
          <p className="muted">Fill it in yourself, or describe the job and let AI do the typing.</p>
        </div>
        <Link to="/" className="btn ghost">Cancel</Link>
      </div>

      <div className="ni-grid">
        <div className="ni-main">
          <section className="card ni-ai">
            <div className="ni-ai-title">
              <span className="ni-spark">✦</span> Draft with AI <span className="ni-tag">Optional</span>
            </div>
            <textarea
              rows={3}
              maxLength={2000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Describe the job in plain words: who, what, how much, when it's due"
            />
            <div className="ni-chips">
              {EXAMPLES.map((ex) => (
                <button type="button" key={ex} className="ni-chip" onClick={() => setNotes(ex)}>
                  {ex.length > 44 ? `${ex.slice(0, 44)}…` : ex}
                </button>
              ))}
            </div>
            <div className="ni-ai-foot">
              <span className="muted">{notes.length}/2000</span>
              <button type="button" className="btn" onClick={generate} disabled={loading || notes.length < 10}>
                {loading ? "Drafting…" : "Fill the form"}
              </button>
            </div>
            {aiFilled && <p className="ni-banner">Form filled. Review every field before saving.</p>}
          </section>

          <form className="card ni-form" onSubmit={save}>
            <section className="ni-section">
              <h3>Client</h3>
              <div className="ni-fields two">
                <div><label>Name</label><input value={form.clientName} onChange={set("clientName")} placeholder="Ravi Sharma" required /></div>
                <div><label>Email</label><input type="email" value={form.clientEmail} onChange={set("clientEmail")} placeholder="ravi@acme.com" required /></div>
              </div>
            </section>

            <section className="ni-section">
              <h3>Work</h3>
              <div className="ni-fields">
                <div><label>Item</label><input value={form.itemName} onChange={set("itemName")} placeholder="Logo design" required /></div>
                <div><label>Message to client</label><textarea rows={3} value={form.note} onChange={set("note")} placeholder="Thanks for the opportunity! Let me know if you have any questions." /></div>
              </div>
            </section>

            <section className="ni-section">
              <h3>Payment</h3>
              <div className="ni-fields two">
                <div>
                  <label>Amount (USD)</label>
                  <div className="ni-money">
                    <span>$</span>
                    <input type="number" step="0.01" min="0.01" value={form.amount} onChange={set("amount")} placeholder="0.00" required />
                  </div>
                </div>
                <div>
                  <label>Due date</label>
                  <input type="date" min={addDays(0)} value={form.dueDate} onChange={set("dueDate")} />
                  <div className="ni-quick">
                    {[7, 14, 30].map((n) => (
                      <button type="button" key={n} className="ni-chip" onClick={() => setForm({ ...form, dueDate: addDays(n) })}>
                        {n} days
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {error && <p className="ni-error">{error}</p>}

            <div className="ni-footer">
              <Link to="/" className="btn ghost">Cancel</Link>
              <button className="btn" disabled={saving}>{saving ? "Saving…" : "Save as draft"}</button>
            </div>
          </form>
        </div>

        <aside className="card ni-preview">
          <p className="ni-label">Invoice preview</p>
          <div className="ni-amount">{money}</div>
          <h2 className={form.itemName ? "ni-item" : "ni-item ni-ph"}>{form.itemName || "Item description"}</h2>
          <dl className="ni-rows">
            <Row label="Billed to" value={form.clientName} placeholder="Client name" />
            <Row label="Email" value={form.clientEmail} placeholder="client@email.com" />
            <Row label="Due" value={dueLabel} placeholder="Not set" />
          </dl>
          <p className={form.note ? "ni-note" : "ni-note ni-ph"}>{form.note || "Your message to the client appears here."}</p>
          <p className="ni-hint">Saved as a draft first. Nothing is sent until you approve it.</p>
        </aside>
      </div>
    </>
  );
}