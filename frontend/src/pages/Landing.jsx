import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { fetchMe } from "@/lib/api";
import { ArrowUpRight, Sparkles, Languages, Image as ImageIcon, FileText, History as HistoryIcon } from "lucide-react";

// REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
function startGoogleLogin() {
  const redirectUrl = window.location.origin + "/dashboard";
  window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
}

export default function Landing() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (window.location.hash?.includes("session_id=")) return;
    fetchMe()
      .then(() => navigate("/dashboard", { replace: true }))
      .catch(() => setChecking(false));
  }, [navigate]);

  if (checking) {
    return <div className="min-h-screen flex items-center justify-center"><span className="label-eyebrow">Loading…</span></div>;
  }

  return (
    <div className="min-h-screen" style={{ background: "var(--bg)" }} data-testid="landing-page">
      {/* Header */}
      <header className="border-b" style={{ borderColor: "var(--border)" }}>
        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 flex items-center justify-center" style={{ background: "var(--accent)" }}>
              <Sparkles size={16} className="text-white" strokeWidth={1.5} />
            </div>
            <span className="font-serif-display text-2xl tracking-tight" data-testid="brand-name">Kalam Studio</span>
          </div>
          <button
            data-testid="header-signin-button"
            onClick={startGoogleLogin}
            className="btn-secondary text-sm"
          >
            Sign in with Google
          </button>
        </div>
      </header>

      {/* Hero */}
      <section className="relative grain">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-20 lg:py-32 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7">
            <p className="label-eyebrow mb-6">SEO • Quotes • Shayari • AI Images</p>
            <h1 className="font-serif-display text-4xl sm:text-5xl lg:text-6xl font-light tracking-tight leading-[1.05]" data-testid="hero-title">
              One keyword.<br />
              <span style={{ color: "var(--accent)" }}>An entire publishable page.</span>
            </h1>
            <p className="mt-8 text-lg leading-relaxed max-w-xl" style={{ color: "var(--text-2)" }}>
              Transform any keyword — from <em>Good Morning Images</em> to <em>Krishna Quotes</em> —
              into a 1,500-word SEO article, ten original quotes, ten shayari, and ten AI-generated
              images with smart text overlays. Ready to publish, ready to monetize.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <button
                data-testid="hero-cta-button"
                onClick={startGoogleLogin}
                className="btn-primary inline-flex items-center gap-2"
              >
                Start creating free <ArrowUpRight size={18} strokeWidth={1.5} />
              </button>
              <span className="text-sm" style={{ color: "var(--text-3)" }}>
                Sign in with Google · No credit card · AdSense-friendly
              </span>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/5] overflow-hidden" style={{ border: "1px solid var(--border)" }}>
              <img
                src="https://images.unsplash.com/photo-1499750310107-5fef28a66643?crop=entropy&cs=srgb&fm=jpg&q=85"
                alt="Calm writing workspace"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 flex flex-col justify-end p-6" style={{ background: "linear-gradient(180deg, transparent 30%, rgba(0,0,0,0.55))" }}>
                <p className="font-serif-display italic text-white text-2xl">"Have a Wonderful Day"</p>
                <p className="text-white/80 text-xs mt-2 tracking-widest uppercase">Sample image headline</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features strip */}
      <section className="border-t" style={{ borderColor: "var(--border)" }}>
        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-20 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-0 divide-x" style={{ borderColor: "var(--border)" }}>
          {[
            { icon: FileText, title: "SEO Article", body: "1,000–1,500 words with H1/H2/H3, meta tags, and natural keyword placement." },
            { icon: Sparkles, title: "Quotes & Shayari", body: "Ten original quotes and ten heartfelt shayari, every single time." },
            { icon: ImageIcon, title: "10 AI Images", body: "HD, social-ready visuals with smart text overlays — different for every image." },
            { icon: Languages, title: "Hindi + English", body: "Toggle language. Toggle God Mode. Devotional content when you want it." },
          ].map((f, i) => {
            const Icon = f.icon;
            return (
              <div key={i} className="p-8" style={{ borderColor: "var(--border)" }}>
                <Icon size={22} strokeWidth={1.5} style={{ color: "var(--accent)" }} />
                <h3 className="font-serif-display text-2xl mt-6 mb-3">{f.title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: "var(--text-2)" }}>{f.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Workflow */}
      <section className="border-t" style={{ borderColor: "var(--border)", background: "var(--surface)" }}>
        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-24">
          <p className="label-eyebrow mb-4">The flow</p>
          <h2 className="font-serif-display text-3xl sm:text-4xl lg:text-5xl font-light leading-tight max-w-2xl">
            From a single keyword to a fully published page in under two minutes.
          </h2>
          <ol className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-12">
            {[
              ["01", "Type your keyword", "Like 'Good Morning Images' or 'Mahadev Status'. Choose language, toggle God Mode."],
              ["02", "AI does the work", "GPT-5 researches, writes, and outlines. Gemini Nano Banana paints ten images."],
              ["03", "Copy, export, publish", "HTML, DOCX, TXT, JSON. Ship to WordPress, Blogger, or your own site."],
            ].map(([num, title, body]) => (
              <li key={num}>
                <div className="font-mono-ui text-sm tracking-widest" style={{ color: "var(--accent)" }}>{num}</div>
                <h3 className="font-serif-display text-2xl mt-3 mb-3">{title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: "var(--text-2)" }}>{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t" style={{ borderColor: "var(--border)" }}>
        <div className="max-w-4xl mx-auto px-6 lg:px-12 py-24 text-center">
          <HistoryIcon size={28} strokeWidth={1.5} className="mx-auto mb-6" style={{ color: "var(--accent)" }} />
          <h2 className="font-serif-display text-3xl sm:text-4xl lg:text-5xl font-light leading-tight">
            Built for bloggers who want to publish daily.
          </h2>
          <p className="mt-6 text-lg" style={{ color: "var(--text-2)" }}>
            Every generation is saved in your history. Edit, regenerate, or export — anytime.
          </p>
          <button
            data-testid="footer-cta-button"
            onClick={startGoogleLogin}
            className="btn-primary mt-10 inline-flex items-center gap-2"
          >
            Get started with Google <ArrowUpRight size={18} strokeWidth={1.5} />
          </button>
        </div>
      </section>

      <footer className="border-t py-8 text-center text-xs" style={{ borderColor: "var(--border)", color: "var(--text-3)" }}>
        Kalam Studio · AI Content & Image Generator · {new Date().getFullYear()}
      </footer>
    </div>
  );
}
