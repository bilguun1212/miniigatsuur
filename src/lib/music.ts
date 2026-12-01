"use client";
// Shared New Year music player (Web Audio, no audio files).
// "Шинэ жилийн гэрэл" is an original composition for this site.
// Public domain melodies: "В лесу родилась ёлочка" / "Ой модонд гацуур төржээ" (L. Bekman, 1905)
// and "Jingle Bells" (J. Pierpont, 1857).

type Note = [number | null, number]; // [MIDI note or rest, beats]
export interface Song { id: string; name: string; bpm: number; notes: Note[]; chords?: number[][]; shaker?: boolean }

const q = (...ms: number[]): Note[] => ms.map((m) => [m, 1]);

// --- Original: "Шинэ жилийн гэрэл" (16 bars, C – Am – F – G) ---
const GEREL: Note[] = [
  [76, 1], [76, 0.5], [74, 0.5], [72, 1], [67, 1],
  [69, 1], [72, 1], [76, 2],
  [77, 1], [76, 0.5], [74, 0.5], [72, 1], [69, 1],
  [71, 1], [74, 1], [79, 2],
  [79, 0.5], [77, 0.5], [76, 1], [74, 1], [72, 1],
  [76, 1], [72, 1], [69, 2],
  [69, 1], [72, 1], [77, 1], [76, 1],
  [74, 3], [null, 1],
  [72, 1], [77, 1], [77, 1], [76, 1],
  [74, 1], [79, 1], [79, 1], [77, 1],
  [76, 1], [71, 1], [76, 1], [79, 1],
  [81, 2], [79, 1], [76, 1],
  [77, 1], [76, 1], [74, 1], [72, 1],
  [74, 1], [76, 0.5], [77, 0.5], [79, 2],
  [76, 1], [74, 1], [72, 2],
  [72, 3], [null, 1],
];
const C = [60, 64, 67], Am = [57, 60, 64], F = [53, 57, 60], G = [55, 59, 62], Em = [52, 55, 59];
const GEREL_CHORDS = [C, Am, F, G, C, Am, F, G, F, G, Em, Am, F, G, C, C];

const GATSUUR_A: Note[] = [...q(60, 69, 69, 67, 69, 65, 60, 60), ...q(60, 69, 69, 70, 67), [72, 3]];
const GATSUUR_B: Note[] = [...q(60, 62, 62, 70, 70, 69, 67, 65), ...q(65, 69, 69, 67, 69), [65, 3]];

const JINGLE_A: Note[] = [...q(64, 64), [64, 2], ...q(64, 64), [64, 2], ...q(64, 67, 60, 62), [64, 4]];
const JINGLE_B1: Note[] = [...q(65, 65, 65, 65, 65, 64, 64, 64, 64, 62, 62, 64), [62, 2], [67, 2]];
const JINGLE_B2: Note[] = [...q(65, 65, 65, 65, 65, 64, 64, 64, 67, 67, 65, 62), [60, 4]];

export const SONGS: Song[] = [
  { id: "gerel", name: "Шинэ жилийн гэрэл", bpm: 108, notes: GEREL, chords: GEREL_CHORDS, shaker: true },
  { id: "gatsuur", name: "Ой модонд гацуур төржээ", bpm: 138, notes: [...GATSUUR_A, ...GATSUUR_B, ...GATSUUR_B, [null, 2]] },
  { id: "jingle", name: "Jingle Bells", bpm: 168, notes: [...JINGLE_A, ...JINGLE_B1, ...JINGLE_A, ...JINGLE_B2, [null, 2]], shaker: true },
];

/** playing: sound is on · armed: waiting for the first tap because the browser blocked autoplay */
export type State = { playing: boolean; armed: boolean; song: number };
let state: State = { playing: false, armed: false, song: 0 };
const listeners = new Set<(s: State) => void>();
const set = (s: Partial<State>) => { state = { ...state, ...s }; listeners.forEach((f) => f(state)); };

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let idx = 0;
let nextTime = 0;
let beat = 0;
const VOLUME = 0.16;

const freq = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

function ensureCtx() {
  if (ctx) return ctx;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = VOLUME;
  const delay = ctx.createDelay();
  delay.delayTime.value = 0.23;
  const fb = ctx.createGain();
  fb.gain.value = 0.28;
  const wet = ctx.createGain();
  wet.gain.value = 0.22;
  master.connect(ctx.destination);
  master.connect(delay);
  delay.connect(fb).connect(delay);
  delay.connect(wet).connect(ctx.destination);
  return ctx;
}

