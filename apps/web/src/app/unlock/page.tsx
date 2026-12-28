import { MIN_PASSCODE, accessMode } from "@/lib/listing-check/access";
import { UnlockForm } from "./UnlockForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Unlock Listing Check", robots: { index: false } };

export default function UnlockPage() {
  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-sm pse-card rounded-lg p-6 space-y-4">
        <h1 className="text-xl font-semibold">Listing Check</h1>
        {accessMode() === "shut" ? (
          <p className="text-sm text-[var(--text-muted)]">
            Set CHECK_PASSCODE on the server to at least {MIN_PASSCODE} characters, then restart it. Until then Listing Check stays closed, because it holds real adverts.
          </p>
        ) : (
          <UnlockForm />
        )}
      </div>
    </main>
  );
}
