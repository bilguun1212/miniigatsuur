"use client";
import { useEffect, useState } from "react";
import { music, savedPreference, SONGS } from "@/lib/music";

/** Floating New Year music button, on every page. Remembers the choice; resumes on the first tap. */
export function MusicToggle() {
  const [s, setS] = useState(music.get());

  useEffect(() => {
    const off = music.subscribe(setS);
    const pref = savedPreference();
    let resume: (() => void) | null = null;
    if (pref?.playing && !music.get().playing) {
      // browsers allow sound only after a gesture: resume on the first tap anywhere
      resume = () => music.start(pref.song);
      window.addEventListener("pointerdown", resume, { once: true });
    }
    return () => {
      off();
      if (resume) window.removeEventListener("pointerdown", resume);
    };
  }, []);

  return (
    <div className="fixed bottom-24 right-3 z-40 flex items-center gap-2 lg:bottom-5 lg:right-5">
      {s.playing && (
        <button
          onClick={() => music.next()}
          className="pop-in hidden h-11 max-w-[220px] items-center gap-2 truncate rounded-full bg-white/95 px-4 text-sm font-bold text-night shadow-lg ring-1 ring-black/5 sm:flex"
          title="Дараагийн дуу"
        >
          <span className="truncate">♪ {SONGS[s.song].name}</span>
          <span aria-hidden>⏭</span>
        </button>
      )}
      <button
        onClick={() => music.toggle()}
        aria-pressed={s.playing}
        aria-label={s.playing ? "Хөгжим зогсоох" : "Шинэ жилийн хөгжим тоглуулах"}
        title={s.playing ? "Хөгжим зогсоох" : "Шинэ жилийн хөгжим"}
        className={`relative grid h-12 w-12 place-items-center rounded-full text-xl shadow-xl ring-2 transition ${
          s.playing ? "bg-gold text-night ring-white" : "bg-white/95 text-night ring-white/60 hover:scale-105"
        }`}
      >
        {s.playing && <span className="absolute inset-0 animate-ping rounded-full bg-gold/40" aria-hidden />}
        <span className="relative">{s.playing ? "🔊" : "🎵"}</span>
      </button>
    </div>
  );
}
