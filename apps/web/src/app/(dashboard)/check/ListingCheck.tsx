"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Download, ImagePlus, Trash2, X } from "lucide-react";
import type { AdvertView, HomeSummary } from "@/lib/listing-check/store";
import { button, call, field, primary, secondary, shortDate, shrink } from "./client";
import { Result } from "./Result";

interface Listed {
  homes: HomeSummary[];
  totals: { adverts: number; homes: number; repeats: number; priceConflicts: number };
}

export function ListingCheck() {
  const [text, setText] = useState("");
  const [sender, setSender] = useState("");
  const [photos, setPhotos] = useState<Array<{ file: File; url: string }>>([]);
  const [view, setView] = useState<AdvertView | null>(null);
  const [listed, setListed] = useState<Listed | null>(null);
  const [filter, setFilter] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const resultRef = useRef<HTMLDivElement>(null);

  const refresh = useCallback(() => call<Listed>("/api/v1/check").then(setListed).catch((e: Error) => setError(e.message)), []);
  useEffect(() => { refresh(); }, [refresh]);

  const show = (next: AdvertView | null) => {
    setView(next);
    setNotice("");
    refresh();
  };
  const scrollToResult = () => requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));

  const addPhotos = async (files: FileList | null) => {
    if (!files) return;
    const room = 10 - photos.length;
    if (files.length > room) setError("Up to 10 photos. The extra ones were left out.");
    const small = await Promise.all([...files].slice(0, room).map(shrink));
    setPhotos((now) => [...now, ...small.map((file) => ({ file, url: URL.createObjectURL(file) }))]);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData();
    form.set("text", text);
    form.set("sender", sender);
    photos.forEach((p) => form.append("photos", p.file));
    try {
      show(await call<AdvertView>("/api/v1/check", { method: "POST", body: form }));
      photos.forEach((p) => URL.revokeObjectURL(p.url));
      setText("");
      setPhotos([]);
      scrollToResult();
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  };

  const open = async (id: number) => {
    setError("");
    try {
      setView(await call<AdvertView>(`/api/v1/check/${id}`));
      scrollToResult();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const deleteSender = async () => {
    const who = window.prompt("Delete everything sent by which agent? Type their ID exactly as you entered it.")?.trim();
    if (!who) return;
    if (!window.confirm(`Delete every listing and photo sent by ${who}? You can't undo this.`)) return;
    try {
      const { deleted } = await call<{ deleted: number }>(`/api/v1/check/senders?sender=${encodeURIComponent(who)}`, { method: "DELETE" });
      show(null);
      setNotice(deleted ? `Deleted ${deleted} ${deleted === 1 ? "listing" : "listings"} from ${who}.` : `Nothing found from ${who}.`);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const shown = listed?.homes.filter((h) => `${h.code} ${h.label} ${h.prices.join(" ")}`.toLowerCase().includes(filter.toLowerCase().trim())) ?? [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Listing Check</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">Paste a forwarded listing to see if you&apos;ve had it before, then copy the reply.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 items-start">
        <form onSubmit={submit} className="pse-card rounded-lg p-4 sm:p-5 space-y-4">
          <div>
            <label htmlFor="text" className="block text-sm font-medium mb-1.5">Listing text</label>
            <textarea id="text" required rows={8} value={text} onChange={(e) => setText(e.target.value)} className={`${field} py-2.5`}
              placeholder={"For sale: 4 bedroom terrace with BQ\nIkate, Lekki\n₦180m\nC of O"} />
          </div>

          <div>
            <span className="block text-sm font-medium mb-1.5">Photos</span>
            <div className="flex flex-wrap gap-2">
              {photos.map((p, i) => (
                <div key={p.url} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt={`Photo ${i + 1} to upload`} className="h-20 w-20 rounded-md object-cover" />
                  <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => setPhotos(photos.filter((x) => x !== p))}
                    className="absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full bg-black/80 text-white"><X className="h-4 w-4" /></button>
                </div>
              ))}
              <label className="grid h-20 w-20 cursor-pointer place-items-center rounded-md border border-dashed border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-muted)] focus-within:ring-2 focus-within:ring-[var(--accent)]">
                <ImagePlus className="h-6 w-6" aria-hidden />
                <input type="file" accept="image/*" multiple className="sr-only" aria-label="Add photos" onChange={(e) => { addPhotos(e.target.files); e.target.value = ""; }} />
              </label>
            </div>
            <p className="mt-1.5 text-xs text-[var(--text-muted)]">Photos are the best way to spot the same house. Add them whenever you have them.</p>
          </div>

          <div>
            <label htmlFor="sender" className="block text-sm font-medium mb-1.5">Sent by</label>
            <input id="sender" required maxLength={40} value={sender} onChange={(e) => setSender(e.target.value)} placeholder="A01" className={field} />
            <p className="mt-1.5 text-xs text-[var(--text-muted)]">Use the agent&apos;s ID from your tracker. It never appears in a reply.</p>
          </div>

          {error && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{error}</p>}
          <button disabled={busy} className={`${primary} w-full`}>{busy ? "Checking…" : "Check listing"}</button>
        </form>

        <div ref={resultRef} className="scroll-mt-4" aria-live="polite">
          {view ? (
            <Result key={view.id} view={view} onChange={show} />
          ) : (
            <p className="rounded-lg border border-dashed border-[var(--border)] p-8 text-center text-sm text-[var(--text-muted)]">{notice || "The reply will show here."}</p>
          )}
        </div>
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Homes on record</h2>
            {listed && (
              <p className="text-sm text-[var(--text-muted)]">
                {listed.totals.adverts} listings, {listed.totals.homes} homes, {listed.totals.repeats} repeats, {listed.totals.priceConflicts} with more than one price
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <a href="/api/v1/check/export" className={secondary}><Download className="h-4 w-4" aria-hidden />Download for tracker</a>
            <button onClick={deleteSender} className={`${button} text-red-700 dark:text-red-400 hover:bg-[var(--surface-muted)]`}><Trash2 className="h-4 w-4" aria-hidden />Delete an agent&apos;s listings</button>
          </div>
        </div>
        <input type="search" aria-label="Search homes" placeholder="Search by area, type or price" value={filter} onChange={(e) => setFilter(e.target.value)} className={field} />

        <ul className="pse-card divide-y divide-[var(--border)] rounded-lg">
          {shown.map((h) => (
            <li key={h.id}>
              <button onClick={() => open(h.latestAdvertId)} className="flex w-full items-center gap-3 p-3 text-left hover:bg-[var(--surface-muted)]">
                {h.photoId ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/v1/check/photos/${h.photoId}`} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-md object-cover" />
                ) : (
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-md bg-[var(--surface-muted)] text-[11px] text-[var(--text-muted)]">No photo</span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{h.label}</span>
                  <span className="block text-sm text-[var(--text-muted)]">{h.prices.join(", ") || "No price given"}</span>
                  <span className="block text-xs text-[var(--text-muted)]">
                    {h.code}, seen {h.timesSeen === 1 ? "once" : `${h.timesSeen} times`}, last on {shortDate(h.lastSeen)}
                    {h.status === "available" && h.checkedAt && `, available on ${shortDate(h.checkedAt)}`}
                  </span>
                </span>
                {h.status === "gone" && <span className="shrink-0 text-xs font-medium text-red-700 dark:text-red-400">Gone</span>}
                {h.needsAnswer && <span className="shrink-0 rounded bg-amber-100 px-2 py-1 text-xs font-medium text-amber-900">Same house?</span>}
              </button>
            </li>
          ))}
          {listed && shown.length === 0 && (
            <li className="p-6 text-center text-sm text-[var(--text-muted)]">{listed.homes.length ? "No homes match that search." : "Nothing yet. Check your first listing above."}</li>
          )}
        </ul>
      </section>
    </div>
  );
}
