"use client";
import { useMemo } from "react";
import { TIERS, rng } from "@/lib/layout";

// Realistic layered fir: 8 drooping branch tiers, needle texture, cast shadows,
// warm string lights, bead garlands, skirt and gifts. Drawn in a 100×120 box.

type Palette = { dark: string; mid: string; light: string; needle: string; needleDark?: string; shadow?: number; lights: string[]; snow: boolean; sparkle?: boolean };
const PALETTES: Record<string, Palette> = {
  classic: { dark: "#0c3b24", mid: "#16613a", light: "#2f8a52", needle: "#5fb57a", lights: ["#ffd27a", "#ffb35c", "#fff1c9"], snow: false },
  white: { dark: "#a9bccf", mid: "#dbe6f0", light: "#ffffff", needle: "#ffffff", needleDark: "#7f95ad", shadow: 0.16, lights: ["#ffd27a", "#ffe9b0", "#ffc46b"], snow: false, sparkle: true },
  snowy: { dark: "#123f33", mid: "#1f5e4c", light: "#3f8470", needle: "#9fd2c0", lights: ["#fff6dd", "#cfe8ff", "#ffe3a3"], snow: true },
  pastel: { dark: "#2f6b5c", mid: "#4f8f7c", light: "#7cb7a2", needle: "#c6ead9", lights: ["#ffc2d9", "#fff0a8", "#bde3ff"], snow: false },
  midnight: { dark: "#0d2340", mid: "#173a66", light: "#2a5c96", needle: "#7fb2e8", lights: ["#dff1ff", "#9fd3ff", "#fff3c2"], snow: true },
};

function tierPath(k: number, r: () => number) {
  const { top, bottom, hw } = TIERS[k];
  const h = bottom - top;
  const c = 5 + k; // number of drooping branch tips along the edge
  const base = (u: number) => bottom + 3.2 * Math.sin(Math.PI * u);
  let d = `M50 ${top} Q${50 + hw * 0.35} ${top + h * 0.45} ${50 + hw} ${bottom - 0.4}`;
  const tips: { x: number; y: number }[] = [{ x: 50 + hw, y: bottom - 0.4 }];
  for (let i = 1; i <= c; i++) {
    const u = i / c, um = (i - 0.5) / c;
    const x = 50 + hw - 2 * hw * u;
    const y = i === c ? bottom - 0.4 : base(u) + 0.6 + r() * 0.9;
    const cx = 50 + hw - 2 * hw * um;
    d += ` Q${cx.toFixed(2)} ${(base(um) - 2.2 - r() * 0.8).toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)}`;
    tips.push({ x, y });
  }
  d += ` Q${50 - hw * 0.35} ${top + h * 0.45} 50 ${top}Z`;
  return { d, tips };
}

