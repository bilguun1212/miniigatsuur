"use client";
import { useMemo } from "react";
import { rng } from "@/lib/layout";

// Full illustrated backdrops (500×600, floor/horizon around y≈440 so the tree stands on it).

export function Scene({ id }: { id: string }) {
  const S = SCENES[id] ?? SCENES.winter;
  return (
    <svg viewBox="0 0 500 600" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
      <S />
    </svg>
  );
}

function Stars({ n = 70, maxY = 330, seed = 3 }: { n?: number; maxY?: number; seed?: number }) {
  const stars = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: n }, () => ({ x: r() * 500, y: r() * maxY, s: 0.5 + r() * 1.4, d: +(r() * 3).toFixed(2) }));
  }, [n, maxY, seed]);
  return (
    <g fill="#fff">
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.s} className="twinkle" style={{ animationDelay: `${s.d}s` }} />
      ))}
    </g>
  );
}

function Pines({ y, n, h, color, seed }: { y: number; n: number; h: number; color: string; seed: number }) {
  const trees = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: n }, (_, i) => ({ x: (i / n) * 520 - 10 + r() * 20, s: 0.6 + r() * 0.7 }));
  }, [n, seed]);
  return (
    <g fill={color}>
      {trees.map((t, i) => (
        <path key={i} d={`M${t.x} ${y - h * t.s} l${-h * 0.32 * t.s} ${h * t.s} h${h * 0.64 * t.s}z`} />
      ))}
    </g>
  );
}

/** Mongolian ger with a warm door. */
function Ger({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="0" cy="2" rx="62" ry="7" fill="#0b1830" opacity=".25" />
      <path d="M-55 0v-34q55-12 110 0V0z" fill="#f4efe6" />
      <path d="M-55 -34q55-12 110 0l-12-22q-43-14-86 0z" fill="#fbfaf7" />
      <path d="M-58 -33q58-13 116 0" stroke="#c0392b" strokeWidth="3" fill="none" />
      <path d="M-55 -12q55-8 110 0" stroke="#c0392b" strokeWidth="2" fill="none" />
      <rect x="-11" y="-28" width="22" height="28" rx="2" fill="#e67e22" />
      <rect x="-8" y="-25" width="16" height="25" fill="#ffcf6e" />
      <ellipse cx="0" cy="6" rx="26" ry="5" fill="#ffd27a" opacity=".35" />
      <rect x="-3" y="-66" width="6" height="12" fill="#6b4a33" />
      <path d="M0 -70q8-14 0-26q-8-12 2-24" stroke="#dfe7f2" strokeWidth="5" fill="none" opacity=".45" strokeLinecap="round" />
    </g>
  );
}

function Winter() {
  return (
    <>
      <defs>
        <linearGradient id="sc-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#071530" />
          <stop offset=".55" stopColor="#173f6e" />
          <stop offset="1" stopColor="#5f8fbf" />
        </linearGradient>
        <radialGradient id="sc-moon"><stop offset=".35" stopColor="#fffbe8" /><stop offset=".5" stopColor="#fff3c4" stopOpacity=".5" /><stop offset="1" stopColor="#fff3c4" stopOpacity="0" /></radialGradient>
        <linearGradient id="sc-snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#eef5fb" /><stop offset="1" stopColor="#bcd0e6" /></linearGradient>
      </defs>
      <rect width="500" height="600" fill="url(#sc-sky)" />
      <Stars />
      <circle cx="405" cy="95" r="70" fill="url(#sc-moon)" />
      <circle cx="405" cy="95" r="24" fill="#fffbe8" />
      <path d="M0 360 L70 300 L130 340 L210 270 L300 345 L380 290 L500 350 V460 H0Z" fill="#9db7d6" opacity=".55" />
      <path d="M0 400 Q120 360 250 395 T500 385 V470 H0Z" fill="#c9d9ea" />
      <Pines y={420} n={18} h={60} color="#2c4f6e" seed={11} />
      <path d="M0 430 Q160 405 300 428 T500 422 V600 H0Z" fill="url(#sc-snow)" />
      <Ger x={70} y={470} s={0.8} />
      <path d="M0 520 Q250 500 500 525" stroke="#fff" strokeWidth="2" opacity=".6" fill="none" />
    </>
  );
}

