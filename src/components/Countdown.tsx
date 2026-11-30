"use client";
import { useEffect, useRef, useState } from "react";

/** Live countdown to unlockAt. Corrects for device clock skew using the server's "now". */
export function Countdown({ unlockAt, serverNow, onDone, light = false }: { unlockAt: string; serverNow: string; onDone?: () => void; light?: boolean }) {
  const skew = useRef(new Date(serverNow).getTime() - Date.now());
  const target = new Date(unlockAt).getTime();
  const [left, setLeft] = useState(() => target - (Date.now() + skew.current));
  const fired = useRef(false);

  useEffect(() => {
    const id = setInterval(() => {
      const l = target - (Date.now() + skew.current);
      setLeft(l);
      if (l <= 0 && !fired.current) {
        fired.current = true;
        onDone?.();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [target, onDone]);

  if (left <= 0) {
    return (
      <div className="rounded-2xl bg-gold px-5 py-3 text-center font-display text-lg font-bold text-night">
        Шинэ оны мэнд хүргэе! Бүх мэндчилгээ нээгдлээ 🎉
      </div>
    );
  }

  const s = Math.floor(left / 1000);
  const parts = [
    { v: Math.floor(s / 86400), l: "өдөр" },
    { v: Math.floor((s % 86400) / 3600), l: "цаг" },
    { v: Math.floor((s % 3600) / 60), l: "минут" },
    { v: s % 60, l: "секунд" },
  ];
  return (
    <div role="timer" aria-label="Шинэ он хүртэл" className="flex gap-2 sm:gap-3">
      {parts.map((p) => (
        <div key={p.l} className={`min-w-[64px] rounded-2xl px-2 py-2 text-center ${light ? "bg-[#1d4d36]/[.06]" : "bg-white/10 ring-1 ring-white/15 backdrop-blur"}`}>
          <div className={`font-display text-3xl font-bold tabular-nums sm:text-4xl ${light ? "text-[#1d4d36]" : "text-white"}`}>{String(p.v).padStart(2, "0")}</div>
          <div className={`text-xs font-semibold ${light ? "text-[#1d4d36]/60" : "text-white/70"}`}>{p.l}</div>
        </div>
      ))}
    </div>
  );
}
