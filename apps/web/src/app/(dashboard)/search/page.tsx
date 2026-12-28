"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, Sparkles, AlertTriangle, CheckCircle2, Info, ExternalLink } from "lucide-react";
import type {
  PropertyMatchResult,
  PropertyRecord,
  SearchCriteria,
  SearchRecencyMonths,
  SourceHealth,
  TransactionType,
} from "@pse/shared-types";
import { formatCurrency, formatDate, MATCH_TIER_META, VERIFICATION_STATUS_META } from "@/lib/format";

const EXAMPLE_BRIEF =
  "I need a detached four-bedroom house in Gbagada or Magodo, Lagos. Budget is between ₦100 million and ₦120 million. I prefer a good residential environment, accessible roads, parking and a verified title. Exclude apartments and properties in Ajah.";

export default function SearchPage() {
  const [brief, setBrief] = useState(EXAMPLE_BRIEF);
  const [criteria, setCriteria] = useState<SearchCriteria | null>(null);
  const [parseMeta, setParseMeta] = useState<{ provider: string; warnings: string[] } | null>(null);
  const [loadingParse, setLoadingParse] = useState(false);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [results, setResults] = useState<{
    matches: PropertyMatchResult[];
    properties: PropertyRecord[];
    sourceHealth: SourceHealth[];
    queries: string[];
  } | null>(null);

  const handleParse = async () => {
    setError(null);
    setLoadingParse(true);
    try {
      const res = await fetch("/api/v1/searches/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawBrief: brief }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to parse brief");
      setCriteria(json.data.criteria);
      setParseMeta({ provider: json.data.provider, warnings: json.data.warnings });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Parse error");
    } finally {
      setLoadingParse(false);
    }
  };

  const handleRunSearch = async () => {
    if (!criteria) return;
    setError(null);
    setLoadingSearch(true);
    try {
      const res = await fetch("/api/v1/searches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ criteria }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Search failed");
      setResults({
        matches: json.data.matches,
        properties: json.data.properties,
        sourceHealth: json.data.sourceHealth,
        queries: json.data.queries,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Search error");
    } finally {
      setLoadingSearch(false);
    }
  };

  const updateCriteria = (patch: Partial<SearchCriteria>) => {
    setCriteria((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const getProperty = (id: string) => results?.properties.find((p) => p.id === id);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
          Module 3 · Hybrid Matching Engine
        </p>
        <h1 className="text-2xl font-serif font-semibold tracking-tight mt-1">
          AI Property Search
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Describe a client requirement naturally. Review and edit the extracted criteria before running discovery.
        </p>
      </div>

      {error && (
        <div className="rounded-md border border-rose-300 bg-rose-50 dark:bg-rose-950/40 dark:border-rose-900 px-4 py-3 text-sm text-rose-800 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Step 1: Brief */}
      <div className="pse-card rounded-lg p-5 space-y-4">
        <div className="flex items-center justify-between">
          <label htmlFor="brief" className="text-sm font-semibold">
            1. Client Property Brief
          </label>
          <span className="text-xs text-[var(--text-muted)]">Never invents unstated criteria</span>
        </div>
        <textarea
          id="brief"
          rows={3}
          value={brief}
          onChange={(e) => setBrief(e.target.value)}
          className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          placeholder="Describe location, budget, bedrooms, property type, title requirements, and exclusions..."
        />
        <div className="flex justify-end">
          <button
            onClick={handleParse}
            disabled={loadingParse}
            className="inline-flex items-center gap-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            {loadingParse ? "Parsing brief..." : "Parse into Structured Criteria"}
          </button>
        </div>
      </div>

      {/* Step 2: Review & Edit Extracted Criteria */}
      {criteria && (
        <div className="pse-card rounded-lg p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold">2. Review & Edit Structured Criteria</h2>
              {parseMeta && (
                <p className="text-xs text-[var(--text-muted)]">
                  Parser: {parseMeta.provider}
                </p>
              )}
            </div>
            <button
              onClick={handleRunSearch}
              disabled={loadingSearch}
              className="inline-flex items-center gap-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
            >
              <Search className="w-4 h-4" />
              {loadingSearch ? "Searching..." : "Run Property Search"}
            </button>
          </div>

          {parseMeta && parseMeta.warnings.length > 0 && (
            <div className="rounded-md border border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-900 p-3 text-xs text-amber-900 dark:text-amber-200 space-y-1">
              {parseMeta.warnings.map((w) => (
                <div key={w} className="flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <label className="space-y-1">
              <span className="text-[var(--text-muted)] font-medium">Transaction Type</span>
              <select
                value={criteria.transactionType ?? ""}
                onChange={(e) =>
                  updateCriteria({
                    transactionType: (e.target.value || null) as TransactionType | null,
                  })
                }
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-xs"
              >
                <option value="">Any</option>
                <option value="sale">Sale</option>
                <option value="rent">Rent</option>
                <option value="shortlet">Shortlet</option>
                <option value="lease">Lease</option>
                <option value="joint_venture">Joint Venture</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[var(--text-muted)] font-medium">Min Budget ({criteria.currency})</span>
              <input
                type="number"
                value={criteria.minBudget ?? ""}
                onChange={(e) =>
                  updateCriteria({
                    minBudget: e.target.value ? Number(e.target.value) : null,
                  })
                }
                placeholder="No minimum"
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-xs tabular-nums"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[var(--text-muted)] font-medium">Max Budget ({criteria.currency})</span>
              <input
                type="number"
                value={criteria.maxBudget ?? ""}
                onChange={(e) =>
                  updateCriteria({
                    maxBudget: e.target.value ? Number(e.target.value) : null,
                  })
                }
                placeholder="No maximum"
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-xs tabular-nums"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[var(--text-muted)] font-medium">Min Bedrooms</span>
              <input
                type="number"
                min={0}
                value={criteria.bedroomsMin ?? ""}
                onChange={(e) =>
                  updateCriteria({
                    bedroomsMin: e.target.value ? Number(e.target.value) : null,
                  })
                }
                placeholder="Any"
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-xs"
              />
            </label>

            <label className="space-y-1 sm:col-span-2">
              <span className="text-[var(--text-muted)] font-medium">Preferred Locations (comma-separated)</span>
              <input
                type="text"
                value={criteria.preferredLocations.join(", ")}
                onChange={(e) =>
                  updateCriteria({
                    preferredLocations: e.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="e.g. Gbagada, Magodo"
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-xs"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[var(--text-muted)] font-medium">Excluded Locations</span>
              <input
                type="text"
                value={criteria.excludedLocations.join(", ")}
                onChange={(e) =>
                  updateCriteria({
                    excludedLocations: e.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="e.g. Ajah"
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-xs"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[var(--text-muted)] font-medium">Recency Window</span>
              <select
                value={criteria.recencyMonths}
                onChange={(e) =>
                  updateCriteria({
                    recencyMonths: Number(e.target.value) as SearchRecencyMonths,
                  })
                }
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-xs"
              >
                <option value={6}>Last 6 months</option>
                <option value={12}>Last 12 months</option>
                <option value={18}>Last 18 months</option>
                <option value={24}>Last 24 months</option>
                <option value={0}>All permitted</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            {criteria.excludedLocations.map((loc) => (
              <span key={loc} className="px-2.5 py-1 rounded bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200 font-medium">
                Exclude location: {loc}
              </span>
            ))}
            {criteria.excludedPropertyTypes.map((t) => (
              <span key={t} className="px-2.5 py-1 rounded bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200 font-medium">
                Exclude type: {t.replace(/_/g, " ")}
              </span>
            ))}
            {criteria.titleRequirements.map((t) => (
              <span key={t} className="px-2.5 py-1 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200 font-medium">
                Title: {t}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Step 3: Results */}
      {results && (
        <div className="space-y-5">
          {/* Honest Source Disclosure */}
          <div className="pse-card rounded-lg p-4 text-xs space-y-2">
            <div className="flex items-center gap-2 font-semibold">
              <Info className="w-4 h-4 text-[var(--accent)]" />
              Source Discovery Coverage
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {results.sourceHealth.map((s) => (
                <div key={s.sourceKey} className="pse-muted rounded px-3 py-2 flex flex-col gap-0.5">
                  <span className="font-medium truncate">{s.sourceName}</span>
                  <span
                    className={
                      s.status === "healthy"
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-amber-700 dark:text-amber-400"
                    }
                  >
                    {s.status.replace(/_/g, " ")}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Ranked Match Cards */}
          <div className="space-y-4">
            {results.matches.map((match) => {
              const prop = getProperty(match.propertyId);
              if (!prop) return null;
              const tierMeta = MATCH_TIER_META[match.tier];
              const statusMeta = VERIFICATION_STATUS_META[prop.verificationStatus];

              return (
                <div key={match.propertyId} className="pse-card rounded-lg p-5 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded ${tierMeta.badge}`}>
                          {tierMeta.label} · {match.score}/100
                        </span>
                        <span className={`text-[11px] font-medium px-2 py-0.5 rounded ${statusMeta.className}`}>
                          {statusMeta.label}
                        </span>
                      </div>
                      <Link
                        href={`/properties/${prop.id}`}
                        className="text-base font-semibold hover:text-[var(--accent)] transition-colors inline-flex items-center gap-1.5"
                      >
                        {prop.title}
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                      <div className="text-xs text-[var(--text-muted)]">
                        {prop.locationArea}{prop.locationSubArea ? `, ${prop.locationSubArea}` : ""} ·{" "}
                        {prop.bedrooms ?? "Unknown"} bed · Advertised Title:{" "}
                        {prop.advertisedTitle ?? "Unknown"} · Published:{" "}
                        {formatDate(prop.dates.originalPublicationDate)}
                      </div>
                    </div>
                    <div className="text-left md:text-right shrink-0">
                      <div className="text-xs text-[var(--text-muted)]">Advertised Price</div>
                      <div className="text-lg font-semibold tabular-nums">
                        {formatCurrency(prop.askingPrice, prop.currency)}
                      </div>
                    </div>
                  </div>

                  {match.hardFilterFailed && (
                    <div className="rounded bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-xs text-rose-800 dark:text-rose-200">
                      <strong>Hard filter excluded:</strong> {match.hardFilterReasons.join(" · ")}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    {match.whyItMatches.length > 0 && (
                      <div className="space-y-1">
                        <div className="font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Why it matches
                        </div>
                        <ul className="list-disc pl-4 text-[var(--text-muted)] space-y-0.5">
                          {match.whyItMatches.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {(match.whatsMissing.length > 0 || match.mustVerify.length > 0) && (
                      <div className="space-y-1">
                        <div className="font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" /> Missing / Must Verify
                        </div>
                        <ul className="list-disc pl-4 text-[var(--text-muted)] space-y-0.5">
                          {[...match.whatsMissing, ...match.mustVerify].slice(0, 4).map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
