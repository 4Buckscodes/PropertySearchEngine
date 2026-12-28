import { NextResponse } from "next/server";
import { ACCESS_COOKIE, accessMode, accessToken, sameToken } from "@/lib/listing-check/access";
import { bad } from "@/lib/listing-check/http";

export async function POST(req: Request) {
  if (accessMode() !== "passcode") return bad("No passcode has been set up on the server.", 503);
  const body = await req.json().catch(() => null);
  const [given, wanted] = await Promise.all([accessToken(String(body?.passcode || " ")), accessToken(process.env.CHECK_PASSCODE!)]);
  if (!sameToken(given, wanted)) {
    await new Promise((r) => setTimeout(r, 800)); // slows down guessing
    return bad("That passcode isn't right.", 401);
  }
  const res = NextResponse.json({ data: true });
  res.cookies.set(ACCESS_COOKIE, wanted, { httpOnly: true, sameSite: "lax", secure: new URL(req.url).protocol === "https:", path: "/", maxAge: 60 * 60 * 24 * 14 });
  return res;
}
