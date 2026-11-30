import { createHmac, timingSafeEqual } from "crypto";

/**
 * Byl.mn gateway (QPay, SocialPay, Pocket, Golomt through one API).
 * Docs: https://byl.mn/docs/api/invoices.html · https://byl.mn/docs/webhook.html
 * An invoice returns a hosted payment page `url` (Byl shows QPay QR + bank apps there).
 */

const BASE = "https://byl.mn/api/v1";

function cfg() {
  const token = process.env.BYL_API_TOKEN, project = process.env.BYL_PROJECT_ID;
  if (!token || !project) throw new Error("BYL_API_TOKEN / BYL_PROJECT_ID тохируулаагүй");
  return { token, project };
}

async function byl<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { token, project } = cfg();
  const res = await fetch(`${BASE}/projects/${project}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json", // without it Byl may answer errors as HTML
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Byl ${path} → ${res.status}: ${await res.text()}`);
  return (await res.json()) as T;
}

export interface BylInvoice {
  id: number;
  status: "draft" | "open" | "paid" | "void";
  amount: number;
  url: string;
  client_reference_id: string | null;
}

const unwrap = <T>(j: { data?: T } & T): T => (j && typeof j === "object" && "data" in j && j.data ? j.data : j);

export const bylService = {
  async createInvoice(opts: { amount: number; description: string; clientReferenceId: string }) {
    const j = await byl<{ data?: BylInvoice } & BylInvoice>("/invoices", {
      method: "POST",
      body: JSON.stringify({
        amount: opts.amount,
        description: opts.description.slice(0, 255),
        client_reference_id: opts.clientReferenceId.slice(0, 48),
        auto_advance: true,
      }),
    });
    return unwrap(j);
  },

  async getInvoice(invoiceId: string) {
    const j = await byl<{ data?: BylInvoice } & BylInvoice>(`/invoices/${encodeURIComponent(invoiceId)}`);
    return unwrap(j);
  },

  /** Verifies the Byl-Signature header: hex HMAC-SHA256 of the RAW body with the endpoint's signing secret. */
  verifyWebhook(rawBody: string, signature: string | null): boolean {
    const secret = process.env.BYL_WEBHOOK_SECRET;
    if (!secret || !signature) return false;
    const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
    const a = Buffer.from(expected), b = Buffer.from(signature.trim());
    return a.length === b.length && timingSafeEqual(a, b);
  },
};
