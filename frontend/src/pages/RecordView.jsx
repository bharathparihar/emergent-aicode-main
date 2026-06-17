import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import Navbar from "@/components/app/Navbar";
import ResultTabs from "@/components/app/ResultTabs";
import { fetchRecord } from "@/lib/api";
import { ArrowLeft } from "lucide-react";

export default function RecordView() {
  const { id } = useParams();
  const [rec, setRec] = useState(null);
  const [err, setErr] = useState(false);

  useEffect(() => {
    fetchRecord(id).then(setRec).catch(() => setErr(true));
  }, [id]);

  return (
    <div className="min-h-screen" style={{ background: "var(--bg)" }} data-testid="record-view-page">
      <Navbar active="history" />
      <main className="max-w-7xl mx-auto px-6 lg:px-10 py-12">
        <Link to="/history" className="inline-flex items-center gap-2 text-sm mb-8 hover:text-[var(--accent)] transition-colors" style={{ color: "var(--text-3)" }} data-testid="back-to-history">
          <ArrowLeft size={16} strokeWidth={1.5} /> Back to library
        </Link>
        {err && <p style={{ color: "var(--text-3)" }}>Record not found.</p>}
        {!err && !rec && <p style={{ color: "var(--text-3)" }}>Loading…</p>}
        {rec && <ResultTabs result={rec} />}
      </main>
    </div>
  );
}
