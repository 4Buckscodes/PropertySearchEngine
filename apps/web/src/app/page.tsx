import Link from "next/link";
import { ArrowRight, ShieldCheck, Search, FileText, GitCompare } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex flex-col leading-tight">
            <span className="text-[11px] font-semibold tracking-[0.2em] text-[var(--accent)]">
              ABUNDANCE ABODE REALTY
            </span>
            <span className="text-base font-semibold tracking-tight">
              Property Search Engine
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text)] px-3 py-2"
            >
              Sign in
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 text-sm font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white px-4 py-2 rounded-md transition-colors"
            >
              Open Workspace
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto px-6 py-16 lg:py-24">
        <div className="max-w-3xl space-y-6">
          <div className="inline-block text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)] border border-[var(--border)] bg-[var(--surface)] px-3 py-1 rounded">
            AI-Powered Property Intelligence · Lagos, Nigeria
          </div>
          <h1 className="text-4xl lg:text-5xl font-serif font-semibold tracking-tight leading-tight">
            Find better properties. Verify before you advise. Present with authority.
          </h1>
          <p className="text-lg text-[var(--text-muted)] leading-relaxed">
            Property Search Engine (PSE) transforms scattered property advertisements into
            structured, auditable property intelligence for independent agents and real estate
            agencies across Nigeria.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/search"
              className="inline-flex items-center gap-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white px-5 py-3 rounded-md text-sm font-medium transition-colors"
            >
              Start AI Property Search
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 pse-card px-5 py-3 rounded-md text-sm font-medium hover:bg-[var(--surface-muted)] transition-colors"
            >
              View Agent Dashboard
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mt-16">
          {[
            {
              icon: Search,
              title: "Structured Brief Parsing",
              desc: "Convert natural-language client briefs into editable budget, location, exclusion and title criteria without hallucinated constraints.",
            },
            {
              icon: ShieldCheck,
              title: "Trust & Verification",
              desc: "Separate advertised claims from independently verified facts. Track publication dates, source provenance and audit logs.",
            },
            {
              icon: GitCompare,
              title: "Hybrid Match Scoring",
              desc: "Deterministic hard filters for exclusions and budgets paired with weighted scoring across location, specs, features, title and freshness.",
            },
            {
              icon: FileText,
              title: "Branded Client Shortlists",
              desc: "Generate print-ready Abundance Abode Realty property shortlists with original source links and verification statuses.",
            },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="pse-card rounded-lg p-5 space-y-3">
                <Icon className="w-5 h-5 text-[var(--accent)]" />
                <h2 className="text-sm font-semibold">{f.title}</h2>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--surface)] py-6 px-6 text-center text-xs text-[var(--text-muted)]">
        Property Search Engine by Abundance Abode Realty · Initial Market: Lagos, Nigeria
      </footer>
    </div>
  );
}
