import { NextResponse, type NextRequest } from "next/server";

const COOKIE = "gs_sid";

// Gives every visitor a guest session without registration.
export function middleware(req: NextRequest) {
  // The owner-claim route sets the cookie itself.
  if (req.cookies.get(COOKIE) || req.nextUrl.pathname.endsWith("/claim")) return NextResponse.next();

  const sid = crypto.randomUUID();
  // Make the new cookie visible to this same request's route handler / server component.
  const headers = new Headers(req.headers);
  const existing = req.headers.get("cookie");
  headers.set("cookie", `${existing ? existing + "; " : ""}${COOKIE}=${sid}`);

  const res = NextResponse.next({ request: { headers } });
  res.cookies.set(COOKIE, sid, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
  });
  return res;
}

export const config = {
  // Payment webhooks are server-to-server, it needs no session.
  matcher: ["/((?!_next/|favicon.ico|og/|music/|api/qpay/webhook|api/byl/webhook|.*opengraph-image).*)"],
};
