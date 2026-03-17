"use client";

import { useState } from "react";

interface NoButDetails {
  label: string;
  description: string;
  timeline?: { year: string; event: string }[];
}

interface Alternative {
  name: string;
  description: string;
  website?: string | null;
  address?: string | null;
}

interface CheckResult {
  verdict: "yes" | "no" | "no_but" | "unknown";
  firm?: string | null;
  operating_subsidiary?: string | null;
  oneliner: string;
  confidence: "high" | "low";
  source_url?: string | null;
  business_type?: string;
  no_but_details?: NoButDetails;
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [showTimeline, setShowTimeline] = useState(false);
  const [alternatives, setAlternatives] = useState<Alternative[] | null>(null);
  const [loadingAlts, setLoadingAlts] = useState(false);
  const [showAlts, setShowAlts] = useState(false);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!query.trim() || loading) return;

    setLoading(true);
    setResult(null);
    setAlternatives(null);
    setShowAlts(false);
    setShowTimeline(false);

    try {
      const res = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ business: query.trim(), city: city.trim() }),
      });

      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setResult(data);
    } catch {
      setResult({
        verdict: "unknown",
        oneliner: "Something went wrong. The irony is noted.",
        confidence: "low",
      });
    } finally {
      setLoading(false);
    }
  };

  const loadAlternatives = async () => {
    if (!result?.business_type || !city.trim()) return;
    setLoadingAlts(true);
    setShowAlts(true);

    try {
      const res = await fetch("/api/alternatives", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessType: result.business_type,
          businessName: query.trim(),
          city: city.trim(),
        }),
      });

      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setAlternatives(data.alternatives || []);
    } catch {
      setAlternatives([]);
    } finally {
      setLoadingAlts(false);
    }
  };

  const getVerdictClass = (verdict: string) => {
    switch (verdict) {
      case "yes": return "text-[#c0392b]";
      case "no": return "text-[#1a5c38]";
      case "no_but": return "text-[#a05c00]";
      default: return "text-[#0a0a0a]";
    }
  };

  const getVerdictText = (verdict: string) => {
    switch (verdict) {
      case "yes": return "YEAH.";
      case "no": return "NO.";
      case "no_but": return "NO, BUT.";
      default: return "UNKNOWN.";
    }
  };

  const formatSourceUrl = (url: string) => {
    try {
      const parsed = new URL(url);
      const display = parsed.hostname.replace("www.", "") + parsed.pathname.replace(/\/$/, "").substring(0, 48);
      return display;
    } catch {
      return url;
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f4ef] text-[#0a0a0a] font-mono flex flex-col">
      <main className="flex-1 px-10 py-14 max-w-[760px]">
        {/* Header */}
        <header className="mb-16">
          <h1 className="text-xs font-medium tracking-[0.18em] uppercase text-[#888]">
            is it private equity?
          </h1>
        </header>

        {/* Input Area */}
        <div className="flex flex-col gap-5 max-w-[680px]">
          {/* Business Field */}
          <div className="flex flex-col gap-2.5">
            <label className="text-[10px] tracking-[0.22em] uppercase text-[#888]">
              Business
            </label>
            <div className="flex items-end border-b-2 border-[#0a0a0a] pb-2">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                placeholder="e.g. Olive Garden"
                className="flex-1 bg-transparent border-none outline-none text-[22px] tracking-[0.02em] placeholder:text-[#ccc]"
                disabled={loading}
              />
              <button
                onClick={() => handleSubmit()}
                disabled={loading || !query.trim()}
                className="font-mono text-[11px] font-medium tracking-[0.18em] uppercase bg-transparent border-none text-[#888] cursor-pointer pl-6 whitespace-nowrap transition-colors hover:text-[#0a0a0a] disabled:text-[#ccc] disabled:cursor-default"
              >
                {loading ? "..." : "check →"}
              </button>
            </div>
          </div>

          {/* City Field */}
          <div className="flex flex-col gap-2.5">
            <label className="text-[10px] tracking-[0.22em] uppercase text-[#888]">
              Your city <span className="text-[#ccc] tracking-[0.08em] normal-case">(optional — for local alternatives)</span>
            </label>
            <div className="flex items-end border-b-2 border-[#ddd] pb-2">
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                placeholder="e.g. Los Angeles"
                className="flex-1 bg-transparent border-none outline-none text-[15px] tracking-[0.02em] placeholder:text-[#ccc]"
                disabled={loading}
              />
            </div>
          </div>
        </div>

        {/* Result */}
        {(result || loading) && (
          <div className={`mt-[72px] max-w-[680px] transition-all duration-300 ${loading ? "opacity-50" : "opacity-100"}`}>
            {/* Verdict */}
            <div
              className={`font-['Bebas_Neue'] text-[clamp(80px,16vw,160px)] leading-[0.88] tracking-[0.01em] mb-8 ${
                loading ? "text-[#ccc]" : getVerdictClass(result?.verdict || "unknown")
              }`}
            >
              {loading ? "SEARCHING." : getVerdictText(result?.verdict || "unknown")}
            </div>

            {/* Firm */}
            {result?.firm && (
              <div className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#888] mb-3.5">
                {result.firm.toUpperCase()}
                {result.operating_subsidiary && (
                  <span className="block text-[10px] tracking-[0.15em] mt-1 text-[#bbb]">
                    via {result.operating_subsidiary}
                  </span>
                )}
              </div>
            )}

            {/* One-liner */}
            {result?.oneliner && (
              <p className="text-base leading-[1.6] text-[#0a0a0a] max-w-[520px]">
                {result.oneliner}
              </p>
            )}

            {/* Source Link */}
            {result?.source_url && (
              <a
                href={result.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="block mt-3 text-[10px] tracking-[0.06em] text-[#888] no-underline break-all max-w-[520px] hover:text-[#0a0a0a]"
              >
                ↗ {formatSourceUrl(result.source_url)}
              </a>
            )}

            {/* Confidence Note */}
            {result?.confidence === "low" && (
              <p className="mt-3.5 text-[10px] tracking-[0.12em] uppercase text-[#bbb]">
                Low confidence — verify this one
              </p>
            )}

            {/* NO, BUT Section */}
            {result?.verdict === "no_but" && result.no_but_details && (
              <div className="mt-10 border-t border-[#ddd] pt-7">
                <div className="text-[10px] tracking-[0.22em] uppercase text-[#a05c00] mb-2.5">
                  {result.no_but_details.label || "OUTSIDE CAPITAL INVOLVED"}
                </div>
                <p className="text-sm leading-[1.65] text-[#0a0a0a] max-w-[520px] mb-5">
                  {result.no_but_details.description}
                </p>

                {/* Timeline */}
                {result.no_but_details.timeline && result.no_but_details.timeline.length > 0 && (
                  <>
                    <button
                      onClick={() => setShowTimeline(!showTimeline)}
                      className="font-mono text-[10px] font-medium tracking-[0.18em] uppercase bg-transparent border-none text-[#888] cursor-pointer p-0 transition-colors hover:text-[#0a0a0a]"
                    >
                      {showTimeline ? "Hide funding history ↑" : "Show funding history ↓"}
                    </button>

                    {showTimeline && (
                      <div className="flex flex-col mt-5">
                        {result.no_but_details.timeline.map((item, i) => (
                          <div key={i} className="grid grid-cols-[52px_1fr] gap-5 py-3 border-t border-[#ddd]">
                            <div className="text-[11px] font-medium tracking-[0.1em] text-[#a05c00] pt-0.5">
                              {item.year}
                            </div>
                            <div className="text-[13px] leading-[1.6] text-[#0a0a0a]">
                              {item.event}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Find Alternatives Button */}
            {city.trim() && (result?.verdict === "yes" || result?.verdict === "no_but") && result?.business_type && !showAlts && (
              <button
                onClick={loadAlternatives}
                disabled={loadingAlts}
                className="mt-10 font-mono text-[10px] font-medium tracking-[0.18em] uppercase bg-transparent border-none text-[#888] cursor-pointer p-0 transition-colors hover:text-[#0a0a0a] disabled:text-[#ccc] disabled:cursor-default"
              >
                Find independent alternatives in {city} ↓
              </button>
            )}

            {/* Alternatives Section */}
            {showAlts && (
              <div className="mt-12 border-t border-[#ddd] pt-7">
                <div className="text-[10px] tracking-[0.22em] uppercase text-[#888] mb-5">
                  Independent {result?.business_type} alternatives in {city}
                </div>

                {loadingAlts ? (
                  <div className="text-xs text-[#bbb] tracking-[0.1em] py-3.5 border-t border-[#ddd]">
                    Searching...
                  </div>
                ) : alternatives && alternatives.length > 0 ? (
                  alternatives.map((alt, i) => {
                    const mapsUrl = alt.address
                      ? `https://www.google.com/maps/search/${encodeURIComponent(alt.name + " " + alt.address)}`
                      : `https://www.google.com/maps/search/${encodeURIComponent(alt.name + " " + city)}`;
                    const linkUrl = alt.website || mapsUrl;
                    const linkLabel = alt.website ? "↗ website" : "↗ google maps";

                    return (
                      <div key={i} className="py-3.5 border-t border-[#ddd]">
                        <div className="text-sm font-medium tracking-[0.04em] mb-1">{alt.name}</div>
                        <div className="text-xs text-[#888] leading-[1.5]">{alt.description}</div>
                        <a
                          href={linkUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block mt-1.5 text-[10px] tracking-[0.06em] text-[#888] no-underline hover:text-[#0a0a0a]"
                        >
                          {linkLabel}
                        </a>
                      </div>
                    );
                  })
                ) : (
                  <div className="py-3.5 border-t border-[#ddd]">
                    <div className="text-xs text-[#888] leading-[1.5]">
                      No confirmed independent alternatives found. Try a local search.
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="px-10 pb-10 pt-[72px] max-w-[760px]">
        <p className="text-[10px] text-[#bbb] leading-[1.8] tracking-[0.04em] max-w-[540px] mb-3.5">
          Results are based on publicly available information and AI-assisted web research. Ownership structures change. Treat this as a starting point, not a source of record. Verify before making decisions. No affiliation with any business or investment firm.
        </p>
        <p className="text-[10px] text-[#ccc] tracking-[0.1em]">
          no agenda. just answers.
        </p>
      </footer>
    </div>
  );
}
