import nodemailer from "nodemailer";
import { EmailLog } from "@/models/EmailLog";

/**
 * emailService — EMAIL_PROVIDER:
 *   console → print to the server log (dev preview)
 *   gmail   → Gmail SMTP with an App Password (no domain needed, ~500 emails/day)
 *   resend  → Resend HTTP API (needs a verified domain to email other people)
 * Every send is tracked in EmailLog.
 */

type Kind = "tree_recap" | "pass_confirmation" | "owner_link";
interface SendOpts { to: string; subject: string; html: string; kind: Kind; treeId?: unknown }

type Provider = "console" | "resend" | "gmail";
const provider = (): Provider => {
  const p = process.env.EMAIL_PROVIDER;
  return p === "resend" || p === "gmail" ? p : "console";
};

let gmail: ReturnType<typeof nodemailer.createTransport> | null = null;
function gmailTransport() {
  const user = process.env.GMAIL_USER, pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
  if (!user || !pass) throw new Error("GMAIL_USER / GMAIL_APP_PASSWORD тохируулаагүй");
  gmail ??= nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass } });
  return gmail;
}

async function deliver(opts: SendOpts): Promise<{ id?: string }> {
  if (provider() === "console") {
    console.log(`\n📧 [email:dev] → ${opts.to}\nSubject: ${opts.subject}\n${opts.html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()}\n`);
    return { id: "console" };
  }
  if (provider() === "gmail") {
    const info = await gmailTransport().sendMail({
      from: `"Миний Гацуур" <${process.env.GMAIL_USER}>`,
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
    });
    return { id: info.messageId };
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [opts.to], subject: opts.subject, html: opts.html }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
  const j = (await res.json()) as { id?: string };
  return { id: j.id };
}

export const emailService = {
  async send(opts: SendOpts) {
    const log = await EmailLog.create({ to: opts.to, kind: opts.kind, treeId: opts.treeId, provider: provider() });
    try {
      const r = await deliver(opts);
      log.set({ status: "sent", providerMessageId: r.id });
    } catch (e) {
      log.set({ status: "failed", error: (e as Error).message });
    }
    await log.save();
    return { id: String(log._id), status: log.status };
  },
};

export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function emailLayout(title: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:#0e2a47;font-family:Arial,sans-serif">
<div style="max-width:560px;margin:0 auto;padding:28px 20px;color:#10223a">
<div style="background:#fff;border-radius:16px;padding:28px">
<h1 style="margin:0 0 12px;font-size:24px;color:#1f7a4d">🎄 ${esc(title)}</h1>${body}
<p style="margin-top:24px;font-size:13px;color:#6b7280">Миний Гацуур · Шинэ оны мэнд хүргэе!</p>
</div></div></body></html>`;
}
