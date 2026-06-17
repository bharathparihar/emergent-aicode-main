import { useState } from "react";
import Navbar from "@/components/app/Navbar";
import GeneratorForm from "@/components/app/GeneratorForm";
import ResultTabs from "@/components/app/ResultTabs";
import { generate } from "@/lib/api";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export default function Dashboard() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const onSubmit = async (payload) => {
    setBusy(true);
    setResult(null);
    const tId = toast.loading("Researching, writing, and painting…", { description: "This usually takes 60–90 seconds." });
    try {
      const r = await generate(payload);
      setResult(r);
      toast.success("Your content is ready", { id: tId });
      setTimeout(() => {
        document.querySelector('[data-testid="result-tabs"]')?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    } catch (e) {
      const msg = e?.response?.data?.detail || e?.message || "Generation failed";
      toast.error(msg, { id: tId });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen" style={{ background: "var(--bg)" }} data-testid="dashboard-page">
      <Navbar active="dashboard" />
      <main className="max-w-7xl mx-auto px-6 lg:px-10 py-12 space-y-12">
        <div>
          <p className="label-eyebrow mb-3">Workspace</p>
          <h1 className="font-serif-display text-4xl lg:text-5xl font-light tracking-tight">Create something beautiful.</h1>
        </div>

        <GeneratorForm onSubmit={onSubmit} busy={busy} />

        {busy && (
          <div className="panel-tinted p-8 flex items-center gap-4 fade-up" data-testid="generation-loading">
            <Loader2 size={20} className="animate-spin" style={{ color: "var(--accent)" }} />
            <div>
              <p className="font-serif-display text-xl">Crafting your content…</p>
              <p className="text-sm mt-1" style={{ color: "var(--text-3)" }}>GPT-5 is researching keywords and writing. Nano Banana is painting 10 images. Hang tight.</p>
            </div>
          </div>
        )}

        {result && <ResultTabs result={result} />}
      </main>
    </div>
  );
}
