import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { getSessionId } from "@/lib/session";
import { buildTreeView } from "@/lib/treeView";
import { Tree } from "@/models/Tree";
import { hasAllAccess } from "@/lib/entitlements";
import { getFrame } from "@/lib/catalog";

type Ctx = { params: Promise<{ slug: string }> };

// GET /api/trees/:slug — tree + ornaments, messages masked for this viewer
export async function GET(_req: Request, { params }: Ctx) {
  await dbConnect();
  const view = await buildTreeView((await params).slug, await getSessionId());
  if (!view) return NextResponse.json({ error: "Гацуур олдсонгүй" }, { status: 404 });
  return NextResponse.json(view, { headers: { "Cache-Control": "no-store" } });
}

// PATCH /api/trees/:slug — owner switches frame / music
export async function PATCH(req: Request, { params }: Ctx) {
  await dbConnect();
  const sid = await getSessionId();
  const tree = await Tree.findOne({ slug: (await params).slug });
  if (!tree) return NextResponse.json({ error: "Гацуур олдсонгүй" }, { status: 404 });
  if (tree.ownerSessionId !== sid) return NextResponse.json({ error: "Зөвхөн эзэмшигч өөрчилнө" }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  if (typeof body.activeFrameId === "string") {
    const frame = getFrame(body.activeFrameId);
    if (!frame) return NextResponse.json({ error: "Хүрээ олдсонгүй" }, { status: 400 });
    const owned = frame.priceMNT === 0 || tree.unlockedFrameIds.includes(frame.id) || (await hasAllAccess(sid, tree._id));
    if (!owned) return NextResponse.json({ error: "Энэ хүрээг эхлээд худалдаж авна уу", code: "PAYMENT_REQUIRED" }, { status: 402 });
    tree.activeFrameId = frame.id;
  }
  if (typeof body.musicEnabled === "boolean") tree.musicEnabled = body.musicEnabled;
  await tree.save();
  return NextResponse.json({ ok: true });
}
