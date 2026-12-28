"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, ExternalLink, Plus } from "lucide-react";
import type { PropertyRecord } from "@pse/shared-types";
import { formatCurrency, formatDate, formatPropertyType, VERIFICATION_STATUS_META } from "@/lib/format";

export default function PropertiesPage() {
  const [properties, setProperties] = useState<PropertyRecord[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [areaFilter, setAreaFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [locationArea, setLocationArea] = useState("");
  const [askingPrice, setAskingPrice] = useState("");
  const [bedrooms, setBedrooms] = useState("");
  const [advertisedTitle, setAdvertisedTitle] = useState("");

  const load = async () => {
    setLoading(true);
    const res = await fetch("/api/v1/properties");
    const json = await res.json();
    setProperties(json.data ?? []);
    setSavedIds(json.savedPropertyIds ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const toggleSave = async (id: string) => {
    const res = await fetch(`/api/v1/properties/${id}/save`, { method: "POST" });
    const json = await res.json();
    if (json.data?.saved) {
      setSavedIds((prev) => Array.from(new Set([...prev, id])));
    } else {
      setSavedIds((prev) => prev.filter((x) => x !== id));
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/properties", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        description,
        locationArea,
        askingPrice: askingPrice ? Number(askingPrice) : null,
        bedrooms: bedrooms ? Number(bedrooms) : null,
        advertisedTitle: advertisedTitle || null,
      }),
    });
    if (res.ok) {
      setShowForm(false);
      setTitle("");
      setDescription("");
      setLocationArea("");
      setAskingPrice("");
      setBedrooms("");
      setAdvertisedTitle("");
      load();
    }
  };

  const filtered = properties.filter((p) =>
    areaFilter.trim() === ""
      ? true
      : p.locationArea.toLowerCase().includes(areaFilter.toLowerCase()) ||
        p.title.toLowerCase().includes(areaFilter.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            Module 10 · Property Intelligence
          </p>
          <h1 className="text-2xl font-serif font-semibold tracking-tight mt-1">
            Property Database
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
            placeholder="Filter by area or title..."
            className="w-full sm:w-56 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          />
          <button
            onClick={() => setShowForm(!showForm)}
            className="inline-flex items-center gap-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" /> Log Property
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="pse-card rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Log Agent-Supplied Property Lead</h2>
            <span className="text-xs text-[var(--text-muted)]">Origin: agent_supplied · Status: unconfirmed</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Listing title (e.g. 4-Bed Detached House in Gbagada)"
              className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
            />
            <input
              required
              value={locationArea}
              onChange={(e) => setLocationArea(e.target.value)}
              placeholder="Location area (e.g. Gbagada, Magodo)"
              className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
            />
          </div>
          <textarea
            required
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Property details, condition, and notes..."
            className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            <input
              type="number"
              value={askingPrice}
              onChange={(e) => setAskingPrice(e.target.value)}
              placeholder="Asking price in NGN (optional)"
              className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
            />
            <input
              type="number"
              value={bedrooms}
              onChange={(e) => setBedrooms(e.target.value)}
              placeholder="Bedrooms (optional)"
              className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
            />
            <input
              value={advertisedTitle}
              onChange={(e) => setAdvertisedTitle(e.target.value)}
              placeholder="Advertised title (leave blank if unknown)"
              className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
            />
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
              className="bg-[var(--accent)] text-white px-4 py-2 rounded-md text-sm font-medium"
            >
              Save Property
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="pse-card rounded-lg p-6 text-sm text-[var(--text-muted)]">Loading properties...</div>
      ) : (
        <div className="pse-card rounded-lg overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                <th className="px-4 py-3">Property</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Advertised Price</th>
                <th className="px-4 py-3">Published</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filtered.map((prop) => {
                const status = VERIFICATION_STATUS_META[prop.verificationStatus];
                const isSaved = savedIds.includes(prop.id);
                return (
                  <tr key={prop.id} className="hover:bg-[var(--surface-muted)] transition-colors">
                    <td className="px-4 py-3.5">
                      <Link href={`/properties/${prop.id}`} className="font-medium hover:text-[var(--accent)]">
                        {prop.title}
                      </Link>
                      <div className="text-xs text-[var(--text-muted)]">
                        {prop.bedrooms ?? "—"} bed · {prop.advertisedTitle ?? "Title status unknown"}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs">{prop.locationArea}, {prop.city}</td>
                    <td className="px-4 py-3.5 text-xs">{formatPropertyType(prop.propertyType)}</td>
                    <td className="px-4 py-3.5 font-semibold tabular-nums whitespace-nowrap">
                      {formatCurrency(prop.askingPrice, prop.currency)}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[var(--text-muted)] whitespace-nowrap">
                      {formatDate(prop.dates.originalPublicationDate)}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`text-[11px] font-medium px-2 py-0.5 rounded whitespace-nowrap ${status.className}`}>
                        {status.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => toggleSave(prop.id)}
                          className={`p-1.5 rounded border border-[var(--border)] transition-colors ${
                            isSaved
                              ? "bg-[var(--accent)] text-white border-[var(--accent)]"
                              : "text-[var(--text-muted)] hover:text-[var(--text)]"
                          }`}
                          title={isSaved ? "Saved" : "Save property"}
                        >
                          <Bookmark className="w-3.5 h-3.5" />
                        </button>
                        <Link
                          href={`/properties/${prop.id}`}
                          className="p-1.5 rounded border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]"
                          title="Open intelligence detail"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
