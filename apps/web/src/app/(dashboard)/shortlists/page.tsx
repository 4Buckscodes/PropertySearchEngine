"use client";

import { useEffect, useState } from "react";
import { Printer, ExternalLink } from "lucide-react";
import type { ClientRecord, PropertyRecord, ShortlistRecord } from "@pse/shared-types";
import { formatCurrency, formatDate, VERIFICATION_STATUS_META } from "@/lib/format";

export default function ShortlistsPage() {
  const [shortlists, setShortlists] = useState<ShortlistRecord[]>([]);
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [properties, setProperties] = useState<PropertyRecord[]>([]);

  useEffect(() => {
    fetch("/api/v1/shortlists")
      .then((r) => r.json())
      .then((json) => {
        setShortlists(json.data ?? []);
        setClients(json.clients ?? []);
        setProperties(json.properties ?? []);
      });
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 print:hidden">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            Module 14 · Client Reports
          </p>
          <h1 className="text-2xl font-serif font-semibold tracking-tight mt-1">
            Branded Property Shortlists
          </h1>
        </div>
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
        >
          <Printer className="w-4 h-4" /> Print / Export PDF
        </button>
      </div>

      {shortlists.map((sl) => {
        const client = clients.find((c) => c.id === sl.clientId);
        const props = properties.filter((p) => sl.propertyIds.includes(p.id));
        return (
          <div key={sl.id} className="pse-card rounded-lg p-6 lg:p-8 space-y-6">
            <div className="border-b border-[var(--border)] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold tracking-[0.2em] text-[var(--accent)]">
                  ABUNDANCE ABODE REALTY · PROPERTY SHORTLIST
                </div>
                <h2 className="text-2xl font-serif font-semibold mt-1">{sl.title}</h2>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Client Reference: {client?.referenceCode ?? sl.referenceCode}
                  {client ? ` · ${client.fullName}` : ""}
                </p>
              </div>
              <div className="text-xs text-[var(--text-muted)] sm:text-right">
                <div>Report Ref: {sl.referenceCode}</div>
                <div>Generated: {formatDate(sl.createdAt)}</div>
              </div>
            </div>

            <div className="pse-muted rounded-md p-4 text-xs space-y-1">
              <div className="font-semibold">Search Requirements</div>
              <p className="text-[var(--text-muted)]">{sl.searchRequirements}</p>
            </div>

            <div className="space-y-4">
              {props.map((p, idx) => {
                const status = VERIFICATION_STATUS_META[p.verificationStatus];
                return (
                  <div key={p.id} className="border border-[var(--border)] rounded-md p-4 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-xs text-[var(--text-muted)]">Option {idx + 1}</div>
                        <div className="text-base font-semibold">{p.title}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-base font-semibold tabular-nums">
                          {formatCurrency(p.askingPrice, p.currency)}
                        </div>
                        <span className={`inline-block text-[10px] font-medium px-2 py-0.5 rounded mt-0.5 ${status.className}`}>
                          {status.label}
                        </span>
                      </div>
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {p.locationArea}{p.locationSubArea ? `, ${p.locationSubArea}` : ""} ·{" "}
                      {p.bedrooms ?? "—"} Bed / {p.bathrooms ?? "—"} Bath · Advertised Title:{" "}
                      {p.advertisedTitle ?? "Unknown"}
                    </div>
                    {sl.itemNotes[p.id] && (
                      <div className="text-xs pt-1">
                        <strong>Agent Note:</strong> {sl.itemNotes[p.id]}
                      </div>
                    )}
                    {sl.includeSourceLinks && p.sources[0] && (
                      <a
                        href={p.sources[0].originalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[var(--accent)] hover:underline"
                      >
                        Original Advertisement Link <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="border-t border-[var(--border)] pt-4 text-[11px] text-[var(--text-muted)] leading-relaxed">
              <strong>Disclaimer:</strong> Advertised asking prices and title claims are compiled from public listings and agent disclosures. They do not constitute independent legal title verification or a certified market valuation. Always confirm availability and instruct a qualified solicitor prior to financial commitment.
            </div>
          </div>
        );
      })}
    </div>
  );
}
