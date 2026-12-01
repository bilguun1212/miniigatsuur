"use client";
import { useEffect, useState } from "react";
import { music, SONGS } from "@/lib/music";

/** Festive floating music player on every page. Starts by itself when the page opens. */
export function MusicToggle() {
  const [s, setS] = useState(music.get());

  useEffect(() => {
    const off = music.subscribe(setS);
    music.autostart();
    return off;
  }, []);

  const song = SONGS[s.song];

  return (
    <div className="fixed bottom-24 right-3 z-40 flex flex-col items-end gap-2 lg:bottom-5 lg:right-5">
      {s.armed && (
        <div className="music-hint pop-in rounded-2xl bg-white px-3 py-2 text-xs font-extrabold text-night shadow-xl">
          🔊 Дэлгэц дээр дармагц хөгжим эхэлнэ
        </div>
      )}

      <div
        className={`flex items-center gap-2 rounded-full p-1.5 shadow-[0_12px_30px_-10px_rgba(233,185,73,.7)] ring-2 backdrop-blur-md transition-all ${
          s.playing ? "bg-[#0b1f38]/90 pr-2 ring-gold" : "bg-[#0b1f38]/80 pr-3 ring-gold/60"
        }`}
      >
        {/* ornament-shaped play button */}
        <button
          onClick={() => music.toggle()}
          aria-pressed={s.playing}
          aria-label={s.playing ? "Хөгжим зогсоох" : "Шинэ жилийн хөгжим тоглуулах"}
          title={s.playing ? "Зогсоох" : "Тоглуулах"}
          className="relative grid h-12 w-12 shrink-0 place-items-center"
        >
          {s.playing && <span className="absolute inset-0 animate-ping rounded-full bg-gold/30" aria-hidden />}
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
          <span className="absolute -top-1 left-1/2 h-2.5 w-4 -translate-x-1/2 rounded-sm bg-gold shadow" aria-hidden />
          <span className="relative text-lg font-black text-white drop-shadow">{s.playing ? "❚❚" : "▶"}</span>
        </button>

        <button onClick={() => music.toggle()} className="min-w-0 text-left" tabIndex={-1} aria-hidden>
          <span className="block text-[10px] font-extrabold uppercase tracking-wide text-gold">Шинэ жилийн хөгжим</span>
          <span className="flex items-center gap-2">
            <span className="block max-w-[120px] truncate text-sm font-bold text-white sm:max-w-[160px]">
              {s.playing || s.armed ? song.name : "Дарж сонсох"}
            </span>
            {s.playing && (
              <span className="flex h-3.5 items-end gap-[2px]" aria-hidden>
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className="eq-bar w-[3px] rounded-full bg-gold" style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </span>
            )}
          </span>
        </button>

        {s.playing && (
          <button
            onClick={() => music.next()}
            aria-label="Дараагийн дуу"
            title="Дараагийн дуу"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden>
              <path d="M5 5l9 7-9 7zM16 5h3v14h-3z" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
