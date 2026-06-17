import { BrowserRouter, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { Toaster } from "sonner";
import Landing from "@/pages/Landing";
import Dashboard from "@/pages/Dashboard";
import AuthCallback from "@/pages/AuthCallback";
import History from "@/pages/History";
import RecordView from "@/pages/RecordView";
import { fetchMe } from "@/lib/api";

function AppRouter() {
  const location = useLocation();
  // Detect session_id in URL fragment SYNCHRONOUSLY during render — handles OAuth return
  if (location.hash?.includes("session_id=")) {
    return <AuthCallback />;
  }
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
      <Route path="/history" element={<Protected><History /></Protected>} />
      <Route path="/history/:id" element={<Protected><RecordView /></Protected>} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}

function Protected({ children }) {
  const location = useLocation();
  const [auth, setAuth] = useState(location.state?.user ? true : null);

  useEffect(() => {
    if (location.state?.user) return;
    // If returning from OAuth, AuthCallback handles it
    if (window.location.hash?.includes("session_id=")) return;
    fetchMe().then(() => setAuth(true)).catch(() => setAuth(false));
  }, [location.state]);

  if (auth === null) {
    return (
      <div className="min-h-screen flex items-center justify-center" data-testid="loading-auth">
        <div className="label-eyebrow">Loading…</div>
      </div>
    );
  }
  if (!auth) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" richColors />
      <AppRouter />
    </BrowserRouter>
  );
}
