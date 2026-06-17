import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sparkles, Wand2 } from "lucide-react";

const SUGGESTIONS = [
  "Good Morning Images",
  "Motivational Quotes",
  "Love Shayari",
  "Krishna Quotes",
  "Mahadev Status",
  "Birthday Wishes",
  "Happy Sunday Images",
];

const DEITIES = [
  { value: "krishna", label: "Krishna" },
  { value: "mahadev", label: "Mahadev (Shiva)" },
  { value: "hanuman", label: "Hanuman" },
  { value: "ram", label: "Ram" },
  { value: "sai", label: "Sai Baba" },
  { value: "ganesh", label: "Ganesh" },
];

export default function GeneratorForm({ onSubmit, busy }) {
  const [keyword, setKeyword] = useState("");
  const [language, setLanguage] = useState("english");
  const [godMode, setGodMode] = useState(false);
  const [deity, setDeity] = useState("krishna");

  const submit = (e) => {
    e?.preventDefault();
    if (!keyword.trim() || busy) return;
    onSubmit({ keyword: keyword.trim(), language, god_mode: godMode, deity: godMode ? deity : null });
  };

  return (
    <form onSubmit={submit} className="panel p-8 lg:p-10 fade-up" data-testid="generator-form">
      <p className="label-eyebrow mb-4">Start here</p>
      <h2 className="font-serif-display text-3xl lg:text-4xl font-light tracking-tight mb-8">What would you like to create today?</h2>

      <div className="space-y-6">
        <div>
          <Label htmlFor="kw" className="text-sm font-medium" style={{ color: "var(--text-2)" }}>Primary keyword</Label>
          <Input
            id="kw"
            data-testid="keyword-input"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="e.g. Good Morning Images"
            className="mt-2 w-full rounded-none border-[var(--border)] focus-visible:ring-1 focus-visible:ring-[var(--accent)] focus-visible:border-[var(--accent)] h-12 text-base"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setKeyword(s)}
                data-testid={`suggestion-${s.toLowerCase().replace(/\s+/g, "-")}`}
                className="tag-chip"
              >{s}</button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label className="text-sm font-medium" style={{ color: "var(--text-2)" }}>Language</Label>
            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger data-testid="language-select" className="mt-2 h-12 rounded-none border-[var(--border)]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-none">
                <SelectItem value="english" data-testid="lang-english">English</SelectItem>
                <SelectItem value="hindi" data-testid="lang-hindi">हिन्दी (Hindi)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="p-4 flex items-center justify-between" style={{ background: "var(--gold-soft)", border: "1px solid rgba(212,175,55,0.3)" }}>
            <div>
              <Label htmlFor="god" className="text-sm font-medium block" style={{ color: "var(--text)" }}>God / Spiritual Mode</Label>
              <p className="text-xs mt-1" style={{ color: "var(--text-3)" }}>Devotional content & imagery</p>
            </div>
            <Switch
              id="god"
              data-testid="god-mode-toggle"
              checked={godMode}
              onCheckedChange={setGodMode}
              className="data-[state=checked]:bg-[var(--gold)]"
            />
          </div>
        </div>

        {godMode && (
          <div className="fade-up">
            <Label className="text-sm font-medium" style={{ color: "var(--text-2)" }}>Deity</Label>
            <Select value={deity} onValueChange={setDeity}>
              <SelectTrigger data-testid="deity-select" className="mt-2 h-12 rounded-none border-[var(--border)]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-none">
                {DEITIES.map((d) => (
                  <SelectItem key={d.value} value={d.value} data-testid={`deity-${d.value}`}>{d.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <button
          type="submit"
          disabled={busy || !keyword.trim()}
          data-testid="generate-button"
          className="btn-primary w-full inline-flex items-center justify-center gap-2 h-14 text-base"
        >
          {busy ? (<><Sparkles size={18} className="animate-pulse" strokeWidth={1.5} /> Generating… this takes ~60–90s</>) : (<><Wand2 size={18} strokeWidth={1.5} /> Generate Everything</>)}
        </button>
        <p className="text-xs text-center" style={{ color: "var(--text-3)" }}>
          We'll produce: SEO article, keyword research, 10 quotes, 10 shayari, 10 AI images, HTML export.
        </p>
      </div>
    </form>
  );
}
