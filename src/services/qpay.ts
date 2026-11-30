import QRCode from "qrcode";
import { nanoid } from "nanoid";

import { bylService } from "./byl";

/**
 * qpayService — one payment facade, three backends (PAYMENT_PROVIDER):
 *   mock → fake invoice + scannable QR, "pay" is simulated. No money.
 *   byl  → Byl.mn invoice; customer pays on Byl's hosted page (QPay / bank apps). ← your setup
 *   live → direct QPay Merchant API v2 (if you ever get your own QPay merchant credentials).
 */

export type QPayMode = "mock" | "live" | "byl";
export const qpayMode = (): QPayMode => {
  const v = process.env.PAYMENT_PROVIDER ?? process.env.QPAY_MODE;
  return v === "byl" ? "byl" : v === "live" ? "live" : "mock";
};

/** Byl test mode caps payments at 100₮. Set PAYMENT_TEST_AMOUNT_MNT=100 while testing; empty in production. */
export const chargeAmount = (amount: number) => {
  const t = Number(process.env.PAYMENT_TEST_AMOUNT_MNT);
  return Number.isFinite(t) && t > 0 ? t : amount;
};

export interface DeepLink { name: string; description: string; logo: string; link: string }
export interface InvoiceResult {
  invoiceId: string;
  payUrl?: string; // hosted payment page (Byl)
  qrText: string;
  qrImage: string; // data URL
  shortUrl?: string;
  deepLinks: DeepLink[];
}
export interface CheckResult { paid: boolean; paidAmount: number }

const base = () => (process.env.QPAY_BASE_URL || "https://merchant.qpay.mn").replace(/\/$/, "");

// ---------- auth token (cached per server instance) ----------
let tokenCache: { token: string; expiresAt: number } | null = null;

async function getToken(): Promise<string> {
  if (tokenCache && tokenCache.expiresAt > Date.now() + 60_000) return tokenCache.token;
  const user = process.env.QPAY_USERNAME, pass = process.env.QPAY_PASSWORD;
  if (!user || !pass) throw new Error("QPAY_USERNAME / QPAY_PASSWORD тохируулаагүй");
  const res = await fetch(`${base()}/v2/auth/token`, {
    method: "POST",
    headers: { Authorization: "Basic " + Buffer.from(`${user}:${pass}`).toString("base64") },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`QPay auth failed: ${res.status} ${await res.text()}`);
  const j = (await res.json()) as { access_token: string; expires_in?: number };
  // QPay returns expires_in as a unix timestamp (seconds); fall back to 50 min.
  const exp = j.expires_in && j.expires_in > 1e9 ? j.expires_in * 1000 : Date.now() + 50 * 60_000;
  tokenCache = { token: j.access_token, expiresAt: exp };
  return j.access_token;
}

async function qpayFetch<T>(path: string, body: unknown, retry = true): Promise<T> {
  const res = await fetch(`${base()}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await getToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (res.status === 401 && retry) {
    tokenCache = null;
    return qpayFetch<T>(path, body, false);
  }
  if (!res.ok) throw new Error(`QPay ${path} failed: ${res.status} ${await res.text()}`);
  return (await res.json()) as T;
}

// ---------- mock ----------

async function mockInvoice(amount: number): Promise<InvoiceResult> {
  const invoiceId = `MOCK-${nanoid(12)}`;
  const qrText = `MOCK-QPAY|${invoiceId}|${amount}MNT`;
  return {
    invoiceId,
    qrText,
    qrImage: await QRCode.toDataURL(qrText, { margin: 1, width: 280 }),
    deepLinks: [], // mock mode has no real bank apps to open
  };
}

// ---------- public API ----------
export const qpayService = {
  async createInvoice(opts: {
    senderInvoiceNo: string;
    amount: number;
    description: string;
    callbackUrl: string;
  }): Promise<InvoiceResult> {
    if (qpayMode() === "mock") return mockInvoice(opts.amount);
    if (qpayMode() === "byl") {
      const inv = await bylService.createInvoice({ amount: opts.amount, description: opts.description, clientReferenceId: opts.senderInvoiceNo });
      return {
        invoiceId: String(inv.id),
        payUrl: inv.url,
        qrText: inv.url,
        // QR of the payment page: on desktop, scan with the phone to open it there.
        qrImage: await QRCode.toDataURL(inv.url, { margin: 1, width: 280 }),
        shortUrl: inv.url,
        deepLinks: [],
      };
    }

    const invoiceCode = process.env.QPAY_INVOICE_CODE;
    if (!invoiceCode) throw new Error("QPAY_INVOICE_CODE тохируулаагүй");
    const j = await qpayFetch<{
      invoice_id: string;
      qr_text: string;
      qr_image: string;
      qPay_shortUrl?: string;
      urls?: DeepLink[];
    }>("/v2/invoice", {
      invoice_code: invoiceCode,
      sender_invoice_no: opts.senderInvoiceNo,
      invoice_receiver_code: "terminal",
      invoice_description: opts.description.slice(0, 255),
      amount: opts.amount,
      callback_url: opts.callbackUrl,
    });
    return {
      invoiceId: j.invoice_id,
      qrText: j.qr_text,
      qrImage: j.qr_image.startsWith("data:") ? j.qr_image : `data:image/png;base64,${j.qr_image}`,
      shortUrl: j.qPay_shortUrl,
      deepLinks: j.urls ?? [],
    };
  },

  /** Server-side verification. `simulatePaid` is honoured ONLY in mock mode. */
  async checkPayment(invoiceId: string, expectedAmount: number, simulatePaid = false): Promise<CheckResult> {
    if (qpayMode() === "mock") {
      return simulatePaid ? { paid: true, paidAmount: expectedAmount } : { paid: false, paidAmount: 0 };
    }
    if (qpayMode() === "byl") {
      const inv = await bylService.getInvoice(invoiceId);
      const paidAmount = inv.status === "paid" ? Number(inv.amount) : 0;
      return { paid: inv.status === "paid" && paidAmount >= expectedAmount, paidAmount };
    }
    const j = await qpayFetch<{
      count: number;
      paid_amount?: number;
      rows?: { payment_status: string; payment_amount: number | string }[];
    }>("/v2/payment/check", {
      object_type: "INVOICE",
      object_id: invoiceId,
      offset: { page_number: 1, page_limit: 100 },
    });
    const paidAmount = (j.rows ?? [])
      .filter((r) => r.payment_status === "PAID")
      .reduce((s, r) => s + Number(r.payment_amount || 0), 0);
    return { paid: paidAmount >= expectedAmount, paidAmount };
  },
};
