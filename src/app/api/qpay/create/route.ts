import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { getSessionId } from "@/lib/session";
import { Tree } from "@/models/Tree";
import { OrnamentMessage } from "@/models/OrnamentMessage";
import { PaymentTransaction, type TargetType } from "@/models/PaymentTransaction";
import { ALL_ACCESS_PRICE, EARLY_UNLOCK_PRICE, NEW_TREE_PRICE, TREE_STYLES, getFrame, getOrnament } from "@/lib/catalog";
import { customAlphabet, nanoid } from "nanoid";
import { parseOrnamentDraft, isEmail, draftPrice } from "@/lib/validate";
import { hasAllAccess } from "@/lib/entitlements";
import { qpayService, qpayMode, chargeAmount } from "@/services/qpay";
import { appUrl, sign } from "@/lib/sign";

const err = (error: string, status = 400) => NextResponse.json({ error }, { status });

// POST /api/qpay/create — server decides the price from the catalog, creates a pending
// transaction, then a QPay invoice (or a mock one).
export async function POST(req: Request) {
  await dbConnect();
  const sid = await getSessionId();
  const body = await req.json().catch(() => ({}));
  const targetType = body.targetType as TargetType;

  let amount = 0, targetId = "", description = "", payload: Record<string, unknown> | undefined;
  let treeId: unknown;

  let newSlug: string | undefined;

  if (targetType === "tree") {
    // first tree is free (POST /api/trees); every extra tree is a paid purchase
    if (!(await Tree.exists({ ownerSessionId: sid }))) return err("Эхний гацуур үнэгүй — шууд үүсгэнэ үү");
    const p = (body.payload ?? {}) as Record<string, unknown>;
    const ownerName = String(p.ownerName ?? "").trim().slice(0, 40);
    if (!ownerName) return err("Нэрээ бичнэ үү");
    const style = TREE_STYLES.some((s) => s.id === p.baseTreeStyle) ? String(p.baseTreeStyle) : "classic";
    newSlug = customAlphabet("abcdefghjkmnpqrstuvwxyz23456789", 8)();
    amount = NEW_TREE_PRICE;
    targetId = newSlug;
    description = "Миний Гацуур — шинэ гацуур";
    payload = { ownerName, baseTreeStyle: style, slug: newSlug, ownerKey: nanoid(24) };
  } else if (targetType === "all_access") {
    // the pass is bought FOR a specific tree and only works there
    const tree = await Tree.findOne({ slug: String(body.slug ?? "") }).lean();
    if (!tree) return err("Бүрэн Багцыг гацуур дээрээс авна уу", 404);
    treeId = tree._id;
    if (await hasAllAccess(sid, tree._id)) return err("Энэ гацуурт Бүрэн Багц аль хэдийн идэвхтэй байна");
    amount = ALL_ACCESS_PRICE;
    targetId = "all_access_25000";
    description = "Миний Гацуур — Бүрэн Багц";
    payload = isEmail(body.email) ? { email: body.email.toLowerCase() } : undefined;
  } else {
    const tree = await Tree.findOne({ slug: String(body.slug ?? "") }).lean();
    if (!tree) return err("Гацуур олдсонгүй", 404);
    treeId = tree._id;
    const isOwner = tree.ownerSessionId === sid;

    if (targetType === "ornament") {
      const parsed = parseOrnamentDraft(body.payload);
      if (!parsed.ok) return err(parsed.error);
      const ids = parsed.draft.ornamentIds;
      amount = draftPrice(ids);
      if (amount <= 0) return err("Сонгосон чимэглэлүүд үнэгүй — шууд өлгөнө үү");
      targetId = ids.join(",");
      description = ids.length === 1 ? `Чимэглэл: ${getOrnament(ids[0])!.name}` : `${ids.length} чимэглэл`;
      payload = { ...parsed.draft, senderSessionId: sid };
    } else if (targetType === "frame") {
      const frame = getFrame(String(body.targetId));
      if (!frame || frame.priceMNT <= 0) return err("Хүрээ олдсонгүй");
      if (!isOwner) return err("Зөвхөн гацуурын эзэмшигч хүрээ авна", 403);
      if (tree.unlockedFrameIds?.includes(frame.id)) return err("Энэ хүрээ аль хэдийн нээгдсэн");
      amount = frame.priceMNT;
      targetId = frame.id;
      description = `Хүрээ: ${frame.name}`;
    } else if (targetType === "early_unlock") {
      if (!isOwner) return err("Зөвхөн гацуурын эзэмшигч эрт нээнэ", 403);
      const msg = await OrnamentMessage.findOne({ _id: String(body.targetId), treeId: tree._id }).lean().catch(() => null);
      if (!msg) return err("Мэндчилгээ олдсонгүй", 404);
      if (msg.isUnlockedEarly) return err("Аль хэдийн нээгдсэн");
      amount = EARLY_UNLOCK_PRICE;
      targetId = String(msg._id);
      description = "Мэндчилгээг эрт нээх";
    } else {
      return err("targetType буруу");
    }
  }

  const tx = await PaymentTransaction.create({
    sessionId: sid,
    treeId,
    targetType,
    targetId,
    amountMNT: amount,
    chargedMNT: chargeAmount(amount),
    mode: qpayMode(),
    provider: qpayMode() === "byl" ? "byl" : qpayMode() === "mock" ? "mock" : "qpay",
    payload,
  });

  try {
    const txId = String(tx._id);
    const inv = await qpayService.createInvoice({
      senderInvoiceNo: txId,
      amount: chargeAmount(amount),
      description,
      callbackUrl: `${appUrl()}/api/qpay/webhook?tx=${txId}&sig=${sign(txId)}`,
    });
    tx.set({ qpayInvoiceId: inv.invoiceId, payUrl: inv.payUrl, qrText: inv.qrText, qrImage: inv.qrImage, deepLinks: inv.deepLinks });
    await tx.save();
    return NextResponse.json({
      txId,
      amountMNT: amount,
      description,
      mode: tx.mode,
      qrImage: inv.qrImage,
      qrText: inv.qrText,
      shortUrl: inv.shortUrl,
      payUrl: inv.payUrl,
      slug: newSlug,
      deepLinks: inv.deepLinks,
    });
  } catch (e) {
    tx.status = "failed";
    await tx.save();
    console.error(e);
    return err("QPay нэхэмжлэх үүсгэж чадсангүй. Дахин оролдоно уу.", 502);
  }
}
