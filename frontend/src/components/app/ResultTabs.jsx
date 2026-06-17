import { useState } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Copy, Download, Share2, Check, FileText, Image as ImageIcon, Code, Hash, Quote, Sparkles } from "lucide-react";
import { IMG_BASE } from "@/lib/api";
import { toast } from "sonner";

const SHARE = [
  { id: "whatsapp", label: "WhatsApp", url: (u, t) => `https://wa.me/?text=${encodeURIComponent(t + " " + u)}` },
  { id: "facebook", label: "Facebook", url: (u) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}` },
  { id: "twitter", label: "X (Twitter)", url: (u, t) => `https://twitter.com/intent/tweet?url=${encodeURIComponent(u)}&text=${encodeURIComponent(t)}` },
  { id: "pinterest", label: "Pinterest", url: (u, t, img) => `https://pinterest.com/pin/create/button/?url=${encodeURIComponent(u)}&media=${encodeURIComponent(img || "")}&description=${encodeURIComponent(t)}` },
  { id: "telegram", label: "Telegram", url: (u, t) => `https://t.me/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(t)}` },
];

function CopyBtn({ text, testId, label = "Copy" }) {
  const [done, setDone] = useState(false);
  const click = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      toast.success("Copied to clipboard");
      setTimeout(() => setDone(false), 1500);
    } catch { toast.error("Copy failed"); }
  };
  return (
    <button onClick={click} data-testid={testId} className="text-xs uppercase tracking-widest inline-flex items-center gap-1 hover:text-[var(--accent)] transition-colors" style={{ color: "var(--text-3)" }}>
      {done ? <Check size={14} strokeWidth={1.5} /> : <Copy size={14} strokeWidth={1.5} />} {done ? "Copied" : label}
    </button>
  );
}

function TagList({ items, testId }) {
  return (
    <div className="flex flex-wrap gap-2" data-testid={testId}>
      {(items || []).map((t, i) => <span key={i} className="tag-chip">{t}</span>)}
    </div>
  );
}

function downloadFile(name, content, type = "text/plain") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

function downloadImage(url, filename) {
  fetch(url).then(r => r.blob()).then(b => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(b);
    link.download = filename;
    link.click();
    URL.revokeObjectURL(link.href);
  }).catch(() => toast.error("Download failed"));
}

