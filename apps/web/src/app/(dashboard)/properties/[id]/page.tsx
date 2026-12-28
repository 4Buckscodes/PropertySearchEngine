"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Bookmark, ShieldCheck, Clock, ExternalLink, Copy, TrendingUp } from "lucide-react";
import type { CurrencyCode, DuplicateConfidence, PropertyRecord, VerificationRecord, VerificationStatus } from "@pse/shared-types";
import { formatCurrency, formatDate, formatPropertyType, VERIFICATION_STATUS_META } from "@/lib/format";

const ALL_STATUSES: VerificationStatus[] = [
  "discovered",
  "advertised_online",
  "unconfirmed",
  "contacted",
  "confirmed_available",
  "inspection_pending",
  "inspection_completed",
  "under_negotiation",
  "reserved",
  "sold",
  "unavailable",
  "rejected",
  "archived",
];

interface DuplicateCandidateItem {
  propertyAId: string;
  propertyBId: string;
  confidence: DuplicateConfidence;
  score: number;
  signals: string[];
  otherProperty: {
    id: string;
    title: string;
    locationArea: string;
    askingPrice: number | null;
    currency: CurrencyCode;
    verificationStatus: VerificationStatus;
  };
}

interface PriceComparison {
  count: number;
  min: number;
  max: number;
  average: number;
  currency: CurrencyCode;
  note: string;
}