function Room({ wall, wallDark, floor, floorDark }: { wall: string; wallDark: string; floor: string; floorDark: string }) {
  return (
    <>
      <defs>
        <linearGradient id="sc-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={wallDark} /><stop offset="1" stopColor={wall} /></linearGradient>
        <linearGradient id="sc-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={floor} /><stop offset="1" stopColor={floorDark} /></linearGradient>
      </defs>
      <rect width="500" height="440" fill="url(#sc-wall)" />
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x={i * 50} y="0" width="1.5" height="440" fill="#000" opacity=".08" />
      ))}
      <rect y="420" width="500" height="20" fill={wallDark} />
      <rect y="440" width="500" height="160" fill="url(#sc-floor)" />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d={`M${-200 + i * 110} 600 L${150 + i * 30} 440`} stroke="#000" strokeWidth="1.5" opacity=".12" />
      ))}
    </>
  );
}

function Window() {
  return (
    <>
      <Room wall="#8a5a44" wallDark="#5a3528" floor="#8b5a3c" floorDark="#4e2f1e" />
      <defs>
        <linearGradient id="sc-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0a1c3c" /><stop offset="1" stopColor="#4c77a8" /></linearGradient>
        <linearGradient id="sc-curtain" x1="0" x2="1"><stop offset="0" stopColor="#7a0f22" /><stop offset=".5" stopColor="#b3122e" /><stop offset="1" stopColor="#6d0a1b" /></linearGradient>
      </defs>
      <rect x="95" y="50" width="310" height="300" rx="8" fill="url(#sc-night)" />
      <svg x="95" y="50" width="310" height="300" viewBox="0 0 310 300">
        <Stars n={40} maxY={180} seed={5} />
        <circle cx="240" cy="60" r="18" fill="#fffbe8" />
        <path d="M0 230 Q80 200 160 225 T310 215 V300 H0Z" fill="#dfeaf5" />
        <Pines y={240} n={9} h={50} color="#24496b" seed={4} />
      </svg>
      <g fill="none" stroke="#f6efe4" strokeWidth="12">
        <rect x="95" y="50" width="310" height="300" rx="8" />
        <path d="M250 50v300M95 200h310" strokeWidth="8" />
      </g>
      <rect x="80" y="345" width="340" height="14" rx="3" fill="#f6efe4" />
      <path d="M55 30 Q85 200 70 440 H20 V30Z" fill="url(#sc-curtain)" />
      <path d="M445 30 Q415 200 430 440 H480 V30Z" fill="url(#sc-curtain)" />
      <rect x="20" y="22" width="460" height="12" rx="6" fill="#c9a227" />
      <ellipse cx="250" cy="530" rx="210" ry="45" fill="#7d1d2c" opacity=".55" />
      <ellipse cx="250" cy="530" rx="190" ry="38" fill="none" stroke="#f2c94c" strokeWidth="3" strokeDasharray="2 8" opacity=".6" />
    </>
  );
}