export default function ResultTabs({ result }) {
  const t = result.text || {};
  const images = result.images || [];
  const isHindi = result.language === "hindi";
  const fontClass = isHindi ? "font-hindi" : "font-serif-display";

  const articleText = [
    t.h1,
    "",
    t.introduction,
    "",
    ...(t.article_sections || []).map(s => `${s.level === "h3" ? "###" : "##"} ${s.heading}\n\n${s.content}`),
  ].join("\n\n");

  const quotesText = (t.quotes || []).map((q, i) => `${i + 1}. ${q}`).join("\n\n");
  const shayariText = (t.shayari || []).map((s, i) => `${i + 1}.\n${s}`).join("\n\n");

  return (
    <div className="panel p-6 lg:p-10 fade-up" data-testid="result-tabs">
      <div className="flex items-start justify-between mb-6">
        <div>
          <p className="label-eyebrow mb-2">Generated for</p>
          <h2 className={`text-3xl lg:text-4xl font-light tracking-tight ${fontClass}`} data-testid="result-keyword">{result.keyword}</h2>
        </div>
      </div>

      <Tabs defaultValue="article" className="w-full">
        <TabsList className="flex space-x-2 lg:space-x-6 border-b w-full bg-transparent rounded-none h-auto p-0 justify-start overflow-x-auto" style={{ borderColor: "var(--border)" }}>
          {[
            ["article", "Article", FileText],
            ["seo", "SEO & Research", Hash],
            ["quotes", "Quotes", Quote],
            ["shayari", "Shayari", Sparkles],
            ["images", "Images", ImageIcon],
            ["html", "HTML", Code],
          ].map(([v, label, Icon]) => (
            <TabsTrigger
              key={v}
              value={v}
              data-testid={`tab-${v}`}
              className="pb-3 pt-2 px-1 text-base font-medium text-[var(--text-3)] hover:text-[var(--text)] border-b-2 border-transparent data-[state=active]:border-[var(--accent)] data-[state=active]:text-[var(--text)] data-[state=active]:shadow-none bg-transparent rounded-none transition-all inline-flex items-center gap-2"
            >
              <Icon size={16} strokeWidth={1.5} /> {label}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* Article tab */}
        <TabsContent value="article" className="mt-8" data-testid="article-content">
          <div className="flex items-center justify-between mb-6">
            <span className="label-eyebrow">SEO Article</span>
            <div className="flex gap-4">
              <CopyBtn text={articleText} testId="copy-article" />
              <button onClick={() => downloadFile(`${result.keyword.replace(/\s+/g, "-").toLowerCase()}.txt`, articleText)} className="text-xs uppercase tracking-widest inline-flex items-center gap-1 hover:text-[var(--accent)] transition-colors" data-testid="download-article-txt" style={{ color: "var(--text-3)" }}>
                <Download size={14} strokeWidth={1.5} /> TXT
              </button>
            </div>
          </div>
          <article className="prose-like max-w-3xl">
            <h1 className={`text-3xl lg:text-4xl font-light tracking-tight mb-6 ${fontClass}`}>{t.h1}</h1>
            <p className={`text-base leading-relaxed mb-8 ${isHindi ? "font-hindi" : ""}`} style={{ color: "var(--text-2)" }}>{t.introduction}</p>
            {(t.article_sections || []).map((s, i) => {
              const HeadTag = s.level === "h3" ? "h3" : "h2";
              const headSize = s.level === "h3" ? "text-xl" : "text-2xl lg:text-3xl";
              return (
                <div key={i} className="mb-8">
                  <HeadTag className={`${headSize} ${fontClass} font-normal mb-3`}>{s.heading}</HeadTag>
                  <p className={`text-base leading-relaxed ${isHindi ? "font-hindi" : ""}`} style={{ color: "var(--text-2)" }}>{s.content}</p>
                </div>
              );
            })}
          </article>
        </TabsContent>

        {/* SEO tab */}
        <TabsContent value="seo" className="mt-8 space-y-8" data-testid="seo-content">
          <div className="panel-tinted p-6">
            <span className="label-eyebrow">SEO Title</span>
            <p className={`mt-2 text-xl ${fontClass}`} data-testid="seo-title-value">{t.seo_title}</p>
          </div>
          <div className="panel-tinted p-6">
            <span className="label-eyebrow">Meta Description</span>
            <p className="mt-2 text-base" data-testid="meta-description-value" style={{ color: "var(--text-2)" }}>{t.meta_description}</p>
          </div>
          <div>
            <span className="label-eyebrow">Trending Keywords</span>
            <div className="mt-3"><TagList items={t.trending_keywords} testId="trending-keywords" /></div>
          </div>
          <div>
            <span className="label-eyebrow">Long-Tail Keywords</span>
            <div className="mt-3"><TagList items={t.long_tail_keywords} testId="long-tail-keywords" /></div>
          </div>
          <div>
            <span className="label-eyebrow">Related Searches</span>
            <div className="mt-3"><TagList items={t.related_keywords} testId="related-keywords" /></div>
          </div>
          <div>
            <span className="label-eyebrow">Suggested Future Topics</span>
            <div className="mt-3"><TagList items={t.future_topics} testId="future-topics" /></div>
          </div>
        </TabsContent>

        {/* Quotes */}
        <TabsContent value="quotes" className="mt-8" data-testid="quotes-content">
          <div className="flex items-center justify-between mb-6">
            <span className="label-eyebrow">10 Unique Quotes</span>
            <CopyBtn text={quotesText} testId="copy-all-quotes" label="Copy all" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {(t.quotes || []).map((q, i) => (
              <div key={i} className="panel p-8 flex flex-col justify-between min-h-[200px]" data-testid={`quote-card-${i}`}>
                <p className={`${fontClass} text-xl lg:text-2xl italic font-light leading-snug`} style={{ color: "var(--text)" }}>"{q}"</p>
                <div className="flex justify-end gap-3 pt-4 mt-4 border-t" style={{ borderColor: "var(--border)" }}>
                  <CopyBtn text={q} testId={`copy-quote-${i}`} />
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        {/* Shayari */}
        <TabsContent value="shayari" className="mt-8" data-testid="shayari-content">
          <div className="flex items-center justify-between mb-6">
            <span className="label-eyebrow">10 Unique Shayari</span>
            <CopyBtn text={shayariText} testId="copy-all-shayari" label="Copy all" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {(t.shayari || []).map((s, i) => (
              <div key={i} className="panel p-8 flex flex-col justify-between min-h-[200px]" data-testid={`shayari-card-${i}`}>
                <p className={`${fontClass} text-lg lg:text-xl leading-relaxed whitespace-pre-line`} style={{ color: "var(--text)" }}>{s}</p>
                <div className="flex justify-end gap-3 pt-4 mt-4 border-t" style={{ borderColor: "var(--border)" }}>
                  <CopyBtn text={s} testId={`copy-shayari-${i}`} />
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        {/* Images */}
        <TabsContent value="images" className="mt-8" data-testid="images-content">
          <div className="flex items-center justify-between mb-6">
            <span className="label-eyebrow">10 AI-Generated Images</span>
            <span className="text-xs" style={{ color: "var(--text-3)" }}>{images.length} of 10 produced</span>
          </div>
          {images.length === 0 ? (
            <div className="panel-tinted p-12 text-center" style={{ color: "var(--text-3)" }}>No images were generated. Try regenerating.</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {images.map((img, i) => {
                const fullUrl = `${IMG_BASE}${img.url}`;
                return (
                  <div key={img.id || i} className="group relative aspect-[4/5] overflow-hidden bg-[var(--surface)] panel" data-testid={`image-gallery-item-${i}`}>
                    <img src={fullUrl} alt={img.alt} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4" style={{ background: "linear-gradient(180deg, transparent 40%, rgba(0,0,0,0.7))" }}>
                      <p className="text-white text-sm font-medium">{img.headline}</p>
                      <p className="text-white/70 text-xs mt-1 truncate">{img.caption}</p>
                    </div>
                    <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                      <button onClick={() => downloadImage(fullUrl, img.filename)} data-testid={`download-image-${i}`} className="w-9 h-9 flex items-center justify-center bg-white text-black hover:bg-[var(--accent)] hover:text-white transition-colors" title="Download">
                        <Download size={16} strokeWidth={1.5} />
                      </button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button data-testid={`share-image-${i}`} className="w-9 h-9 flex items-center justify-center bg-white text-black hover:bg-[var(--accent)] hover:text-white transition-colors" title="Share">
                            <Share2 size={16} strokeWidth={1.5} />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="rounded-none">
                          {SHARE.map((s) => (
                            <DropdownMenuItem
                              key={s.id}
                              data-testid={`share-${s.id}-${i}`}
                              onClick={() => window.open(s.url(fullUrl, img.headline, fullUrl), "_blank", "noopener,noreferrer")}
                            >
                              {s.label}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* HTML */}
        <TabsContent value="html" className="mt-8" data-testid="html-content">
          <div className="flex items-center justify-between mb-6">
            <span className="label-eyebrow">Ready-to-publish HTML</span>
            <div className="flex gap-4">
              <CopyBtn text={result.html_export || ""} testId="copy-html" />
              <button onClick={() => downloadFile(`${result.keyword.replace(/\s+/g, "-").toLowerCase()}.html`, result.html_export || "", "text/html")} data-testid="download-html" className="text-xs uppercase tracking-widest inline-flex items-center gap-1 hover:text-[var(--accent)] transition-colors" style={{ color: "var(--text-3)" }}>
                <Download size={14} strokeWidth={1.5} /> Download
              </button>
              <button onClick={() => downloadFile(`${result.keyword.replace(/\s+/g, "-").toLowerCase()}.json`, JSON.stringify(result, null, 2), "application/json")} data-testid="download-json" className="text-xs uppercase tracking-widest inline-flex items-center gap-1 hover:text-[var(--accent)] transition-colors" style={{ color: "var(--text-3)" }}>
                <Download size={14} strokeWidth={1.5} /> JSON
              </button>
            </div>
          </div>
          <pre className="font-mono-ui text-xs p-6 overflow-x-auto max-h-[600px] overflow-y-auto" style={{ background: "#1a1a1a", color: "#f6f3eb", border: "1px solid var(--border)" }} data-testid="html-pre">
            <code>{result.html_export}</code>
          </pre>
        </TabsContent>
      </Tabs>
    </div>
  );
}
