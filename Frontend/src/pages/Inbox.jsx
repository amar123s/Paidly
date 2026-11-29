import { useEffect,useState } from "react";
import { api } from "../api/client.js";


export default function Inbox(){
    const [actions,setActions] = useState([]);
    const load = ()=> api("/api/actions").then(setActions);
    useEffect(()=>{load();}, []);

    async function act(id,verb){
        await api(`/api/actions/${id}/${verb}`,{method:"POST"});
        load();
    }


    return(
        <>
      <h1>Agent inbox</h1>
      <div className="stack">
        {actions.map((a) => (
          <div key={a._id} className="card stack">
            <div className="row" style={{ alignItems: "center" }}>
              <strong>{a.invoice.clientName} · ${(a.invoice.amountCents / 100).toFixed(2)}</strong>
              <span className="muted" style={{ textAlign: "right" }}>
                due {new Date(a.invoice.dueDate).toLocaleDateString()}
              </span>
            </div>
            <p><strong>{a.subject}</strong></p>
            <p className="muted">{a.message}</p>
            <p className="muted" style={{ fontSize: 13 }}>Why this tone: {a.reasoning}</p>
            <div className="row">
              <button className="btn" onClick={() => act(a._id, "approve")}>Approve and send</button>
              <button className="btn ghost" onClick={() => act(a._id, "reject")}>Reject</button>
            </div>
          </div>
        ))}
        {actions.length === 0 && <p className="muted">Nothing waiting for your approval.</p>}
      </div>
    </>
    )
};