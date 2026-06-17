import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { processSession } from "@/lib/api";

export default function AuthCallback() {
  const navigate = useNavigate();
  const hasProcessed = useRef(false);

  useEffect(() => {
    if (hasProcessed.current) return;
    hasProcessed.current = true;

    const hash = window.location.hash || "";
    const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
    const sid = params.get("session_id");
    if (!sid) {
      navigate("/", { replace: true });
      return;
    }
    processSession(sid)
      .then((user) => {
        window.history.replaceState(null, "", "/dashboard");
        navigate("/dashboard", { replace: true, state: { user } });
      })
      .catch(() => navigate("/", { replace: true }));
  }, [navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center" data-testid="auth-callback">
      <div className="label-eyebrow">Signing you in…</div>
    </div>
  );
}
