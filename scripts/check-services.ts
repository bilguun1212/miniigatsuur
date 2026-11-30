// bun run check — verifies .env against MongoDB Atlas, Byl.mn and Resend without spending money.
import mongoose from "mongoose";

const ok = (m: string) => console.log("✅", m);
const bad = (m: string) => console.log("❌", m);

async function mongo() {
  const uri = process.env.MONGODB_URI;
  if (!uri || uri.includes("USER:PASSWORD")) return bad("MONGODB_URI хоосон байна");
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
    await mongoose.connection.db!.admin().ping();
    ok(`MongoDB холбогдлоо (db: ${mongoose.connection.name})`);
  } catch (e) {
    bad(`MongoDB: ${(e as Error).message}\n   → Atlas: Network Access-д IP-гаа (эсвэл 0.0.0.0/0) нэмсэн эсэх, user/password-оо шалгана уу`);
  } finally { await mongoose.disconnect().catch(() => {}); }
}

async function byl() {
  const { BYL_API_TOKEN: t, BYL_PROJECT_ID: p } = process.env;
  if (!t || !p) return bad("BYL_API_TOKEN / BYL_PROJECT_ID хоосон");
  const r = await fetch(`https://byl.mn/api/v1/projects/${p}/invoices/by-client-reference-id/connection-check`, {
    headers: { Authorization: `Bearer ${t}`, Accept: "application/json" },
  });
  if (r.status === 404 || r.ok) ok(`Byl.mn токен ажиллаж байна (project ${p})`);
  else if (r.status === 401) bad("Byl: токен буруу (401)");
  else if (r.status === 403) bad("Byl: токен өөр project-ынх байна (403)");
  else bad(`Byl: ${r.status} ${await r.text()}`);
  if (!process.env.BYL_WEBHOOK_SECRET) bad("BYL_WEBHOOK_SECRET хоосон — webhook баталгаажихгүй");
}

async function resend() {
  if (process.env.EMAIL_PROVIDER === "gmail") {
    const nodemailer = (await import("nodemailer")).default;
    const { GMAIL_USER: user, GMAIL_APP_PASSWORD: pass } = process.env;
    if (!user || !pass) return bad("GMAIL_USER / GMAIL_APP_PASSWORD хоосон");
    try {
      await nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass: pass.replace(/\s/g, "") } }).verify();
      return ok(`Gmail SMTP холбогдлоо (${user})`);
    } catch (e) {
      return bad(`Gmail: ${(e as Error).message}\n   → 2-Step Verification асаалттай эсэх, App Password зөв эсэхийг шалгана уу`);
    }
  }
  if (process.env.EMAIL_PROVIDER !== "resend") return ok("Имэйл: console горим (илгээхгүй)");
  const k = process.env.RESEND_API_KEY;
  if (!k) return bad("RESEND_API_KEY хоосон");
  const r = await fetch("https://api.resend.com/domains", { headers: { Authorization: `Bearer ${k}` } });
  if (r.ok) {
    const j = (await r.json()) as { data?: { name: string; status: string }[] };
    ok(`Resend түлхүүр ажиллаж байна. Домэйн: ${j.data?.map((d) => `${d.name} (${d.status})`).join(", ") || "баталгаажсан домэйн алга → зөвхөн өөрийн имэйл рүү илгээнэ"}`);
  } else if (r.status === 401 && (await r.text()).includes("restricted")) {
    ok("Resend түлхүүр (sending-only) — илгээх эрхтэй");
  } else bad(`Resend: ${r.status}`);
}

await mongo();
await byl();
await resend();
console.log(`\nТөлбөр: PAYMENT_PROVIDER=${process.env.PAYMENT_PROVIDER ?? "mock"}${process.env.PAYMENT_TEST_AMOUNT_MNT ? ` · ТУРШИЛТ: бүх төлбөр ${process.env.PAYMENT_TEST_AMOUNT_MNT}₮` : ""}`);