function Fireplace() {
  return (
    <>
      <Room wall="#6b2f26" wallDark="#3d1913" floor="#6e4429" floorDark="#33200f" />
      <defs>
        <pattern id="sc-brick" width="40" height="20" patternUnits="userSpaceOnUse">
          <rect width="40" height="20" fill="#7a2e22" />
          <path d="M0 19.5h40M20 0v10M0 10h40M0 10v10M40 10v10" stroke="#4a1a12" strokeWidth="1.5" />
        </pattern>
        <radialGradient id="sc-fire" cx=".5" cy="1" r="1"><stop offset="0" stopColor="#ffdf7e" /><stop offset=".4" stopColor="#ff8a1f" /><stop offset="1" stopColor="#ff4500" stopOpacity="0" /></radialGradient>
        <radialGradient id="sc-warm" cx=".85" cy=".75" r=".8"><stop offset="0" stopColor="#ff9f1c" stopOpacity=".45" /><stop offset="1" stopColor="#ff9f1c" stopOpacity="0" /></radialGradient>
      </defs>
      <rect x="350" y="200" width="150" height="240" fill="url(#sc-brick)" />
      <rect x="340" y="188" width="170" height="18" rx="3" fill="#3a2418" />
      <path d="M380 440 V300 Q425 260 470 300 V440Z" fill="#1a0c08" />
      <g className="flicker">
        <path d="M390 440 Q395 380 415 350 Q420 395 430 330 Q445 390 455 360 Q462 400 460 440Z" fill="url(#sc-fire)" />
      </g>
      <rect x="388" y="425" width="76" height="10" rx="4" fill="#4a2c1a" />
      {[370, 420, 470].map((x, i) => (
        <g key={x} transform={`translate(${x} 206)`}>
          <path d="M-8 0v34q0 8 8 8h10q6 0 6-6v-6h-12V0z" fill={["#c62839", "#f4f1de", "#2a7a4b"][i]} />
          <rect x="-10" y="-2" width="20" height="9" rx="2" fill="#fff" />
        </g>
      ))}
      <rect x="30" y="80" width="130" height="160" rx="6" fill="#0d2240" />
      <path d="M30 210 Q95 190 160 210 V240 H30Z" fill="#dfeaf5" />
      <g fill="none" stroke="#e9dcc7" strokeWidth="8"><rect x="30" y="80" width="130" height="160" rx="6" /><path d="M95 80v160M30 160h130" strokeWidth="5" /></g>
      <rect width="500" height="600" fill="url(#sc-warm)" />
    </>
  );
}

function MusicRoom() {
  const bokeh = useMemo(() => {
    const r = rng(21);
    return Array.from({ length: 26 }, () => ({ x: r() * 500, y: r() * 400, s: 8 + r() * 26, c: ["#ffb3d1", "#ffd166", "#c8a2ff", "#fff"][Math.floor(r() * 4)], d: +(r() * 3).toFixed(2) }));
  }, []);
  return (
    <>
      <defs>
        <linearGradient id="sc-plum" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1e0b33" /><stop offset=".7" stopColor="#5b2a6e" /><stop offset="1" stopColor="#8a3f7a" /></linearGradient>
        <linearGradient id="sc-satin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e9c6d8" /><stop offset="1" stopColor="#a86a8e" /></linearGradient>
        <filter id="sc-blur"><feGaussianBlur stdDeviation="3" /></filter>
      </defs>
      <rect width="500" height="600" fill="url(#sc-plum)" />
      <g filter="url(#sc-blur)">
        {bokeh.map((b, i) => (
          <circle key={i} cx={b.x} cy={b.y} r={b.s} fill={b.c} opacity=".28" className="twinkle" style={{ animationDelay: `${b.d}s` }} />
        ))}
      </g>
      {[[70, 130], [420, 90], [110, 300], [400, 260], [250, 60]].map(([x, y], i) => (
        <text key={i} x={x} y={y} fontSize={34 - i * 3} fill="#ffe1f0" opacity=".7" className="floaty" style={{ animationDelay: `${i * 0.8}s` }}>
          {i % 2 ? "♫" : "♪"}
        </text>
      ))}
      <path d="M0 440 Q250 420 500 440 V600 H0Z" fill="url(#sc-satin)" />
      <path d="M0 440 Q250 420 500 440" stroke="#ffd166" strokeWidth="3" fill="none" opacity=".7" />
    </>
  );
}