function tone(ac: AudioContext, f: number, type: OscillatorType, t: number, peak: number, attack: number, decay: number, filter?: number) {
  const o = ac.createOscillator();
  const env = ac.createGain();
  o.type = type;
  o.frequency.value = f;
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(peak, t + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  if (filter) {
    const lp = ac.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = filter;
    o.connect(lp).connect(env);
  } else o.connect(env);
  env.connect(master!);
  o.start(t);
  o.stop(t + decay + 0.05);
}

/** Music-box bell: soft fundamental + bright partials. */
function bell(ac: AudioContext, m: number, t: number, len: number) {
  const d = Math.max(0.6, len * 2.2);
  tone(ac, freq(m), "sine", t, 0.6, 0.012, d);
  tone(ac, freq(m) * 2, "sine", t, 0.25, 0.012, d * 0.8);
  tone(ac, freq(m) * 3.01, "triangle", t, 0.08, 0.01, d * 0.5);
}

/** Warm pad chord for a bar. */
function pad(ac: AudioContext, notes: number[], t: number, len: number) {
  for (const m of notes) {
    tone(ac, freq(m), "sawtooth", t, 0.05, 0.25, len, 1400);
    tone(ac, freq(m) * 1.004, "sawtooth", t, 0.035, 0.3, len, 1200);
  }
}

function kick(ac: AudioContext, t: number) {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.frequency.setValueAtTime(130, t);
  o.frequency.exponentialRampToValueAtTime(45, t + 0.15);
  g.gain.setValueAtTime(0.5, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  o.connect(g).connect(master!);
  o.start(t);
  o.stop(t + 0.25);
}

function shaker(ac: AudioContext, t: number) {
  const n = Math.floor(ac.sampleRate * 0.08);
  const buf = ac.createBuffer(1, n, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const hp = ac.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 7000;
  const g = ac.createGain();
  g.gain.value = 0.12;
  src.connect(hp).connect(g).connect(master!);
  src.start(t);
}

function schedule() {
  if (!ctx) return;
  const song = SONGS[state.song];
  const spb = 60 / song.bpm;
  while (nextTime < ctx.currentTime + 0.3) {
    const [m, beats] = song.notes[idx];
    const len = beats * spb;
    const barStart = Math.abs(beat % 4) < 1e-6;

    if (barStart && song.chords) {
      const chord = song.chords[Math.floor(beat / 4) % song.chords.length];
      pad(ctx, chord, nextTime, 4 * spb);
      tone(ctx, freq(chord[0] - 12), "triangle", nextTime, 0.24, 0.02, 1.8 * spb);
      tone(ctx, freq(chord[0] - 12), "triangle", nextTime + 2 * spb, 0.2, 0.02, 1.8 * spb);
      kick(ctx, nextTime);
      kick(ctx, nextTime + 2 * spb);
    } else if (barStart && m !== null) {
      tone(ctx, freq(m - 24), "triangle", nextTime, 0.22, 0.03, Math.min(len * 2, 4 * spb));
    }
    if (m !== null) bell(ctx, m, nextTime, len);
    if (song.shaker) for (let b = 0; b < beats; b += 1) shaker(ctx, nextTime + b * spb + spb / 2);

    nextTime += len;
    beat += beats;
    idx = (idx + 1) % song.notes.length;
    if (idx === 0) beat = 0;
  }
}

function save() {
  try {
    localStorage.setItem("mg_music", JSON.stringify({ playing: state.playing, song: state.song }));
  } catch { /* storage may be blocked */ }
}

function saved(): { playing: boolean; song: number } | null {
  try {
    const s = JSON.parse(localStorage.getItem("mg_music") || "null");
    return s && typeof s.song === "number" ? { playing: !!s.playing, song: Math.min(Math.max(0, s.song), SONGS.length - 1) } : null;
  } catch {
    return null;
  }
}

let armHandler: (() => void) | null = null;
function disarm() {
  if (!armHandler) return;
  for (const ev of ["pointerdown", "keydown", "touchend"]) window.removeEventListener(ev, armHandler, true);
  armHandler = null;
}

export const music = {
  get: () => state,
  subscribe(fn: (s: State) => void) {
    listeners.add(fn);
    return () => { listeners.delete(fn); };
  },

  /**
   * Called once when a page opens: music starts by itself. Browsers only allow sound after the
   * visitor touches the page, so if it is blocked we start on the very first tap or key press.
   * A visitor who turned music off keeps it off.
   */
  async autostart() {
    const pref = saved();
    if (pref && !pref.playing) { set({ song: pref.song }); return; }
    const song = pref?.song ?? 0;
    try {
      const ac = ensureCtx();
      if (ac.state === "suspended") await Promise.race([ac.resume(), new Promise((r) => setTimeout(r, 300))]);
      if (ac.state === "running") return music.start(song);
    } catch { /* fall through to arming */ }
    disarm();
    set({ armed: true, song });
    armHandler = () => { disarm(); music.start(state.song); };
    for (const ev of ["pointerdown", "keydown", "touchend"]) window.addEventListener(ev, armHandler, true);
  },

  async start(song = state.song) {
    disarm();
    try {
      const ac = ensureCtx();
      if (ac.state === "suspended") await ac.resume();
      if (timer) clearInterval(timer);
      if (master) { master.gain.cancelScheduledValues(ac.currentTime); master.gain.value = VOLUME; }
      idx = 0;
      beat = 0;
      nextTime = ac.currentTime + 0.08;
      set({ playing: true, armed: false, song });
      schedule();
      timer = setInterval(schedule, 80);
      save();
    } catch {
      set({ playing: false });
    }
  },

  stop() {
    disarm();
    if (timer) clearInterval(timer);
    timer = null;
    if (master && ctx) {
      const t = ctx.currentTime;
      master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(0.0001, t + 0.3);
    }
    set({ playing: false, armed: false });
    save();
  },

  toggle() {
    return state.playing ? music.stop() : music.start();
  },

  next() {
    const n = (state.song + 1) % SONGS.length;
    if (state.playing) music.start(n);
    else { set({ song: n }); save(); }
  },
};
