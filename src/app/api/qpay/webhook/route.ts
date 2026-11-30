import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { PaymentTransaction } from "@/models/PaymentTransaction";
import { qpayService, qpayMode } from "@/services/qpay";
import { markPaidAndFulfill } from "@/services/fulfill";
import { verify } from "@/lib/sign";

// QPay calls callback_url when an invoice is paid. We never trust the callback body:
// the signed tx id only tells us WHICH invoice to re-verify against QPay's payment/check.
async function handle(req: Request) {
  const url = new URL(req.url);
  const txId = url.searchParams.get("tx") ?? "";
  if (!verify(txId, url.searchParams.get("sig"))) return new NextResponse("bad signature", { status: 401 });

  await dbConnect();
  const tx = await PaymentTransaction.findById(txId).catch(() => null);
  if (!tx || !tx.qpayInvoiceId) return new NextResponse("not found", { status: 404 });

  if (tx.status !== "paid") {
    const simulate = qpayMode() === "mock" && url.searchParams.get("simulate") === "1";
    const r = await qpayService.checkPayment(tx.qpayInvoiceId, tx.chargedMNT ?? tx.amountMNT, simulate);
    if (!r.paid) return new NextResponse("NOT_PAID", { status: 200 });
  }
  await markPaidAndFulfill(tx._id);
  return new NextResponse("SUCCESS", { status: 200 });
}

export const GET = handle;
export const POST = handle;
