import { Link, useNavigate, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { logout, fetchMe } from "@/lib/api";
import { Sparkles, LogOut, History as HistoryIcon, Plus } from "lucide-react";

export default function Navbar({ active = "dashboard" }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(location.state?.user || null);

  useEffect(() => {
    if (!user) fetchMe().then(setUser).catch(() => {});
  }, [user]);

  const doLogout = async () => {
    try { await logout(); } catch {}
    navigate("/", { replace: true });
  };

  return (
    <header className="border-b sticky top-0 z-30" style={{ borderColor: "var(--border)", background: "rgba(253,251,247,0.92)", backdropFilter: "blur(12px)" }}>
      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-4 flex items-center justify-between gap-6">
        <Link to="/dashboard" className="flex items-center gap-3" data-testid="navbar-brand">
          <div className="w-7 h-7 flex items-center justify-center" style={{ background: "var(--accent)" }}>
            <Sparkles size={14} className="text-white" strokeWidth={1.5} />
          </div>
          <span className="font-serif-display text-xl">Kalam Studio</span>
        </Link>
        <nav className="flex items-center gap-2 text-sm">
          <Link
            to="/dashboard"
            data-testid="nav-new"
            className={`px-3 py-2 inline-flex items-center gap-2 transition-colors ${active === "dashboard" ? "" : "hover:bg-[var(--surface)]"}`}
            style={{ color: active === "dashboard" ? "var(--accent)" : "var(--text-2)" }}
          >
            <Plus size={16} strokeWidth={1.5} /> New
          </Link>
          <Link
            to="/history"
            data-testid="nav-history"
            className={`px-3 py-2 inline-flex items-center gap-2 transition-colors ${active === "history" ? "" : "hover:bg-[var(--surface)]"}`}
            style={{ color: active === "history" ? "var(--accent)" : "var(--text-2)" }}
          >
            <HistoryIcon size={16} strokeWidth={1.5} /> History
          </Link>
          <div className="ml-3 flex items-center gap-3">
            {user?.picture && <img src={user.picture} alt="" className="w-8 h-8 rounded-full object-cover" />}
            <button onClick={doLogout} data-testid="logout-button" className="text-xs uppercase tracking-widest flex items-center gap-1 hover:text-[var(--accent)] transition-colors" style={{ color: "var(--text-3)" }}>
              <LogOut size={14} strokeWidth={1.5} /> Log out
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}
