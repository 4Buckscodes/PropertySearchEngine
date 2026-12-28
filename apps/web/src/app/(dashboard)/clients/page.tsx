"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import type { ClientRecord } from "@pse/shared-types";
import { formatCurrency, formatDate } from "@/lib/format";

export default function ClientsPage() {
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [requirementsSummary, setRequirementsSummary] = useState("");
  const [budgetMax, setBudgetMax] = useState("");
  const [locations, setLocations] = useState("");

  const load = async () => {
    const res = await fetch("/api/v1/clients");
    const json = await res.json();
    setClients(json.data ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/clients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName,
        email,
        phone,
        requirementsSummary,
        budgetMax: budgetMax ? Number(budgetMax) : null,
        preferredLocations: locations
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    });
    if (res.ok) {
      setShowForm(false);
      setFullName("");
      setEmail("");
      setPhone("");
      setRequirementsSummary("");
      setBudgetMax("");
      setLocations("");
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            Module 12 · Client CRM
          </p>
          <h1 className="text-2xl font-serif font-semibold tracking-tight mt-1">
            Clients & Enquiries
          </h1>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" /> New Client
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="pse-card rounded-lg p-5 space-y-4">
          <h2 className="text-sm font-semibold">Create Client Record</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Client full name"
              className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email (optional)"
              className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
            />
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone (optional)"
              className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
            />
          </div>
          <textarea
            required
            rows={2}
            value={requirementsSummary}
            onChange={(e) => setRequirementsSummary(e.target.value)}
            placeholder="Client property requirements summary..."
            className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <input
              type="number"
              value={budgetMax}
              onChange={(e) => setBudgetMax(e.target.value)}
              placeholder="Max budget in NGN (optional)"
              className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
            />
            <input
              value={locations}
              onChange={(e) => setLocations(e.target.value)}
              placeholder="Preferred locations (comma-separated)"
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
              Save Client
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {clients.map((client) => (
          <div key={client.id} className="pse-card rounded-lg p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold">{client.fullName}</h3>
                <div className="text-xs text-[var(--text-muted)]">Ref: {client.referenceCode}</div>
              </div>
              {client.budgetMax && (
                <div className="text-xs font-semibold tabular-nums text-[var(--accent)]">
                  Up to {formatCurrency(client.budgetMax, client.currency)}
                </div>
              )}
            </div>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">{client.requirementsSummary}</p>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {client.preferredLocations.map((loc) => (
                <span key={loc} className="pse-muted px-2 py-0.5 rounded font-medium">{loc}</span>
              ))}
            </div>
            <div className="text-[11px] text-[var(--text-muted)] border-t border-[var(--border)] pt-2 flex justify-between">
              <span>{client.phone || client.email || "No contact listed"}</span>
              <span>Follow-up: {formatDate(client.followUpDate)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
