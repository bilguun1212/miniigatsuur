"use client";
import { useEffect, useState } from "react";
import { music } from "@/lib/music";

// Button on the tree stage for the "Хөгжмийн хайрцаг" frame. Uses the same shared player
// as the floating music button, so the two never play over each other.
export function MusicBox() {
  const [on, setOn] = useState(music.get().playing);
  useEffect(() => music.subscribe((s) => setOn(s.playing)), []);

  return (
    <button
      onClick={() => music.toggle()}
      className="inline-flex h-11 items-center gap-2 rounded-full bg-white/90 px-4 text-sm font-bold text-night shadow ring-1 ring-black/5"
      aria-pressed={on}
    >
      {on ? "■ Хөгжим зогсоох" : "♪ Хөгжмийн хайрцаг"}
    </button>
  );
}
