"use client";
// Shared New Year music player (Web Audio, no audio files).
// Melodies are public domain: "В лесу родилась ёлочка" / "Ой модонд гацуур төржээ" (L. Bekman, 1905)
// and "Jingle Bells" (J. Pierpont, 1857).

type Note = [number | null, number]; // [MIDI note or rest, beats]
export interface Song { id: string; name: string; bpm: number; notes: Note[] }

const q = (...ms: number[]): Note[] => ms.map((m) => [m, 1]);

const GATSUUR_A: Note[] = [...q(60, 69, 69, 67, 69, 65, 60, 60), ...q(60, 69, 69, 70, 67), [72, 3]];
const GATSUUR_B: Note[] = [...q(60, 62, 62, 70, 70, 69, 67, 65), ...q(65, 69, 69, 67, 69), [65, 3]];

const JINGLE_A: Note[] = [...q(64, 64), [64, 2], ...q(64, 64), [64, 2], ...q(64, 67, 60, 62), [64, 4]];
const JINGLE_B1: Note[] = [...q(65, 65, 65, 65, 65, 64, 64, 64, 64, 62, 62, 64), [62, 2], [67, 2]];
const JINGLE_B2: Note[] = [...q(65, 65, 65, 65, 65, 64, 64, 64, 67, 67, 65, 62), [60, 4]];

export const SONGS: Song[] = [
  { id: "gatsuur", name: "Ой модонд гацуур төржээ", bpm: 138, notes: [...GATSUUR_A, ...GATSUUR_B, ...GATSUUR_B, [null, 2]] },
  { id: "jingle", name: "Jingle Bells", bpm: 168, notes: [...JINGLE_A, ...JINGLE_B1, ...JINGLE_A, ...JINGLE_B2, [null, 2]] },
];

type State = { playing: boolean; song: number };
let state: State = { playing: false, song: 0 };
const listeners = new Set<(s: State) => void>();
const emit = () => listeners.forEach((f) => f(state));

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let idx = 0;
let nextTime = 0;
let beatInSong = 0;

const freq = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

function setupGraph(ac: AudioContext) {
  master = ac.createGain();
  master.gain.value = 0.16;
  // soft room: feedback delay
  const delay = ac.createDelay();
  delay.delayTime.value = 0.23;
  const fb = ac.createGain();
  fb.gain.value = 0.28;
  const wet = ac.createGain();
  wet.gain.value = 0.22;
  master.connect(ac.destination);
  master.connect(delay);
  delay.connect(fb).connect(delay);
  delay.connect(wet).connect(ac.destination);
}

/** Music-box tone: bright bell on top of a soft fundamental, quick attack, long fade. */
function bell(ac: AudioContext, m: number, t: number, len: number, gain = 1) {
  const f = freq(m);
  const partials: [number, number, OscillatorType][] = [[1, 0.6, "sine"], [2, 0.25, "sine"], [3.01, 0.08, "triangle"]];
  for (const [mul, g, type] of partials) {
    const o = ac.createOscillator();
    const env = ac.createGain();
    o.type = type;
    o.frequency.value = f * mul;
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(g * gain, t + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.6, len * 2.2));
    o.connect(env).connect(master!);
    o.start(t);
    o.stop(t + Math.max(0.7, len * 2.3));
  }
}

/** Warm low note on each bar so it doesn't sound thin. */
function bass(ac: AudioContext, m: number, t: number, len: number) {
  const o = ac.createOscillator();
  const env = ac.createGain();
  o.type = "triangle";
  o.frequency.value = freq(m - 24);
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(0.22, t + 0.03);
  env.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(env).connect(master!);
  o.start(t);
  o.stop(t + len + 0.05);
}

/** Sleigh-bell shimmer on the off-beat (Jingle Bells only). */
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
  while (nextTime < ctx.currentTime + 0.25) {
    const [m, beats] = song.notes[idx];
    const len = beats * spb;
    if (m !== null) {
      bell(ctx, m, nextTime, len);
      if (beatInSong % 4 === 0) bass(ctx, m, nextTime, Math.min(len * 2, 4 * spb));
    }
    if (song.id === "jingle") for (let b = 0; b < beats; b++) shaker(ctx, nextTime + b * spb + spb / 2);
    nextTime += len;
    beatInSong += beats;
    idx = (idx + 1) % song.notes.length;
    if (idx === 0) beatInSong = 0;
  }
}

function save() {
  try {
    localStorage.setItem("mg_music", JSON.stringify(state));
  } catch { /* storage may be blocked */ }
}

export function savedPreference(): State | null {
  try {
    const s = JSON.parse(localStorage.getItem("mg_music") || "null");
    return s && typeof s.song === "number" ? { playing: !!s.playing, song: Math.min(s.song, SONGS.length - 1) } : null;
  } catch {
    return null;
  }
}

export const music = {
  get: () => state,
  subscribe(fn: (s: State) => void) {
    listeners.add(fn);
    return () => { listeners.delete(fn); };
  },
  /** Must be called from a tap/click (browsers block audio otherwise). */
  async start(song = state.song) {
    try {
      if (!ctx) {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        ctx = new AC();
        setupGraph(ctx);
      }
      if (ctx.state === "suspended") await ctx.resume();
      if (timer) clearInterval(timer);
      state = { playing: true, song };
      idx = 0;
      beatInSong = 0;
      nextTime = ctx.currentTime + 0.08;
      schedule();
      timer = setInterval(schedule, 80);
      save();
      emit();
    } catch {
      state = { ...state, playing: false };
      emit();
    }
  },
  stop() {
    if (timer) clearInterval(timer);
    timer = null;
    if (master && ctx) {
      const t = ctx.currentTime;
      master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(0.0001, t + 0.3);
      const m = master;
      setTimeout(() => { m.gain.value = 0.16; }, 900);
    }
    state = { ...state, playing: false };
    save();
    emit();
  },
  toggle() {
    return state.playing ? music.stop() : music.start();
  },
  next() {
    const n = (state.song + 1) % SONGS.length;
    if (state.playing) music.start(n);
    else { state = { ...state, song: n }; save(); emit(); }
  },
};
