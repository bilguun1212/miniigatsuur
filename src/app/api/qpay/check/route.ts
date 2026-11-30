import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { getSessionId } from "@/lib/session";
import { PaymentTransaction } from "@/models/PaymentTransaction";
import { qpayService, qpayMode } from "@/services/qpay";
import { markPaidAndFulfill } from "@/services/fulfill";

// POST /api/qpay/check { txId, simulate? } — client polls this every few seconds.
// `simulate: true` pays the invoice instantly, but only when QPAY_MODE=mock.
export async function POST(req: Request) {
  await dbConnect();
  const sid = await getSessionId();
  const { txId, simulate } = await req.json().catch(() => ({}));

  const tx = await PaymentTransaction.findOne({ _id: String(txId), sessionId: sid }).catch(() => null);
  if (!tx) return NextResponse.json({ error: "Гүйлгээ олдсонгүй" }, { status: 404 });

  if (tx.status === "paid") {
    if (!tx.fulfilledAt) await markPaidAndFulfill(tx._id);
    return NextResponse.json({ status: "paid" });
  }
  if (tx.status === "failed" || !tx.qpayInvoiceId) return NextResponse.json({ status: "failed" });

  try {
    const r = await qpayService.checkPayment(tx.qpayInvoiceId, tx.chargedMNT ?? tx.amountMNT, qpayMode() === "mock" && simulate === true);
    if (r.paid) {
      await markPaidAndFulfill(tx._id);
      return NextResponse.json({ status: "paid" });
    }
  } catch (e) {
    console.error("qpay check", e);
  }
  return NextResponse.json({ status: "pending" });
}
