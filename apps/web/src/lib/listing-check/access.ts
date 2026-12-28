export const ACCESS_COOKIE = "listing_check_access";
export const MIN_PASSCODE = 12;

/** "open" only happens on a developer's machine. A live site without a passcode stays shut. */
export function accessMode(): "open" | "passcode" | "shut" {
  const code = process.env.CHECK_PASSCODE ?? "";
  if (code.length >= MIN_PASSCODE) return "passcode";
  return process.env.NODE_ENV === "development" && !code ? "open" : "shut";
}

export async function accessToken(passcode: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(passcode), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, enc.encode("listing-check-access-v1"));
  return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function sameToken(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
