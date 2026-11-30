import { NextResponse } from "next/server";
import { customAlphabet, nanoid } from "nanoid";
import { dbConnect } from "@/lib/db";
import { getSessionId } from "@/lib/session";
import { Tree } from "@/models/Tree";
import { NEW_TREE_PRICE, TREE_STYLES } from "@/lib/catalog";
import { isEmail } from "@/lib/validate";
import { nextNewYearMidnightUB } from "@/lib/time";

const makeSlug = customAlphabet("abcdefghjkmnpqrstuvwxyz23456789", 8);

// POST /api/trees — create the FIRST tree (free)
export async function POST(req: Request) {
  await dbConnect();
  const sid = await getSessionId();
  const body = await req.json().catch(() => ({}));

  const ownerName = String(body.ownerName ?? "").trim().slice(0, 40);
  if (!ownerName) return NextResponse.json({ error: "Нэрээ бичнэ үү" }, { status: 400 });
  const style = TREE_STYLES.some((s) => s.id === body.baseTreeStyle) ? body.baseTreeStyle : "classic";
  const email = isEmail(body.email) ? body.email : undefined;

  // First tree is free. Extra trees are bought through /api/qpay/create (targetType "tree").
  const count = await Tree.countDocuments({ ownerSessionId: sid });
  if (count >= 1) {
    return NextResponse.json({ error: "Нэмэлт гацуур төлбөртэй", code: "PAYMENT_REQUIRED", priceMNT: NEW_TREE_PRICE }, { status: 402 });
  }

  const tree = await Tree.create({
    slug: makeSlug(),
    ownerSessionId: sid,
    ownerKey: nanoid(24),
    ownerName,
    ownerEmail: email,
    baseTreeStyle: style,
    unlockAt: nextNewYearMidnightUB(),
  });
  return NextResponse.json({ slug: tree.slug });
}
