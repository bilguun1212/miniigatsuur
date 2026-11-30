import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { PaymentTransaction } from "@/models/PaymentTransaction";
import { bylService } from "@/services/byl";
import { qpayService } from "@/services/qpay";
import { markPaidAndFulfill } from "@/services/fulfill";

// Byl → POST https://YOUR_DOMAIN/api/byl/webhook  (add it in Byl dashboard → project → Webhooks)
// Signature: Byl-Signature = hex HMAC-SHA256(raw body, signing secret).
export async function POST(req: Request) {
  const raw = await req.text(); // must be the exact raw body — never re-serialise before verifying
  if (!bylService.verifyWebhook(raw, req.headers.get("byl-signature"))) {
    return new NextResponse("bad signature", { status: 401 });
  }

  let evt: { id?: number; type?: string; data?: { object?: { id?: number; client_reference_id?: string | null } } };
  try { evt = JSON.parse(raw); } catch { return new NextResponse("bad json", { status: 400 }); }

  if (evt.type !== "invoice.paid") return NextResponse.json({ ignored: evt.type }); // 2xx so Byl doesn't retry

  const obj = evt.data?.object;
  if (!obj?.id) return NextResponse.json({ ignored: "no object" });

  await dbConnect();
  const tx =
    (await PaymentTransaction.findOne({ mode: "byl", qpayInvoiceId: String(obj.id) })) ??
    (obj.client_reference_id ? await PaymentTransaction.findById(obj.client_reference_id).catch(() => null) : null);
  if (!tx) return NextResponse.json({ ignored: "unknown invoice" });

  // Duplicate / out-of-order deliveries are harmless: fulfilment is idempotent.
  if (tx.status !== "paid") {
    const r = await qpayService.checkPayment(tx.qpayInvoiceId!, tx.chargedMNT ?? tx.amountMNT);
    if (!r.paid) return NextResponse.json({ status: "not_paid" });
  }
  await markPaidAndFulfill(tx._id);
  return NextResponse.json({ status: "ok" });
}