export function TreeArt({ style = "classic", topper = true }: { style?: string; topper?: boolean }) {
  const p = PALETTES[style] ?? PALETTES.classic;

  const art = useMemo(() => {
    const r = rng(7);
    const tiers = TIERS.map((t, k) => {
      const { d, tips } = tierPath(k, r);
      const h = t.bottom - t.top;
      const needles: string[] = [];
      const n = 16 + k * 7;
      for (let i = 0; i < n; i++) {
        const v = 0.25 + r() * 0.72;
        const u = r() * 2 - 1;
        const x = 50 + u * t.hw * v * 0.9;
        const y = t.top + v * h * 0.9 + 1.6 * (1 - u * u) * v;
        const dx = u * 1.6 + Math.sign(u || 1) * 0.5;
        needles.push(`M${x.toFixed(2)} ${y.toFixed(2)}l${dx.toFixed(2)} 1.5`);
      }
      return { d, tips, light: needles.filter((_, i) => i % 3 !== 0).join(""), dark: needles.filter((_, i) => i % 3 === 0).join("") };
    });
    const bulbs: { x: number; y: number; c: number; delay: number }[] = [];
    TIERS.forEach((t, k) => {
      if (k === 0) return;
      const count = 3 + k;
      for (let i = 0; i < count; i++) {
        const u = -0.85 + (1.7 * (i + 0.5)) / count + (r() - 0.5) * 0.1;
        const dpt = 0.6 + r() * 0.12;
        bulbs.push({
          x: 50 + u * t.hw * dpt * 0.92,
          y: t.top + (t.bottom - t.top) * dpt + 3 * dpt * (1 - u * u),
          c: (i + k) % 3,
          delay: +(r() * 2.4).toFixed(2),
        });
      }
    });
    const beads = [2, 4, 6].map((k) => {
      const t = TIERS[k];
      const y = t.top + (t.bottom - t.top) * 0.38;
      const w = t.hw * 0.38;
      return `M${50 - w} ${y} Q${50 - w / 2} ${y + 3} 50 ${y + 1.2} Q${50 + w / 2} ${y + 3} ${50 + w} ${y}`;
    });
    return { tiers, bulbs, beads };
  }, []);

  return (
    <svg viewBox="0 0 100 120" className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="tr-h" x1="0" x2="1">
          <stop offset="0" stopColor={p.dark} />
          <stop offset=".55" stopColor={p.mid} />
          <stop offset="1" stopColor={p.light} />
        </linearGradient>
        <linearGradient id="tr-v" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".16" />
          <stop offset=".55" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".22" />
        </linearGradient>
        <linearGradient id="tr-trunk" x1="0" x2="1">
          <stop offset="0" stopColor="#3b2417" />
          <stop offset=".6" stopColor="#6e4429" />
          <stop offset="1" stopColor="#4a2d1c" />
        </linearGradient>
        <radialGradient id="tr-aura" cx=".5" cy=".55" r=".5">
          <stop offset="0" stopColor={p.lights[0]} stopOpacity=".35" />
          <stop offset="1" stopColor={p.lights[0]} stopOpacity="0" />
        </radialGradient>
        {p.lights.map((c, i) => (
          <radialGradient key={i} id={`tr-glow${i}`}>
            <stop offset="0" stopColor={c} stopOpacity=".95" />
            <stop offset=".35" stopColor={c} stopOpacity=".45" />
            <stop offset="1" stopColor={c} stopOpacity="0" />
          </radialGradient>
        ))}
        <linearGradient id="tr-skirt" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b3122e" />
          <stop offset="1" stopColor="#6d0a1b" />
        </linearGradient>
      </defs>

      {/* warm aura behind the tree */}
      <ellipse cx="50" cy="62" rx="56" ry="62" fill="url(#tr-aura)" />
      <ellipse cx="50" cy="114" rx="40" ry="5" fill="#000" opacity=".3" />

      {/* skirt + trunk */}
      <rect x="46.5" y="96" width="7" height="14" rx="1" fill="url(#tr-trunk)" />
      <ellipse cx="50" cy="111" rx="27" ry="5.5" fill="url(#tr-skirt)" />
      <ellipse cx="50" cy="111" rx="27" ry="5.5" fill="none" stroke="#f2c94c" strokeWidth=".7" strokeDasharray=".1 1.6" strokeLinecap="round" />

      {/* tiers: bottom first so upper tiers overlap and cast shadows */}
      {[...art.tiers].map((t, k) => ({ t, k })).reverse().map(({ t, k }) => (
        <g key={k}>
          <path d={t.d} fill={p.needleDark ?? "#000"} opacity={p.shadow ?? 0.3} transform="translate(0 2.6)" />
          <path d={t.d} fill="url(#tr-h)" />
          <path d={t.d} fill="url(#tr-v)" />
          <path d={t.light} stroke={p.needle} strokeWidth=".42" strokeLinecap="round" opacity=".55" />
          <path d={t.dark} stroke={p.needleDark ?? "#06180f"} strokeWidth=".42" strokeLinecap="round" opacity={p.needleDark ? 0.55 : 0.4} />
          {p.snow &&
            t.tips.map((s, i) => (
              <ellipse key={i} cx={s.x} cy={s.y - 1.3} rx={1.5 + (i % 3) * 0.4} ry=".75" fill="#fff" opacity=".93" />
            ))}
        </g>
      ))}

      {/* frost sparkles on the white tree */}
      {p.sparkle &&
        art.tiers.flatMap((t, k) => t.tips.filter((_, i) => (i + k) % 2 === 0)).map((s, i) => (
          <path key={i} className="twinkle" style={{ animationDelay: `${(i * 0.29) % 2.2}s` }} d={`M${s.x} ${s.y - 2.8}l.35 1 1 .35-1 .35-.35 1-.35-1-1-.35 1-.35z`} fill="#fff" />
        ))}

      {/* bead garlands */}
      {art.beads.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="#f2c94c" strokeWidth="1" strokeDasharray=".05 1.25" strokeLinecap="round" opacity=".9" />
      ))}

      {/* string lights */}
      {art.bulbs.map((b, i) => (
        <g key={i} className="twinkle" style={{ animationDelay: `${b.delay}s` }}>
          <circle cx={b.x} cy={b.y} r="2.6" fill={`url(#tr-glow${b.c})`} />
          <circle cx={b.x} cy={b.y} r=".6" fill="#fffbea" />
        </g>
      ))}

      {topper && (
        <g className="fx-glow" style={{ ["--glow" as string]: "#ffe28a" }}>
          <path d="M50 0.2l1.3 2.6 2.9.4-2.1 2 .5 2.9L50 6.8l-2.6 1.3.5-2.9-2.1-2 2.9-.4z" fill="#ffd54a" stroke="#fff3c4" strokeWidth=".3" />
        </g>
      )}

      {/* gifts */}
      <Gift x={13} y={109} w={10} h={8.5} c="#c62839" r="#f2c94c" />
      <Gift x={21.5} y={112} w={7} h={6} c="#1f6f8b" r="#f4f1de" />
      <Gift x={72} y={111} w={8} h={7} c="#6a3fa0" r="#ffd166" />
      <Gift x={79} y={108} w={8} h={10} c="#e9b949" r="#b3122e" />
    </svg>
  );
}

function Gift({ x, y, w, h, c, r }: { x: number; y: number; w: number; h: number; c: string; r: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx=".6" fill={c} />
      <rect x={x} y={y} width={w} height={h} rx=".6" fill="url(#tr-v)" />
      <rect x={x + w / 2 - 0.9} y={y} width="1.8" height={h} fill={r} />
      <rect x={x} y={y + h * 0.3} width={w} height="1.6" fill={r} />
      <path d={`M${x + w / 2} ${y} q-3 -3 -3.2 -.4 q.4 1.4 3.2 .4 q3 -3 3.2 -.4 q-.4 1.4 -3.2 .4`} fill={r} />
    </g>
  );
}

export function Snow({ count = 40 }: { count?: number }) {
  const flakes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: (i * 37) % 100,
        size: 2 + ((i * 7) % 5),
        dur: 7 + ((i * 13) % 9),
        delay: -((i * 1.7) % 12),
        drift: ((i % 5) - 2) * 18,
        op: 0.35 + ((i * 3) % 6) / 10,
      })),
    [count]
  );
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {flakes.map((f, i) => (
        <span
          key={i}
          className="snowflake-fall"
          style={{
            left: `${f.left}%`,
            width: f.size,
            height: f.size,
            opacity: f.op,
            animationDuration: `${f.dur}s`,
            animationDelay: `${f.delay}s`,
            ["--drift" as string]: `${f.drift}px`,
          }}
        />
      ))}
    </div>
  );
}
