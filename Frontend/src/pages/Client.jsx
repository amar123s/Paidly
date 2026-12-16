import { useEffect,useState } from "react";
import {api} from "../api/client.js";
import "./Client.css";

const usd=(cents) =>`$${(cents / 100).toFixed(2)}`;
const initials = (name = "") => name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
const speed = (d) => (d == null ? "" : d <= 7 ? "fast" : d <= 21 ? "ok" : "slow");

export default function Clients(){
    const [clients,setClients]=useState([]);
    useEffect(()=>{api("/api/clients").then(setClients);},[]);

    const sum = (key) => clients.reduce((total, c) => total + c[key], 0);
    return(
       <>
      <div className="page-head">
        <h1>Clients</h1>
        <span className="muted">{clients.length} total</span>
      </div>

      <div className="client-stats">
        <div className="card client-stat"><div className="label">Clients</div><div className="value">{clients.length}</div></div>
        <div className="card client-stat"><div className="label">Total paid</div><div className="value">{usd(sum("paidCents"))}</div></div>
        <div className="card client-stat"><div className="label">Outstanding</div><div className="value">{usd(sum("outstandingCents"))}</div></div>
      </div>

      <div className="card table-scroll" style={{ padding: 0 }}>
        <table className="client-table">
          <thead>
            <tr><th>Client</th><th className="num">Invoices</th><th className="num">Paid</th><th className="num">Outstanding</th><th className="num">Avg days to pay</th></tr>
          </thead>
          <tbody>
            {clients.map((c) => (
              <tr key={c._id}>
                <td>
                  <div className="client-cell">
                    <div className="avatar">{initials(c.name)}</div>
                    <div><div className="client-name">{c.name}</div><div className="client-email">{c._id}</div></div>
                  </div>
                </td>
                <td className="num">{c.invoices}</td>
                <td className="num">{usd(c.paidCents)}</td>
                <td className="num">{usd(c.outstandingCents)}</td>
                <td className="num">
                  {c.avgDaysToPay == null ? "–" : <span className={`pill ${speed(c.avgDaysToPay)}`}>{c.avgDaysToPay.toFixed(1)} days</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {clients.length === 0 && <p className="muted" style={{ padding: 20 }}>No clients yet.</p>}
      </div>
    </>
    )
}