"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, AlertTriangle, Scale, ClipboardCheck } from "lucide-react";
import type { PropertyRecord } from "@pse/shared-types";
import { formatCurrency, formatDate, formatPropertyType, VERIFICATION_STATUS_META } from "@/lib/format";

interface ComparisonSummary {
  advantages: string[];
  tradeoffs: string[];
  missingInfo: string[];
  recommendedVerificationSteps: string[];
}

export default function ComparePage() {
  const [properties, setProperties] = useState<PropertyRecord[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [summary, setSummary] = useState<ComparisonSummary | null>(null);

  useEffect(() => {
    fetch("/api/v1/properties")
      .then((r) => r.json())
      .then((json) => {
        const list: PropertyRecord[] = json.data ?? [];
        setProperties(list);
        setSelectedIds(list.slice(0, 2).map((p) => p.id));
      });
  }, []);

  useEffect(() => {
    if (selectedIds.length === 0) {
      setSummary(null);
      return;
    }
    fetch("/api/v1/compare", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ propertyIds: selectedIds }),
    })
      .then((r) => r.json())
      .then((json) => setSummary(json.data ?? null))
      .catch(() => setSummary(null));
  }, [selectedIds]);

  const toggle = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 4 ? [...prev, id] : prev
    );
  };

  const selected = properties.filter((p) => selectedIds.includes(p.id));

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
          Module 13 · Property Comparison
        </p>
        <h1 className="text-2xl font-serif font-semibold tracking-tight mt-1">
          Side-by-Side Comparison
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Select up to 4 properties to compare advertised facts, verification statuses, and missing information.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {properties.map((p) => (
          <button
            key={p.id}
            onClick={() => toggle(p.id)}
            className={`text-xs px-3 py-1.5 rounded-md border transition-colors ${
              selectedIds.includes(p.id)
                ? "bg-[var(--accent)] text-white border-[var(--accent)]"
                : "pse-card hover:bg-[var(--surface-muted)]"
            }`}
          >
            {p.locationArea} · {formatPropertyType(p.propertyType)}
          </button>
        ))}
      </div>

      {selected.length > 0 && (
        <div className="pse-card rounded-lg overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)]">
                <th className="px-4 py-3 text-left text-xs font-semibold text-[var(--text-muted)] w-44">Attribute</th>
                {selected.map((p) => (
                  <th key={p.id} className="px-4 py-3 text-left font-semibold min-w-[200px]">
                    {p.title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)] text-xs">
              <tr>
                <td className="px-4 py-3 font-medium text-[var(--text-muted)]">Advertised Price</td>
                {selected.map((p) => (
                  <td key={p.id} className="px-4 py-3 font-semibold tabular-nums">
                    {formatCurrency(p.askingPrice, p.currency)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-[var(--text-muted)]">Location</td>
                {selected.map((p) => (
                  <td key={p.id} className="px-4 py-3">{p.locationArea}{p.locationSubArea ? `, ${p.locationSubArea}` : ""}</td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-[var(--text-muted)]">Specifications</td>
                {selected.map((p) => (
                  <td key={p.id} className="px-4 py-3">
                    {p.bedrooms ?? "—"} Bed / {p.bathrooms ?? "—"} Bath / {p.toilets ?? "—"} Toilet
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-[var(--text-muted)]">Advertised Title</td>
                {selected.map((p) => (
                  <td key={p.id} className="px-4 py-3">{p.advertisedTitle ?? "Unknown"}</td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-[var(--text-muted)]">Publication Date</td>
                {selected.map((p) => (
                  <td key={p.id} className="px-4 py-3">{formatDate(p.dates.originalPublicationDate)}</td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-[var(--text-muted)]">Verification Status</td>
                {selected.map((p) => {
                  const meta = VERIFICATION_STATUS_META[p.verificationStatus];
                  return (
                    <td key={p.id} className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded font-medium ${meta.className}`}>{meta.label}</span>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="pse-card rounded-lg p-5 space-y-2 text-xs">
            <div className="font-semibold text-sm flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" /> Advantages
            </div>
            {summary.advantages.length === 0 ? (
              <p className="text-[var(--text-muted)]">No confirmed advantages yet — verify availability first.</p>
            ) : (
              <ul className="list-disc pl-4 space-y-1 text-[var(--text-muted)]">
                {summary.advantages.map((a) => <li key={a}>{a}</li>)}
              </ul>
            )}
          </div>

          <div className="pse-card rounded-lg p-5 space-y-2 text-xs">
            <div className="font-semibold text-sm flex items-center gap-2 text-amber-700 dark:text-amber-400">
              <Scale className="w-4 h-4" /> Trade-offs
            </div>
            {summary.tradeoffs.length === 0 ? (
              <p className="text-[var(--text-muted)]">No major trade-offs flagged.</p>
            ) : (
              <ul className="list-disc pl-4 space-y-1 text-[var(--text-muted)]">
                {summary.tradeoffs.map((t) => <li key={t}>{t}</li>)}
              </ul>
            )}
          </div>

          <div className="pse-card rounded-lg p-5 space-y-2 text-xs">
            <div className="font-semibold text-sm flex items-center gap-2 text-rose-700 dark:text-rose-400">
              <AlertTriangle className="w-4 h-4" /> Missing Information
            </div>
            {summary.missingInfo.length === 0 ? (
              <p className="text-[var(--text-muted)]">All core advertised fields are present.</p>
            ) : (
              <ul className="list-disc pl-4 space-y-1 text-[var(--text-muted)]">
                {summary.missingInfo.map((m) => <li key={m}>{m}</li>)}
              </ul>
            )}
          </div>

          <div className="pse-card rounded-lg p-5 space-y-2 text-xs">
            <div className="font-semibold text-sm flex items-center gap-2 text-[var(--accent)]">
              <ClipboardCheck className="w-4 h-4" /> Recommended Verification Steps
            </div>
            <ul className="list-disc pl-4 space-y-1 text-[var(--text-muted)]">
              {summary.recommendedVerificationSteps.map((s) => <li key={s}>{s}</li>)}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
