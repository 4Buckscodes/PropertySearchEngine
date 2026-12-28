"use client";

import { useEffect, useState } from "react";
import type { SourceHealth } from "@pse/shared-types";

export default function SourcesPage() {
  const [sources, setSources] = useState<SourceHealth[]>([]);

  useEffect(() => {
    fetch("/api/v1/sources")
      .then((r) => r.json())
      .then((json) => setSources(json.data ?? []));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
          Module 4 · Property Discovery Engine
        </p>
        <h1 className="text-2xl font-serif font-semibold tracking-tight mt-1">
          Source Adapters & Health
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Every discovery source explicitly discloses its permitted access method and credential status.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {sources.map((s) => (
          <div key={s.sourceKey} className="pse-card rounded-lg p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold">{s.sourceName}</h2>
                <div className="text-xs text-[var(--text-muted)] capitalize">
                  {s.accessMethod.replace(/_/g, " ")} · {s.rateLimitPerMinute} req/min
                </div>
              </div>
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded capitalize shrink-0 ${
                  s.status === "healthy"
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                    : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                }`}
              >
                {s.status.replace(/_/g, " ")}
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">{s.notes}</p>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {Object.entries(s.capabilities).map(([cap, enabled]) => (
                <span
                  key={cap}
                  className={`px-2 py-0.5 rounded ${
                    enabled
                      ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                      : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                  }`}
                >
                  {cap}: {enabled ? "yes" : "no"}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
