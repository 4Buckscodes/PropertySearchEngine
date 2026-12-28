import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, accessMode, accessToken, sameToken } from "@/lib/listing-check/access";

/** Guards Listing Check, which holds real adverts. The rest of the app only shows demo data. */
export async function middleware(req: NextRequest) {
  const mode = accessMode();
  if (mode === "open") return NextResponse.next();
  const cookie = req.cookies.get(ACCESS_COOKIE)?.value;
  if (mode === "passcode" && cookie && sameToken(cookie, await accessToken(process.env.CHECK_PASSCODE!))) return NextResponse.next();

  if (req.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Enter the passcode to use Listing Check." }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/unlock", req.url));
}

export const config = { matcher: ["/check/:path*", "/api/v1/check/:path*"] };
