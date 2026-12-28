import { NextResponse } from "next/server";
import { NotFound } from "./store";

export const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function respond(work: () => Promise<unknown>): Promise<NextResponse> {
  try {
    return NextResponse.json({ data: await work() });
  } catch (err) {
    if (err instanceof NotFound) return bad(err.message, 404);
    console.error("Listing Check:", err);
    const setup = err instanceof Error && err.message.startsWith("Set DATABASE_URL");
    return bad(setup ? (err as Error).message : "Something went wrong and nothing was changed. Try again.", 500);
  }
}

export function toId(raw: string): number | null {
  return /^[1-9]\d{0,8}$/.test(raw) ? Number(raw) : null;
}
