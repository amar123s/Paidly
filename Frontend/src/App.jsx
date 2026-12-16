import { Routes, Route,NavLink, Link, Navigate} from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Login from "./pages/login.jsx";
import Invoices from "./pages/invoice.jsx";
import NewInvoices from "./pages/NewInvoice.jsx";
import Register from "./pages/Register.jsx";
import Inbox from "./pages/Inbox.jsx";
import Clients from  "./pages/Client.jsx";

export default function App(){
  const {user,logout} = useAuth();

  return (
    <>
      <nav className="nav">
        <span className="brand">Paidly</span>
        {user ? (
          <>
            <NavLink to="/" end>Invoices</NavLink>
            <NavLink to="/new">New</NavLink>
            <NavLink to="/inbox">Inbox</NavLink>
            <NavLink to="/client">client</NavLink>
            <Link to="/login" onClick={logout}>Log out</Link>
          </>
        ) : (
          <>
            <Link to="/login">Sign in</Link>
            <Link to="/register">Create account</Link>
          </>
        )}
      </nav>
      <div className="container">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<ProtectedRoute><Invoices /></ProtectedRoute>} />
          <Route path="/new" element={<ProtectedRoute><NewInvoices /></ProtectedRoute>} />
          <Route path="/inbox" element={<ProtectedRoute><Inbox /></ProtectedRoute>} />
          <Route path="/client" element={<ProtectedRoute><Clients /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </>
  )
}