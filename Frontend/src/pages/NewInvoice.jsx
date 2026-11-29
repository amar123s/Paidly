import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client.js";

const empty = { clientName: "", clientEmail: "", itemName: "", amount: "", dueDate: "", note: "" };

export default function NewInvoice() {
  const navigate = useNavigate();
  const [notes, setNotes] = useState("");
  const [form, setForm] = useState(empty);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function generate() {
    setLoading(true);
    setError("");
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
    }
  }

  return (
    <>
      <h1>New invoice</h1>

      <div className="card stack" style={{ marginBottom: 20 }}>
        <label>Optional: describe the job and let AI fill the form</label>
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Designed a logo for Ravi at Acme, $250, ravi@acme.com, due in 2 weeks"
        />
        <button type="button" className="btn ghost" onClick={generate} disabled={loading || notes.length < 10}>
          {loading ? "Drafting…" : "Fill with AI"}
        </button>
      </div>

      <form className="card stack" onSubmit={save}>
        <div className="row">
          <div><label>Client name</label><input value={form.clientName} onChange={set("clientName")} required /></div>
          <div><label>Client email</label><input type="email" value={form.clientEmail} onChange={set("clientEmail")} required /></div>
        </div>
        <div><label>Item</label><input value={form.itemName} onChange={set("itemName")} required /></div>
        <div className="row">
          <div><label>Amount (USD)</label><input type="number" step="0.01" min="0.01" value={form.amount} onChange={set("amount")} required /></div>
          <div><label>Due date</label><input type="date" value={form.dueDate} onChange={set("dueDate")} /></div>
        </div>
        <div><label>Message to client</label><textarea rows={3} value={form.note} onChange={set("note")} /></div>
        {error && <p className="error">{error}</p>}
        <button className="btn">Save as draft</button>
      </form>
    </>
  );
}