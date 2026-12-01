"use client";
import { useEffect, useState } from "react";
import { music, TRACK } from "@/lib/music";

/** "Now playing" pill on every page. No play button: music starts by itself; tapping the pill mutes. */
export function MusicToggle() {
  const [s, setS] = useState(music.get());

  useEffect(() => {
    const off = music.subscribe(setS);
    music.autostart();
    return off;
  }, []);

  if (!s.ready) return null; // no song file yet

  return (
    <div className="fixed bottom-24 right-3 z-40 flex flex-col items-end gap-2 lg:bottom-5 lg:right-5">
      {s.armed && (
        <div className="music-hint rounded-2xl bg-white px-3 py-2 text-xs font-extrabold text-night shadow-xl">
          🔊 Дэлгэц дээр дармагц хөгжим эхэлнэ
        </div>
      )}

      <button
        onClick={() => music.toggle()}
        aria-label={s.playing ? "Хөгжмийн дууг хаах" : "Хөгжмийн дууг нээх"}
        title={s.playing ? "Дууг хаах" : "Дууг нээх"}
        className={`group flex items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-4 text-left shadow-[0_12px_30px_-10px_rgba(233,185,73,.7)] ring-2 backdrop-blur-md transition ${
          s.playing ? "bg-[#0b1f38]/90 ring-gold" : "bg-[#0b1f38]/75 ring-gold/50 opacity-90"
        }`}
      >
        <span className="relative grid h-10 w-10 shrink-0 place-items-center">
          <svg viewBox="0 0 48 48" className={`absolute inset-0 h-full w-full ${s.playing ? "music-spin" : ""}`} aria-hidden>
            <defs>
              <radialGradient id="mt-ball" cx="35%" cy="32%" r="70%">
                <stop offset="0" stopColor="#ffd6dc" />
                <stop offset=".3" stopColor="#e63946" />
                <stop offset="1" stopColor="#7a0f22" />
              </radialGradient>
            </defs>
            <circle cx="24" cy="26" r="20" fill="url(#mt-ball)" />
            <path d="M6 24q18 8 36 0" stroke="#ffd166" strokeWidth="2.4" fill="none" />
            <path d="M8 31q16 7 32 0" stroke="#ffd166" strokeWidth="1.2" fill="none" opacity=".8" />
            <ellipse cx="17" cy="16" rx="6" ry="3.2" fill="#fff" opacity=".45" transform="rotate(-30 17 16)" />
          </svg>
          <span className="absolute -top-0.5 left-1/2 h-2 w-3.5 -translate-x-1/2 rounded-sm bg-gold" aria-hidden />
          <span className="relative text-base text-white drop-shadow">{s.playing ? "♪" : "🔇"}</span>
        </span>

        <span className="min-w-0">
          <span className="flex items-center gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wide text-gold">
              {s.playing ? "Одоо тоглож байна" : s.armed ? "Удахгүй эхэлнэ" : "Дуу хаалттай"}
            </span>
            {s.playing && (
              <span className="flex h-3 items-end gap-[2px]" aria-hidden>
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className="eq-bar w-[3px] rounded-full bg-gold" style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </span>
            )}
          </span>
          <span className="block max-w-[150px] truncate text-sm font-bold text-white sm:max-w-[200px]">{TRACK.title}</span>
          <span className="block max-w-[150px] truncate text-[11px] text-white/60 sm:max-w-[200px]">{TRACK.artist}</span>
        </span>
      </button>
    </div>
  );
}
