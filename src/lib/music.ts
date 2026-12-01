"use client";
// Background music: plays one licensed MP3 from /public/music.
// To change the song, replace public/music/song.mp3 and edit TRACK below.

export const TRACK = {
  src: "/music/song.mp3",
  title: "Christmas Miracle",
  artist: "Malena Stark feat. Easton",
};

const VOLUME = 0.5;

/** playing: sound is on · armed: waiting for the first tap (browser blocked autoplay) · ready: file found */
export type State = { playing: boolean; armed: boolean; ready: boolean };
let state: State = { playing: false, armed: false, ready: true };
const listeners = new Set<(s: State) => void>();
const set = (s: Partial<State>) => { state = { ...state, ...s }; listeners.forEach((f) => f(state)); };

let audio: HTMLAudioElement | null = null;
function el() {
  if (audio) return audio;
  audio = new Audio(TRACK.src);
  audio.loop = true;
  audio.preload = "auto";
  audio.volume = VOLUME;
  audio.addEventListener("error", () => set({ ready: false, playing: false, armed: false }));
  return audio;
}

function saveMuted(muted: boolean) {
  try { localStorage.setItem("mg_music_muted", muted ? "1" : "0"); } catch { /* storage may be blocked */ }
}
function isMuted() {
  try { return localStorage.getItem("mg_music_muted") === "1"; } catch { return false; }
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

  /** Called when a page opens. Browsers block sound until the visitor touches the page, so if
   *  autoplay is refused the music starts on the very first tap or key press. */
  async autostart() {
    if (isMuted()) return;
    try {
      await el().play();
      set({ playing: true, armed: false });
    } catch {
      if (!state.ready) return;
      disarm();
      set({ armed: true });
      armHandler = () => { disarm(); music.start(); };
      for (const ev of ["pointerdown", "keydown", "touchend"]) window.addEventListener(ev, armHandler, true);
    }
  },

  async start() {
    disarm();
    try {
      await el().play();
      saveMuted(false);
      set({ playing: true, armed: false });
    } catch {
      set({ playing: false });
    }
  },

  stop() {
    disarm();
    audio?.pause();
    saveMuted(true);
    set({ playing: false, armed: false });
  },

  toggle() {
    return state.playing ? music.stop() : music.start();
  },
};
