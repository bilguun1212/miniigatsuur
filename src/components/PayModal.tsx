"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Modal } from "./Modal";
import { fmtMNT } from "@/lib/catalog";
import { track } from "@/lib/pixel";

export interface PayRequest {
  targetType: "ornament" | "frame" | "early_unlock" | "all_access" | "tree";
  targetId?: string;
  slug?: string;
  payload?: unknown;
  email?: string;
  title: string;
}

interface Invoice {
  txId: string;
  amountMNT: number;
  description: string;
  mode: "mock" | "live" | "byl";
  qrImage: string;
  payUrl?: string;
  slug?: string;
  shortUrl?: string;
  deepLinks: { name: string; description: string; logo: string; link: string }[];
}

/** Creates a QPay invoice, shows the QR + bank app links, polls until paid. */
export function PayModal({ req, onClose, onPaid }: { req: PayRequest | null; onClose: () => void; onPaid: (info: { slug?: string }) => void }) {
  const [inv, setInv] = useState<Invoice | null>(null);
  const [err, setErr] = useState("");
  const [status, setStatus] = useState<"idle" | "pending" | "paid">("idle");
  const busy = useRef(false);
  // Bank-app deep links only work on a phone that has the app installed.
  const [isPhone, setIsPhone] = useState(false);
  useEffect(() => setIsPhone(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)), []);

  useEffect(() => {
    setInv(null); setErr(""); setStatus("idle");
    if (!req) return;
    let cancelled = false;
    (async () => {
      const { title: _t, ...body } = req;
      const r = await fetch("/api/qpay/create", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json();
      if (cancelled) return;
      if (!r.ok) return setErr(j.error || "Алдаа гарлаа");
      setInv(j); setStatus("pending");
      track("InitiateCheckout", { value: j.amountMNT, currency: "MNT", content_name: j.description, content_type: req.targetType });
    })().catch(() => !cancelled && setErr("Сүлжээний алдаа"));
    return () => { cancelled = true; };
  }, [req]);

  const check = useCallback(async (simulate = false) => {
    if (!inv || busy.current) return;
    busy.current = true;
    try {
      const r = await fetch("/api/qpay/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ txId: inv.txId, simulate }) });
      const j = await r.json();
      if (j.status === "paid") {
        setStatus("paid");
        track("Purchase", { value: inv.amountMNT, currency: "MNT", content_name: inv.description });
        onPaid({ slug: inv.slug });
      }
      if (j.status === "failed") setErr("Төлбөр амжилтгүй боллоо");
    } finally { busy.current = false; }
  }, [inv, onPaid]);

  useEffect(() => {
    if (status !== "pending") return;
    const id = setInterval(() => check(false), 3000);
    return () => clearInterval(id);
  }, [status, check]);

  return (
    <Modal open={!!req} onClose={onClose} title={req?.title ?? "Төлбөр"}>
      {err && <p className="rounded-xl bg-red-50 p-3 text-red-700">{err}</p>}
      {!err && !inv && <p className="py-10 text-center text-slate-500">QPay нэхэмжлэх үүсгэж байна…</p>}
      {inv && status !== "paid" && (
        <div className="space-y-4">
          <div className="flex items-baseline justify-between">
            <span className="text-slate-600">{inv.description}</span>
            <span className="font-display text-2xl font-bold text-night">{fmtMNT(inv.amountMNT)}</span>
          </div>
          <div className="mx-auto w-fit rounded-2xl border-4 border-gold/60 bg-white p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={inv.qrImage} alt="QPay QR код" width={220} height={220} />
          </div>
          {inv.payUrl ? (
            <>
              <a href={inv.payUrl} target="_blank" rel="noopener noreferrer"
                className="flex h-12 w-full items-center justify-center rounded-xl bg-pine font-extrabold text-white">
                Төлбөр төлөх (QPay, банкны апп) ↗
              </a>
              <p className="text-center text-sm text-slate-600">Компьютерээс бол дээрх QR-ыг утсаараа уншуулж төлбөрийн хуудсыг нээнэ үү. Төлсний дараа энд автоматаар баталгаажна.</p>
            </>
          ) : (
            inv.mode !== "mock" && <p className="text-center text-sm text-slate-600">Банкны аппаараа QR уншуулна уу{isPhone ? " эсвэл доороос аппаа сонгоно уу" : ""}.</p>
          )}
          {isPhone && inv.deepLinks.length > 0 && <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {inv.deepLinks.map((l) => (
              <a key={l.name} href={l.link} className="flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl bg-slate-50 p-2 text-center text-xs font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100">
                {l.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={l.logo} alt="" width={32} height={32} className="rounded-lg" />
                ) : null}
                {l.description || l.name}
              </a>
            ))}
          </div>}
          {inv.mode === "mock" && (
            <p className="rounded-xl bg-amber-50 p-3 text-center text-xs font-semibold text-amber-800">
              Туршилтын горим (PAYMENT_PROVIDER=mock): жинхэнэ банк руу холбогдохгүй. Byl горимд &quot;Төлбөр төлөх&quot; товч гарч ирнэ.
            </p>
          )}
          <div className="flex items-center justify-center gap-2 text-sm text-slate-500">
            <span className="h-2 w-2 animate-pulse rounded-full bg-gold" /> Төлбөр хүлээж байна…
          </div>
          <button onClick={() => check(false)} className="h-12 w-full rounded-xl bg-night font-bold text-white hover:bg-night/90">
            Төлбөр шалгах
          </button>
          {inv.mode === "mock" && (
            <button onClick={() => check(true)} className="h-12 w-full rounded-xl border-2 border-dashed border-amber-400 bg-amber-50 font-bold text-amber-800">
              🧪 Туршилт: төлсөн гэж үзэх
            </button>
          )}
        </div>
      )}
      {status === "paid" && (
        <div className="space-y-4 py-6 text-center">
          <div className="text-5xl">🎉</div>
          <p className="font-display text-xl font-bold text-pine">Төлбөр амжилттай!</p>
          <button onClick={onClose} className="h-12 w-full rounded-xl bg-pine font-bold text-white">Үргэлжлүүлэх</button>
        </div>
      )}
    </Modal>
  );
}
