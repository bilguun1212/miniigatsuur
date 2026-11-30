import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { getSessionId } from "@/lib/session";
import { Tree } from "@/models/Tree";
import { OrnamentMessage } from "@/models/OrnamentMessage";
import { hasAllAccess } from "@/lib/entitlements";
import { parseOrnamentDraft, draftPrice } from "@/lib/validate";

const MAX_ORNAMENTS_PER_TREE = 300;

// POST /api/trees/:slug/ornaments — hang a FREE ornament (or any ornament with the 25,000₮ pass).
// Paid ornaments return 402 and go through /api/qpay/create instead.
export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  await dbConnect();
  const sid = await getSessionId();
  const tree = await Tree.findOne({ slug: (await params).slug }).lean();
  if (!tree) return NextResponse.json({ error: "Гацуур олдсонгүй" }, { status: 404 });

  const parsed = parseOrnamentDraft(await req.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const d = parsed.draft;
  const price = draftPrice(d.ornamentIds);

  const passHolder = price > 0 && (await hasAllAccess(sid, tree._id));
  if (price > 0 && !passHolder) {
    return NextResponse.json({ error: "Төлбөртэй чимэглэл", code: "PAYMENT_REQUIRED", priceMNT: price }, { status: 402 });
  }

  if ((await OrnamentMessage.countDocuments({ treeId: tree._id })) >= MAX_ORNAMENTS_PER_TREE) {
    return NextResponse.json({ error: "Энэ гацуур дүүрсэн байна" }, { status: 409 });
  }

  const msg = await OrnamentMessage.create({
    ...d,
    ornamentId: d.ornamentIds[0],
    treeId: tree._id,
    senderSessionId: sid,
    isPaidOrnament: price > 0,
    priceMNT: passHolder ? 0 : price,
  });
  return NextResponse.json({ id: String(msg._id) });
}
