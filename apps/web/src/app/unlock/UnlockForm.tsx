"use client";

import { useState } from "react";

export function UnlockForm() {
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/v1/unlock", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ passcode }) });
      if (res.ok) {
        window.location.href = "/check";
        return;
      }
      setError((await res.json()).error);
    } catch {
      setError("Couldn't reach the server. Try again.");
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block text-sm font-medium" htmlFor="passcode">Passcode</label>
      <input id="passcode" type="password" autoComplete="current-password" required value={passcode} onChange={(e) => setPasscode(e.target.value)}
        className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-base" />
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{error}</p>}
      <button disabled={busy} className="w-full rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white py-2.5 text-sm font-medium disabled:opacity-60">
        {busy ? "Checking…" : "Open"}
      </button>
    </form>
  );
}
