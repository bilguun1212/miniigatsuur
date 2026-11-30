import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { Tree } from "@/models/Tree";
import { SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/session";
import { appUrl } from "@/lib/sign";

// GET /api/trees/:slug/claim?k=OWNER_KEY — link from the owner email; restores the owner
// session (and its pass/entitlements) on a new device without passwords.
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  await dbConnect();
  const { slug } = await params;
  const k = new URL(req.url).searchParams.get("k");
  const tree = await Tree.findOne({ slug }).lean();
  const res = NextResponse.redirect(`${appUrl()}/t/${slug}`);
  if (tree && k && k === tree.ownerKey) {
    res.cookies.set(SESSION_COOKIE, tree.ownerSessionId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_MAX_AGE,
    });
  }
  return res;
}
