export async function call<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new Error("Couldn't reach the server. Check your connection and try again.");
  }
  if (res.status === 401) {
    window.location.href = "/unlock";
    throw new Error("Enter the passcode again.");
  }
  const body = await res.json().catch(() => null);
  if (!res.ok || !body) throw new Error(body?.error ?? "Something went wrong. Try again.");
  return body.data as T;
}

/** Shrinks a photo in the browser so ten of them upload quickly on mobile data. */
export async function shrink(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.82));
    return blob ? new File([blob], file.name, { type: "image/jpeg" }) : file;
  } catch {
    return file; // The server tries to open it, and says so if it can't.
  }
}

export const shortDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Lagos" }).format(new Date(iso));

export const button = "inline-flex items-center justify-center gap-2 rounded-md px-4 min-h-11 text-sm font-medium transition-colors disabled:opacity-60";
export const primary = `${button} bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white`;
export const secondary = `${button} border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)]`;
export const field = "w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 min-h-11 text-base sm:text-sm";
