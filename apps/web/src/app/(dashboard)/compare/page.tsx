"use client";

import { useEffect, useState } from "react";
import type { PropertyRecord } from "@pse/shared-types";
import { formatCurrency, formatDate, formatPropertyType, VERIFICATION_STATUS_META } from "@/lib/format";

export default function ComparePage() {
  const [properties, setProperties] = useState<PropertyRecord[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    fetch("/api/v1/properties")
      .then((r) => r.json())
      .then((json) => {
        const list: PropertyRecord[] = json.data ?? [];
        setProperties(list);
        setSelectedIds(list.slice(0, 2).map((p) => p.id));
      });
  }, []);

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
    </div>
  );
}
