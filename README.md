# 🎄 Миний Гацуур — Interactive Time-Locked New Year Tree

Bun · Next.js 15 (App Router) · TypeScript · Tailwind v4 · MongoDB (Mongoose) · QPay v2 (+ mock)

## Run locally

```bash
bun install
cp .env.example .env      # set MONGODB_URI; QPAY_MODE=mock works with no credentials
bun run dev               # http://localhost:3000
```

Test the midnight unlock without waiting: set `UNLOCK_AT_OVERRIDE=2026-12-01T21:00:00+08:00` in `.env`
(applies to trees created after the change).

## Folder structure

```
src/
  middleware.ts                 guest session cookie (gs_sid) for every visitor
  lib/
    catalog.ts                  31 ornaments (5 categories, free + 1,000–5,000₮), 6 frames, 4 tree styles, prices
    time.ts                     Asia/Ulaanbaatar New Year midnight helper (UTC+8, no DST)
    db.ts                       cached Mongoose connection
    session.ts  sign.ts         session id, HMAC for QPay callback URLs
    treeView.ts                 server-side masking: message text never leaves the server while sealed
    entitlements.ts validate.ts
  models/                       Tree, OrnamentMessage, Entitlement, PaymentTransaction, EmailLog
  services/
    qpay.ts                     qpayService: token cache, invoice, payment/check, mock mode
    fulfill.ts                  idempotent "mark paid → grant" (safe for webhook + polling races)
    email.ts                    emailService: console (dev) / Resend, tracked in EmailLog
  app/
    page.tsx                    landing + tree creator
    t/[slug]/page.tsx           interactive tree page
    api/trees/…                 create, read (masked), owner PATCH, hang free ornament, owner claim link
    api/qpay/create|check|webhook
    api/email/send
  components/                   TreeClient, TreeArt, OrnamentIcon (20 SVG shapes), Countdown, PayModal, MusicBox…
```

## Unlock rules (server-enforced)

A message's text is sent to the browser only when **any** of these is true:
1. now ≥ `tree.unlockAt` (Jan 1 00:00 Ulaanbaatar) — everyone with the link can read
2. the viewer wrote it
3. the viewer is the owner AND (message was early-unlocked for 1,500₮ OR owner holds the 25,000₮ pass)

## Payments (Byl.mn → QPay / bank apps)

`PAYMENT_PROVIDER=byl` · `services/byl.ts` · webhook `POST /api/byl/webhook`

1. `POST /api/qpay/create` — price from `catalog.ts`, pending `PaymentTransaction`, Byl invoice
   (`client_reference_id` = tx id). The dialog shows a "Төлбөр төлөх" button + QR of Byl's payment page.
2. Client polls `POST /api/qpay/check` every 3 s → server asks Byl `GET /invoices/:id` → `paid` → fulfil.
3. Byl also sends `invoice.paid` to `/api/byl/webhook` (signature `Byl-Signature`, HMAC-SHA256 of raw body).
   Both paths call the idempotent `markPaidAndFulfill`, so duplicates/retries are safe.
4. Byl test mode allows max 100₮ → set `PAYMENT_TEST_AMOUNT_MNT=100` while testing; empty it for production.
5. `PAYMENT_PROVIDER=mock` keeps the "🧪 Туршилт: төлсөн гэж үзэх" button for money-free testing.

Polling alone works on localhost; the webhook needs a public https URL (deploy, or ngrok while testing).

## Check your keys

```bash
bun run check   # pings MongoDB Atlas, Byl token, Resend key — no money spent
```
