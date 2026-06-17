import { useEffect, useState } from "react";
import Navbar from "@/components/app/Navbar";
import { fetchHistory, deleteRecord, IMG_BASE } from "@/lib/api";
import { Link } from "react-router-dom";
import { Trash2, ChevronRight } from "lucide-react";
import { toast } from "sonner";

export default function History() {
  const [items, setItems] = useState(null);

  const load = () => fetchHistory().then(setItems).catch(() => setItems([]));
  useEffect(() => { load(); }, []);

  const del = async (id) => {
    if (!window.confirm("Delete this generation?")) return;
    try {
      await deleteRecord(id);
      toast.success("Deleted");
      load();
    } catch { toast.error("Delete failed"); }
  };

  return (
    <div className="min-h-screen" style={{ background: "var(--bg)" }} data-testid="history-page">
      <Navbar active="history" />
      <main className="max-w-7xl mx-auto px-6 lg:px-10 py-12">
        <p className="label-eyebrow mb-3">Library</p>
        <h1 className="font-serif-display text-4xl lg:text-5xl font-light tracking-tight mb-10">Your generated content.</h1>

        {items === null && <p style={{ color: "var(--text-3)" }}>Loading…</p>}
        {items && items.length === 0 && (
          <div className="panel-tinted p-12 text-center" data-testid="history-empty">
            <p className="font-serif-display text-2xl mb-3">Nothing here yet.</p>
            <p className="text-sm" style={{ color: "var(--text-3)" }}>Generate your first piece of content from the dashboard.</p>
            <Link to="/dashboard" className="btn-primary inline-block mt-6">Open Dashboard</Link>
          </div>
        )}

        {items && items.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((it) => (
              <div key={it.id} className="panel group relative" data-testid={`history-item-${it.id}`}>
                {it.thumb ? (
                  <Link to={`/history/${it.id}`} className="block aspect-[4/5] overflow-hidden">
                    <img src={`${IMG_BASE}${it.thumb}`} alt={it.keyword} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  </Link>
                ) : (
                  <Link to={`/history/${it.id}`} className="block aspect-[4/5] flex items-center justify-center" style={{ background: "var(--surface)" }}>
                    <span className="label-eyebrow">No image</span>
                  </Link>
                )}
                <div className="p-5 flex items-start justify-between gap-3 border-t" style={{ borderColor: "var(--border)" }}>
                  <div className="min-w-0">
                    <h3 className="font-serif-display text-xl truncate">{it.keyword}</h3>
                    <p className="text-xs mt-1" style={{ color: "var(--text-3)" }}>
                      {it.language === "hindi" ? "हिन्दी" : "English"}
                      {it.god_mode ? ` · ${it.deity || "Spiritual"}` : ""}
                      {" · "}
                      {new Date(it.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button onClick={() => del(it.id)} data-testid={`delete-${it.id}`} className="w-8 h-8 flex items-center justify-center hover:bg-[var(--surface)] transition-colors" title="Delete">
                      <Trash2 size={15} strokeWidth={1.5} style={{ color: "var(--text-3)" }} />
                    </button>
                    <Link to={`/history/${it.id}`} data-testid={`open-${it.id}`} className="w-8 h-8 flex items-center justify-center hover:bg-[var(--surface)] transition-colors" title="Open">
                      <ChevronRight size={16} strokeWidth={1.5} style={{ color: "var(--text-2)" }} />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
