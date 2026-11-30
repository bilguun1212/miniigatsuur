import { createHmac, timingSafeEqual } from "crypto";

const secret = () => process.env.APP_SECRET || "dev-secret-change-me";

export const sign = (value: string) => createHmac("sha256", secret()).update(value).digest("hex").slice(0, 32);

export function verify(value: string, sig: string | null): boolean {
  if (!sig) return false;
  const a = Buffer.from(sign(value)), b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const appUrl = () => (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
