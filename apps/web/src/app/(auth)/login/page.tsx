"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("agent@abundanceaboderealty.com");
  const [password, setPassword] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg)] px-4">
      <div className="w-full max-w-md pse-card rounded-lg p-8 space-y-6">
        <div className="space-y-1">
          <div className="text-[11px] font-semibold tracking-[0.2em] text-[var(--accent)]">
            ABUNDANCE ABODE REALTY
          </div>
          <h1 className="text-2xl font-serif font-semibold">Sign in to PSE</h1>
          <p className="text-xs text-[var(--text-muted)]">
            Development workspace mode — Better Auth & Neon PostgreSQL configuration ready.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
            />
          </div>
          <button
            type="submit"
            className="w-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white py-2.5 rounded-md font-medium transition-colors"
          >
            Enter Workspace
          </button>
        </form>

        <div className="text-center text-xs text-[var(--text-muted)]">
          <Link href="/" className="hover:underline">
            Back to overview
          </Link>
        </div>
      </div>
    </div>
  );
}
