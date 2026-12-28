"use client";

import { useEffect, useState } from "react";
import type { PlanEntitlements } from "@pse/shared-types";
import { formatCurrency } from "@/lib/format";

interface UsagePayload {
  organisation: { name: string; subscriptionPlan: string };
  entitlements: PlanEntitlements;
  quotas: Record<string, { used: number; limit: number; remaining: number }>;
  allPlans: PlanEntitlements[];
}

export default function SettingsPage() {
  const [data, setData] = useState<UsagePayload | null>(null);

  useEffect(() => {
    fetch("/api/v1/usage")
      .then((r) => r.json())
      .then((json) => setData(json.data));
  }, []);

  if (!data) {
    return <div className="pse-card rounded-lg p-6 text-sm text-[var(--text-muted)]">Loading workspace settings...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
          Module 16 · Commercial Readiness
        </p>
        <h1 className="text-2xl font-serif font-semibold tracking-tight mt-1">
          Subscription & Usage
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Centralised entitlement tracking. Live Paystack billing is disabled until credentials are configured.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {Object.entries(data.quotas).map(([key, q]) => {
          const pct = Math.min(100, Math.round((q.used / q.limit) * 100));
          return (
            <div key={key} className="pse-card rounded-lg p-5 space-y-2">
              <div className="text-xs font-medium text-[var(--text-muted)] capitalize">{key}</div>
              <div className="text-xl font-semibold tabular-nums">
                {q.used} <span className="text-sm font-normal text-[var(--text-muted)]">/ {q.limit}</span>
              </div>
              <div className="w-full h-1.5 rounded-full pse-muted overflow-hidden">
                <div className="h-full bg-[var(--accent)]" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {data.allPlans.map((plan) => {
          const isCurrent = plan.plan === data.entitlements.plan;
          return (
            <div
              key={plan.plan}
              className={`pse-card rounded-lg p-5 space-y-3 ${
                isCurrent ? "ring-2 ring-[var(--accent)]" : ""
              }`}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">{plan.label}</h2>
                {isCurrent && (
                  <span className="text-[10px] font-semibold bg-[var(--accent)] text-white px-2 py-0.5 rounded">
                    Current
                  </span>
                )}
              </div>
              <div className="text-lg font-semibold tabular-nums">
                {plan.monthlyPriceNgn === 0 ? "Free" : `${formatCurrency(plan.monthlyPriceNgn)}/mo`}
              </div>
              <ul className="text-xs text-[var(--text-muted)] space-y-1">
                <li>{plan.maxSeats} team seat(s)</li>
                <li>{plan.monthlySearches} searches / month</li>
                <li>{plan.monthlyAiParses} AI brief parses / month</li>
                <li>{plan.monthlyPdfExports} PDF exports / month</li>
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