export default function PropertyDetailPage() {
  const params = useParams<{ id: string }>();
  const [property, setProperty] = useState<PropertyRecord | null>(null);
  const [history, setHistory] = useState<VerificationRecord[]>([]);
  const [duplicates, setDuplicates] = useState<DuplicateCandidateItem[]>([]);
  const [priceComp, setPriceComp] = useState<PriceComparison | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [newStatus, setNewStatus] = useState<VerificationStatus>("contacted");
  const [contactPerson, setContactPerson] = useState("");
  const [notes, setNotes] = useState("");
  const [confirmedPrice, setConfirmedPrice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch(`/api/v1/properties/${params.id}`);
    if (!res.ok) return;
    const json = await res.json();
    setProperty(json.data.property);
    setHistory(json.data.verificationHistory);
    setDuplicates(json.data.duplicateCandidates ?? []);
    setPriceComp(json.data.priceComparison ?? null);
    setIsSaved(json.data.isSaved);
    setNewStatus(json.data.property.verificationStatus);
  };

  useEffect(() => {
    if (params.id) load();
  }, [params.id]);

  const handleToggleSave = async () => {
    if (!property) return;
    const res = await fetch(`/api/v1/properties/${property.id}/save`, { method: "POST" });
    const json = await res.json();
    setIsSaved(Boolean(json.data?.saved));
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!property) return;
    setSubmitting(true);
    setMessage(null);
    const res = await fetch(`/api/v1/properties/${property.id}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        newStatus,
        contactPerson: contactPerson || null,
        contactMethod: "phone",
        confirmedAskingPrice: confirmedPrice ? Number(confirmedPrice) : null,
        availabilityConfirmed: newStatus === "confirmed_available",
        notes,
      }),
    });
    const json = await res.json();
    setSubmitting(false);
    if (res.ok) {
      setMessage("Verification event recorded and added to audit history.");
      setNotes("");
      setContactPerson("");
      setConfirmedPrice("");
      load();
    } else {
      setMessage(json.error || "Failed to record verification.");
    }
  };

  if (!property) {
    return <div className="pse-card rounded-lg p-6 text-sm text-[var(--text-muted)]">Loading property intelligence...</div>;
  }

  const statusMeta = VERIFICATION_STATUS_META[property.verificationStatus];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/properties" className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)]">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Properties
        </Link>
        <button
          onClick={handleToggleSave}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium border transition-colors ${
            isSaved
              ? "bg-[var(--accent)] text-white border-[var(--accent)]"
              : "pse-card hover:bg-[var(--surface-muted)]"
          }`}
        >
          <Bookmark className="w-3.5 h-3.5" />
          {isSaved ? "Saved to Leads" : "Save Property"}
        </button>
      </div>

      <div className="pse-card rounded-lg p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2">
            <span className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded ${statusMeta.className}`}>
              {statusMeta.label}
            </span>
            <h1 className="text-2xl font-serif font-semibold">{property.title}</h1>
            <p className="text-sm text-[var(--text-muted)]">
              {property.address ?? `${property.locationArea}, ${property.city}`}
            </p>
          </div>
          <div className="md:text-right shrink-0">
            <div className="text-xs text-[var(--text-muted)]">Advertised Asking Price</div>
            <div className="text-2xl font-semibold tabular-nums">
              {formatCurrency(property.askingPrice, property.currency)}
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
              Origin: {property.origin.replace(/_/g, " ")}
            </div>
          </div>
        </div>

        <p className="text-sm leading-relaxed border-t border-[var(--border)] pt-4">
          {property.description}
        </p>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs pt-2">
          <div className="pse-muted rounded p-3">
            <div className="text-[var(--text-muted)]">Property Type</div>
            <div className="font-semibold mt-0.5">{formatPropertyType(property.propertyType)}</div>
          </div>
          <div className="pse-muted rounded p-3">
            <div className="text-[var(--text-muted)]">Specs</div>
            <div className="font-semibold mt-0.5">
              {property.bedrooms ?? "—"} Bed · {property.bathrooms ?? "—"} Bath · {property.toilets ?? "—"} Toilet
            </div>
          </div>
          <div className="pse-muted rounded p-3">
            <div className="text-[var(--text-muted)]">Advertised Title</div>
            <div className="font-semibold mt-0.5">
              {property.advertisedTitle ?? "Unknown (not disclosed)"}
            </div>
          </div>
          <div className="pse-muted rounded p-3">
            <div className="text-[var(--text-muted)]">Original Publication</div>
            <div className="font-semibold mt-0.5">
              {formatDate(property.dates.originalPublicationDate)}
            </div>
          </div>
        </div>

        <div className="border-t border-[var(--border)] pt-4 space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Source Provenance
          </div>
          {property.sources.map((src) => (
            <div key={src.id} className="flex flex-wrap items-center justify-between gap-2 text-xs pse-muted rounded px-3 py-2">
              <div>
                <span className="font-semibold">{src.sourceName}</span>
                {src.externalListingId && <span className="text-[var(--text-muted)]"> · ID: {src.externalListingId}</span>}
              </div>
              <a
                href={src.originalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline font-medium"
              >
                Original Link <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          ))}
        </div>
      </div>

      {/* Comparable Price Context & Duplicate Candidates */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="pse-card rounded-lg p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <TrendingUp className="w-4 h-4 text-[var(--accent)]" />
            Comparable Asking-Price Context
          </div>
          {priceComp ? (
            <div className="space-y-2 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div className="pse-muted rounded p-2.5">
                  <div className="text-[var(--text-muted)]">Lowest</div>
                  <div className="font-semibold tabular-nums mt-0.5">
                    {formatCurrency(priceComp.min, priceComp.currency)}
                  </div>
                </div>
                <div className="pse-muted rounded p-2.5">
                  <div className="text-[var(--text-muted)]">Average ({priceComp.count})</div>
                  <div className="font-semibold tabular-nums mt-0.5">
                    {formatCurrency(priceComp.average, priceComp.currency)}
                  </div>
                </div>
                <div className="pse-muted rounded p-2.5">
                  <div className="text-[var(--text-muted)]">Highest</div>
                  <div className="font-semibold tabular-nums mt-0.5">
                    {formatCurrency(priceComp.max, priceComp.currency)}
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">{priceComp.note}</p>
            </div>
          ) : (
            <p className="text-xs text-[var(--text-muted)]">
              Insufficient comparable advertised listings in this workspace to show a price range.
            </p>
          )}
        </div>

        <div className="pse-card rounded-lg p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Copy className="w-4 h-4 text-[var(--accent)]" />
            Duplicate Candidates
          </div>
          {duplicates.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              No duplicate listing candidates detected across the current workspace.
            </p>
          ) : (
            <div className="space-y-2">
              {duplicates.map((dup) => (
                <Link
                  key={dup.otherProperty.id}
                  href={`/properties/${dup.otherProperty.id}`}
                  className="block pse-muted rounded-md p-3 text-xs hover:ring-1 hover:ring-[var(--accent)] transition-all space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold truncate">{dup.otherProperty.title}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase shrink-0 ${
                        dup.confidence === "high"
                          ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200"
                          : dup.confidence === "medium"
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200"
                          : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {dup.confidence} ({dup.score})
                    </span>
                  </div>
                  <div className="text-[var(--text-muted)]">
                    Signals: {dup.signals.join(" · ")}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Verification Workflow & History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleVerify} className="pse-card rounded-lg p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <ShieldCheck className="w-4 h-4 text-[var(--accent)]" />
            Record Verification Update
          </div>
          {message && (
            <div className="text-xs rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 px-3 py-2">
              {message}
            </div>
          )}
          <div className="space-y-3 text-sm">
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">New Status</label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as VerificationStatus)}
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
              >
                {ALL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {VERIFICATION_STATUS_META[s].label}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Contact Person</label>
                <input
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                  placeholder="Listing agent name"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Confirmed Price (₦)</label>
                <input
                  type="number"
                  value={confirmedPrice}
                  onChange={(e) => setConfirmedPrice(e.target.value)}
                  className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                  placeholder="Optional"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Verification Notes</label>
              <textarea
                required
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                placeholder="Record exact agent response, title sighting details, or availability caveats..."
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
          >
            {submitting ? "Recording..." : "Save Verification Record"}
          </button>
        </form>

        <div className="pse-card rounded-lg p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Clock className="w-4 h-4 text-[var(--accent)]" />
            Auditable Verification History
          </div>
          {history.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              No verification updates recorded yet. Treat this advertisement as unconfirmed.
            </p>
          ) : (
            <div className="space-y-3">
              {history.map((rec) => (
                <div key={rec.id} className="pse-muted rounded-md p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between font-semibold">
                    <span>
                      {VERIFICATION_STATUS_META[rec.previousStatus].label} →{" "}
                      {VERIFICATION_STATUS_META[rec.newStatus].label}
                    </span>
                    <span className="text-[var(--text-muted)] font-normal">{formatDate(rec.createdAt)}</span>
                  </div>
                  {rec.contactPerson && <div className="text-[var(--text-muted)]">Contact: {rec.contactPerson}</div>}
                  <p className="leading-relaxed">{rec.notes}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
