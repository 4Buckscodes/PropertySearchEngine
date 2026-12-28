"use client";

import { useEffect, useState } from "react";
import { Printer, ExternalLink, Plus, Download } from "lucide-react";
import type { ClientRecord, PropertyRecord, ShortlistRecord } from "@pse/shared-types";
import { formatCurrency, formatDate, VERIFICATION_STATUS_META } from "@/lib/format";

export default function ShortlistsPage() {
  const [shortlists, setShortlists] = useState<ShortlistRecord[]>([]);
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [properties, setProperties] = useState<PropertyRecord[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [clientId, setClientId] = useState("");
  const [searchRequirements, setSearchRequirements] = useState("");
  const [selectedPropertyIds, setSelectedPropertyIds] = useState<string[]>([]);

  const load = async () => {
    const res = await fetch("/api/v1/shortlists");
    const json = await res.json();
    setShortlists(json.data ?? []);
    const cList: ClientRecord[] = json.clients ?? [];
    setClients(cList);
    setProperties(json.properties ?? []);
    if (!clientId && cList.length > 0) setClientId(cList[0].id);
  };

  useEffect(() => {
    load();
  }, []);

  const toggleProp = (id: string) => {
    setSelectedPropertyIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedPropertyIds.length === 0) return;
    const res = await fetch("/api/v1/shortlists", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clientId,
        title,
        searchRequirements,
        propertyIds: selectedPropertyIds,
        includeContacts: true,
        includeSourceLinks: true,
      }),
    });
    if (res.ok) {
      setShowForm(false);
      setTitle("");
      setSearchRequirements("");
      setSelectedPropertyIds([]);
      load();
    }
  };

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
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowForm(!showForm)}
            className="inline-flex items-center gap-2 pse-card hover:bg-[var(--surface-muted)] px-4 py-2 rounded-md text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" /> New Shortlist
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
          >
            <Printer className="w-4 h-4" /> Print / Save PDF
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="pse-card rounded-lg p-5 space-y-4 print:hidden">
          <h2 className="text-sm font-semibold">Create Branded Shortlist</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Shortlist title"
              className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
            />
            <select
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName} ({c.referenceCode})
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={2}
            value={searchRequirements}
            onChange={(e) => setSearchRequirements(e.target.value)}
            placeholder="Client search requirements summary..."
            className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
          />
          <div className="space-y-2">
            <div className="text-xs font-medium text-[var(--text-muted)]">Select Properties</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {properties.map((p) => (
                <label
                  key={p.id}
                  className="flex items-center gap-2 pse-muted rounded px-3 py-2 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selectedPropertyIds.includes(p.id)}
                    onChange={() => toggleProp(p.id)}
                  />
                  <span className="truncate font-medium">{p.title}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-sm border border-[var(--border)] rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={selectedPropertyIds.length === 0}
              className="bg-[var(--accent)] disabled:opacity-50 text-white px-4 py-2 rounded-md text-sm font-medium"
            >
              Create Shortlist
            </button>
          </div>
        </form>
      )}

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
              <div className="text-xs text-[var(--text-muted)] sm:text-right space-y-2">
                <div>
                  <div>Report Ref: {sl.referenceCode}</div>
                  <div>Generated: {formatDate(sl.createdAt)}</div>
                </div>
                <a
                  href={`/api/v1/shortlists/${sl.id}/export`}
                  className="inline-flex items-center gap-1.5 text-[var(--accent)] font-medium hover:underline print:hidden"
                >
                  <Download className="w-3.5 h-3.5" /> Download Report
                </a>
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
