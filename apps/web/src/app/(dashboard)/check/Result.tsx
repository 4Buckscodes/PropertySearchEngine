"use client";

import { useState } from "react";
import { AlertTriangle, Check, Copy } from "lucide-react";
import { CURRENCIES, DEALS, HOME_TYPES, PRICE_PERIODS, formatPrice, type ListingFacts } from "@pse/listing-check";
import type { AdvertView } from "@/lib/listing-check/store";
import { button, call, field, primary, secondary, shortDate } from "./client";

const STATUS = { available: "Available", gone: "Gone", no_answer: "No answer" } as const;

export function Result({ view, onChange }: { view: AdvertView; onChange: (next: AdvertView | null) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [source, setSource] = useState("the advertising agent");

  const run = async (work: () => Promise<AdvertView | null>) => {
    setBusy(true);
    setError("");
    try {
      onChange(await work());
      setCopied(false);
      setEditing(false);
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  };
  const act = (body: object) =>
    run(() => call<AdvertView>(`/api/v1/check/${view.id}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }));
  const remove = () => {
    if (!window.confirm("Delete this listing and its photos? You can't undo this.")) return;
    run(async () => {
      await call(`/api/v1/check/${view.id}`, { method: "DELETE" });
      return null;
    });
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(view.reply);
      setCopied(true);
    } catch {
      setError("Your browser blocked copying. Press and hold the reply to copy it.");
    }
  };

  const seenBefore = view.home.adverts.length > 1;
  const heading = seenBefore ? `Seen ${view.home.adverts.length} times` : view.maybe.length ? "Possibly seen before" : "First time seen";

  return (
    <div className="pse-card rounded-lg divide-y divide-[var(--border)]">
      <section className="p-4 sm:p-5 space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-semibold">{heading}</h2>
          <span className="text-sm text-[var(--text-muted)]">{view.home.code}</span>
        </div>
        {view.warnings.map((w) => (
          <p key={w} className="flex gap-2 text-sm text-amber-800 dark:text-amber-300"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{w}</p>
        ))}
        <p className="whitespace-pre-wrap rounded-md bg-[var(--surface-muted)] p-3 text-sm leading-relaxed" data-testid="reply">{view.reply}</p>
        <button onClick={copy} className={`${primary} w-full`}>{copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}{copied ? "Copied" : "Copy reply"}</button>
        {error && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{error}</p>}
      </section>

      {view.maybe.map((m) => (
        <section key={m.homeId} className="p-4 sm:p-5 space-y-3">
          <h3 className="text-sm font-semibold">Is this the same house?</h3>
          <p className="text-sm">{m.label}, {m.price}. Last seen {shortDate(m.lastSeen)} ({m.code}).</p>
          <Photos here={view.photoIds.slice(0, 3)} before={m.photoIds} />
          <ul className="text-sm text-[var(--text-muted)] space-y-0.5">
            {m.reasons.map((r) => <li key={r}>Matches: {r}</li>)}
            {m.differences.map((d) => <li key={d}>Differs: {d}</li>)}
          </ul>
          <div className="grid grid-cols-2 gap-2">
            <button disabled={busy} onClick={() => act({ action: "same", homeId: m.homeId })} className={primary}>Same house</button>
            <button disabled={busy} onClick={() => act({ action: "different", homeId: m.homeId })} className={secondary}>Different house</button>
          </div>
        </section>
      ))}

      {seenBefore && (
        <section className="p-4 sm:p-5 space-y-3">
          <h3 className="text-sm font-semibold">Every time it was sent</h3>
          <ul className="text-sm space-y-1.5">
            {view.home.adverts.map((a) => (
              <li key={a.id} className="flex items-center gap-3">
                {a.photoId && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/v1/check/photos/${a.photoId}`} alt="" className="h-9 w-9 rounded object-cover" />
                )}
                <span className="font-medium">{a.price}</span>
                <span className="text-[var(--text-muted)]">{shortDate(a.receivedAt)}, from {a.sender}{a.id === view.id ? " (this one)" : ""}</span>
              </li>
            ))}
          </ul>
          {view.link !== "new" && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-[var(--text-muted)]">
                {view.link === "auto" ? "Matched automatically" : "You confirmed this match"}{view.linkReasons.length ? `: ${view.linkReasons.join(", ").toLowerCase()}` : ""}
              </p>
              <button disabled={busy} onClick={() => act({ action: "different", homeId: view.home.id })} className={secondary}>Not the same house</button>
            </div>
          )}
        </section>
      )}

      <section className="p-4 sm:p-5 space-y-3">
        <h3 className="text-sm font-semibold">Is it still available?</h3>
        <label className="block text-sm" htmlFor="source">Who told you?</label>
        <input id="source" value={source} maxLength={60} onChange={(e) => setSource(e.target.value)} className={field} />
        <p className="text-xs text-[var(--text-muted)]">This goes in the reply, so don&apos;t type a name or number.</p>
        <div className="grid grid-cols-3 gap-2">
          {(["available", "gone", "no_answer"] as const).map((status) => (
            <button key={status} disabled={busy || source.trim().length < 2} onClick={() => act({ action: "availability", status, source })} className={`${secondary} px-2`}>{STATUS[status]}</button>
          ))}
        </div>
        {view.home.checks.length > 0 && (
          <ul className="text-sm text-[var(--text-muted)]">
            {view.home.checks.slice(0, 5).map((c) => <li key={c.at}>{shortDate(c.at)}: {STATUS[c.status].toLowerCase()} ({c.source})</li>)}
          </ul>
        )}
      </section>

      <section className="p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold">What the advert says</h3>
          {!editing && <button onClick={() => setEditing(true)} className={secondary}>Fix details</button>}
        </div>
        {editing ? (
          <EditFacts facts={view.facts} busy={busy} onCancel={() => setEditing(false)} onSave={(facts) => act({ action: "correct", facts })} />
        ) : (
          <Facts facts={view.facts} />
        )}
        <details className="text-sm">
          <summary className="cursor-pointer py-1 text-[var(--text-muted)]">Original message</summary>
          <p className="mt-2 whitespace-pre-wrap break-words rounded-md bg-[var(--surface-muted)] p-3">{view.text}</p>
          <p className="mt-2 text-xs text-[var(--text-muted)]">Details read by {view.readBy === "claude" ? "Claude" : "built-in rules"}.</p>
        </details>
        <button disabled={busy} onClick={remove} className={`${button} -ml-4 text-red-700 dark:text-red-400`}>Delete this listing</button>
      </section>
    </div>
  );
}

