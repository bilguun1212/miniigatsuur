"use client";
import { useEffect, useRef, useState } from "react";

// Gentle generated music-box chime (Web Audio, no audio files). Must be started by a tap.
const NOTES = [784, 659, 587, 523, 587, 659, 784, 880, 784, 659, 523, 587];

export function MusicBox() {
  const [on, setOn] = useState(false);
  const ctx = useRef<AudioContext | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    ctx.current?.close().catch(() => {});
    ctx.current = null;
    setOn(false);
  };

  const start = () => {
    try {
      const ac = new AudioContext();
      ctx.current = ac;
      let i = 0;
      const play = () => {
        const t = ac.currentTime;
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = "sine";
        o.frequency.value = NOTES[i++ % NOTES.length];
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
        o.connect(g).connect(ac.destination);
        o.start(t);
        o.stop(t + 1.2);
      };
      play();
      timer.current = setInterval(play, 520);
      setOn(true);
    } catch {
      setOn(false);
    }
  };

  useEffect(() => stop, []);

  return (
    <button
      onClick={() => (on ? stop() : start())}
      className="inline-flex h-11 items-center gap-2 rounded-full bg-white/90 px-4 text-sm font-bold text-night shadow ring-1 ring-black/5"
      aria-pressed={on}
    >
      {on ? "■ Хөгжим зогсоох" : "♪ Хөгжмийн хайрцаг"}
    </button>
  );
}
