import { useState } from "react";
import { useNavigate,Link } from "react-router-dom";
import { api } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function Register(){
    const {login} = useAuth();
    const navigate= useNavigate();
    const [form,SetForm]=useState({name:"",email:"",password:""}) ;
    const [error,setError]= useState("");
    const set = (k)=>(e)=>SetForm({...form,[k]:e.target.value});


    async function submit(e) {
        e.preventDefault();
        try{
            await api("/api/auth/register",{method:"POST",body:form});
            await login(form.email,form.password);
            navigate("/")
        }catch{
            setError("Could not register. Email may be taken or password is under 8 characters");
        };    
    }
    return(
        <form className="card stack" style={{ maxWidth: 380, margin: "60px auto" }} onSubmit={submit}>
            <h1>Create account</h1>
            <div><label>Name</label><input value={form.name} onChange={set("name")} required /></div>
            <div><label>Email</label><input type="email" value={form.email} onChange={set("email")} required /></div>
            <div><label>Password</label><input type="password" value={form.password} onChange={set("password")} required /></div>
            {error && <p className="error">{error}</p>}
            <button className="btn">Sign up</button>
            <p className="muted">Have an account? <Link to="/login" style={{ color: "var(--accent)" }}>Sign in</Link></p>
        </form>
    );
};