function Photos({ here, before }: { here: number[]; before: number[] }) {
  if (!here.length && !before.length) return null;
  return (
    <div className="grid grid-cols-2 gap-3">
      {([["This one", here], ["Before", before]] as const).map(([label, ids]) => (
        <div key={label}>
          <p className="mb-1 text-xs text-[var(--text-muted)]">{label}</p>
          <div className="flex flex-wrap gap-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {ids.map((id) => <img key={id} src={`/api/v1/check/photos/${id}`} alt={`${label}, photo`} className="h-16 w-16 rounded object-cover" />)}
            {!ids.length && <p className="text-sm text-[var(--text-muted)]">No photos</p>}
          </div>
        </div>
      ))}
    </div>
  );
}

const capital = (s: string) => s[0].toUpperCase() + s.slice(1);

function Facts({ facts: f }: { facts: ListingFacts }) {
  const rows: Array<[string, string | null]> = [
    ["For", f.deal && capital(f.deal)],
    ["Price", f.price === null ? null : formatPrice(f.price, f.currency, f.per)],
    ["Bedrooms", f.beds === null ? null : f.beds === 0 ? "Studio" : String(f.beds)],
    ["Type", f.type && capital(f.type)],
    ["Area", f.area],
    ["Estate or street", f.estate],
    ["Title claimed", f.title],
  ];
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-[var(--text-muted)]">{label}</dt>
          <dd className={value ? "" : "text-[var(--text-muted)]"}>{value ?? "Not stated"}</dd>
        </div>
      ))}
    </dl>
  );
}

function EditFacts({ facts, busy, onSave, onCancel }: { facts: ListingFacts; busy: boolean; onSave: (f: ListingFacts) => void; onCancel: () => void }) {
  const [f, setF] = useState(facts);
  const [price, setPrice] = useState(facts.price?.toLocaleString("en-NG") ?? "");
  const set = (change: Partial<ListingFacts>) => setF({ ...f, ...change });
  const amount = price.trim() === "" ? null : Number(price.replace(/[,\s]/g, ""));
  const priceOk = amount === null || (Number.isFinite(amount) && amount > 0);

  const choice = <K extends "deal" | "per" | "type">(key: K, label: string, options: readonly string[]) => (
    <label className="block text-sm">{label}
      <select value={f[key] ?? ""} onChange={(e) => set({ [key]: e.target.value || null })} className={`${field} mt-1`}>
        <option value="">Not stated</option>
        {options.map((o) => <option key={o} value={o}>{capital(o)}</option>)}
      </select>
    </label>
  );
  const words = (key: "area" | "estate" | "title", label: string) => (
    <label className="block text-sm">{label}
      <input value={f[key] ?? ""} maxLength={80} onChange={(e) => set({ [key]: e.target.value || null })} className={`${field} mt-1`} />
    </label>
  );

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (priceOk) onSave({ ...f, price: amount }); }} className="grid gap-3 sm:grid-cols-2">
      {choice("deal", "For", DEALS)}
      {choice("type", "Type", HOME_TYPES)}
      <label className="block text-sm">Price in full
        <input inputMode="numeric" value={price} placeholder="180,000,000" onChange={(e) => setPrice(e.target.value)} className={`${field} mt-1`} aria-invalid={!priceOk} />
        {!priceOk && <span className="text-red-700 dark:text-red-400">Type numbers only, like 180,000,000.</span>}
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block text-sm">Currency
          <select value={f.currency} onChange={(e) => set({ currency: e.target.value as ListingFacts["currency"] })} className={`${field} mt-1`}>
            {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        {choice("per", "Per", PRICE_PERIODS)}
      </div>
      <label className="block text-sm">Bedrooms
        <input type="number" min={0} max={30} value={f.beds ?? ""} onChange={(e) => set({ beds: e.target.value === "" ? null : Number(e.target.value) })} className={`${field} mt-1`} />
      </label>
      {words("area", "Area")}
      {words("estate", "Estate or street")}
      {words("title", "Title claimed")}
      <div className="flex gap-2 sm:col-span-2">
        <button disabled={busy} className={primary}>Save and recheck</button>
        <button type="button" onClick={onCancel} className={secondary}>Cancel</button>
      </div>
    </form>
  );
}
