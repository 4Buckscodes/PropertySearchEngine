"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Building2, CheckCircle2, Clock, Search, Users, Bookmark } from "lucide-react";
import type { PropertyRecord } from "@pse/shared-types";
import { formatCurrency, formatDate, VERIFICATION_STATUS_META } from "@/lib/format";

interface DashboardData {
  metrics: {
    totalProperties: number;
    savedLeads: number;
    pendingVerification: number;
    confirmedAvailable: number;
    activeClients: number;
    searchesRun: number;
    shortlistsCreated: number;
  };
  upcomingFollowUps: Array<{
    clientId: string;
    clientName: string;
    referenceCode: string;
    followUpDate: string;
  }>;
  recentProperties: PropertyRecord[];
  organisation: { name: string; subscriptionPlan: string };
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/v1/dashboard")
      .then((r) => r.json())
      .then((json) => setData(json.data))
      .catch(() => setError("Unable to load dashboard metrics."));
  }, []);

  if (error) {
    return <div className="pse-card rounded-lg p-6 text-sm text-rose-600">{error}</div>;
  }

  if (!data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-64 pse-muted rounded" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 pse-card rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  const statCards = [
    { label: "Properties Discovered", value: data.metrics.totalProperties, icon: Building2 },
    { label: "Confirmed Available", value: data.metrics.confirmedAvailable, icon: CheckCircle2 },
    { label: "Pending Verification", value: data.metrics.pendingVerification, icon: Clock },
    { label: "Saved Leads", value: data.metrics.savedLeads, icon: Bookmark },
    { label: "Active Clients", value: data.metrics.activeClients, icon: Users },
    { label: "Searches Run", value: data.metrics.searchesRun, icon: Search },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            {data.organisation.name} · {data.organisation.subscriptionPlan} plan
          </p>
          <h1 className="text-2xl font-serif font-semibold tracking-tight mt-1">
            Operational Dashboard
          </h1>
        </div>
        <Link
          href="/search"
          className="inline-flex items-center gap-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white px-4 py-2.5 rounded-md text-sm font-medium transition-colors"
        >
          New AI Search
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="pse-card rounded-lg p-5 flex items-start justify-between">
              <div>
                <div className="text-xs font-medium text-[var(--text-muted)]">{card.label}</div>
                <div className="text-2xl font-semibold mt-1 tabular-nums">{card.value}</div>
              </div>
              <Icon className="w-4 h-4 text-[var(--accent)]" />
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 pse-card rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between">
            <h2 className="text-sm font-semibold">Recent Property Intelligence</h2>
            <Link href="/properties" className="text-xs font-medium text-[var(--accent)] hover:underline">
              View all
            </Link>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {data.recentProperties.map((prop) => {
              const status = VERIFICATION_STATUS_META[prop.verificationStatus];
              return (
                <Link
                  key={prop.id}
                  href={`/properties/${prop.id}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-4 hover:bg-[var(--surface-muted)] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{prop.title}</div>
                    <div className="text-xs text-[var(--text-muted)] mt-0.5">
                      {prop.locationArea}, {prop.city} · Published: {formatDate(prop.dates.originalPublicationDate)}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-semibold tabular-nums">
                      {formatCurrency(prop.askingPrice, prop.currency)}
                    </span>
                    <span className={`text-[11px] font-medium px-2 py-0.5 rounded ${status.className}`}>
                      {status.label}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="pse-card rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between">
            <h2 className="text-sm font-semibold">Client Follow-ups</h2>
            <Link href="/clients" className="text-xs font-medium text-[var(--accent)] hover:underline">
              Open CRM
            </Link>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {data.upcomingFollowUps.map((item) => (
              <div key={item.clientId} className="px-5 py-4 space-y-1">
                <div className="text-sm font-medium">{item.clientName}</div>
                <div className="text-xs text-[var(--text-muted)]">
                  Ref: {item.referenceCode}
                </div>
                <div className="text-xs text-[var(--accent)] font-medium">
                  Follow up: {formatDate(item.followUpDate)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