function Golden() {
  const bokeh = useMemo(() => {
    const r = rng(33);
    return Array.from({ length: 30 }, () => ({ x: r() * 500, y: r() * 420, s: 6 + r() * 22, d: +(r() * 3).toFixed(2) }));
  }, []);
  return (
    <>
      <defs>
        <radialGradient id="sc-lux" cx=".5" cy=".4" r=".8"><stop offset="0" stopColor="#4a3510" /><stop offset="1" stopColor="#120c03" /></radialGradient>
        <linearGradient id="sc-marble" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f5efe2" /><stop offset="1" stopColor="#cbbf9f" /></linearGradient>
        <linearGradient id="sc-gold" x1="0" x2="1"><stop offset="0" stopColor="#9c7a1e" /><stop offset=".5" stopColor="#ffe08a" /><stop offset="1" stopColor="#9c7a1e" /></linearGradient>
        <filter id="sc-blur2"><feGaussianBlur stdDeviation="2.5" /></filter>
      </defs>
      <rect width="500" height="600" fill="url(#sc-lux)" />
      <g filter="url(#sc-blur2)">
        {bokeh.map((b, i) => (
          <circle key={i} cx={b.x} cy={b.y} r={b.s} fill="#ffd27a" opacity=".22" className="twinkle" style={{ animationDelay: `${b.d}s` }} />
        ))}
      </g>
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${i * 125} 0 Q${i * 125 + 62} 70 ${i * 125 + 125} 0`} fill="none" stroke="url(#sc-gold)" strokeWidth="6" />
      ))}
      {[62, 187, 312, 437].map((x) => (
        <circle key={x} cx={x} cy="36" r="6" fill="#ffe08a" />
      ))}
      <rect y="440" width="500" height="160" fill="url(#sc-marble)" />
      <path d="M40 470q60 30 140 10t180 30M100 560q90-40 200-10t160-20" stroke="#a89c80" strokeWidth="1.5" fill="none" opacity=".5" />
      <rect y="436" width="500" height="6" fill="url(#sc-gold)" />
    </>
  );
}

function Aurora() {
  return (
    <>
      <defs>
        <linearGradient id="sc-asky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#020b18" /><stop offset=".6" stopColor="#0a2a3a" /><stop offset="1" stopColor="#1d4a5c" /></linearGradient>
        <linearGradient id="sc-a1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7b2cbf" stopOpacity="0" /><stop offset=".5" stopColor="#3ddc97" stopOpacity=".75" /><stop offset="1" stopColor="#3ddc97" stopOpacity="0" /></linearGradient>
        <linearGradient id="sc-a2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c77dff" stopOpacity="0" /><stop offset=".5" stopColor="#c77dff" stopOpacity=".55" /><stop offset="1" stopColor="#3ddc97" stopOpacity="0" /></linearGradient>
        <filter id="sc-ablur"><feGaussianBlur stdDeviation="10" /></filter>
      </defs>
      <rect width="500" height="600" fill="url(#sc-asky)" />
      <Stars n={90} seed={9} />
      <g filter="url(#sc-ablur)">
        <path className="aurora" d="M-60 120 Q80 40 200 130 T460 90 T620 140 V260 Q460 210 300 250 T-60 240Z" fill="url(#sc-a1)" />
        <path className="aurora slow" d="M-60 60 Q120 140 260 60 T620 80 V170 Q420 220 260 150 T-60 170Z" fill="url(#sc-a2)" />
      </g>
      <path d="M0 380 L60 330 L120 360 L190 300 L260 360 L340 310 L420 350 L500 320 V450 H0Z" fill="#0b2333" />
      <path d="M0 410 L80 380 L170 405 L260 375 L360 400 L500 380 V460 H0Z" fill="#163a4c" />
      <path d="M0 435 Q250 415 500 440 V600 H0Z" fill="#e6f1f7" />
      <path d="M0 435 Q250 415 500 440 V470 Q250 450 0 465Z" fill="#9fc8d8" opacity=".5" />
      <Ger x={420} y={470} s={0.7} />
    </>
  );
}

const SCENES: Record<string, () => React.ReactElement> = {
  winter: Winter,
  window: Window,
  fireplace: Fireplace,
  musicbox: MusicRoom,
  golden: Golden,
  aurora: Aurora,
};
