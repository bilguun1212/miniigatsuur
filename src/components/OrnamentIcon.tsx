"use client";
import { useId } from "react";
import type { Ornament } from "@/lib/catalog";

/** Hand-drawn SVG ornaments (40×44 box, hook at top). One component, 20 shapes, many colourways. */
export function OrnamentIcon({ o, size = 40, still = false, fill = false }: { o: Ornament; size?: number; still?: boolean; fill?: boolean }) {
  const uid = useId().replace(/:/g, "");
  const [c1, c2] = o.colors;
  const g = `g${uid}`;
  const fx = still ? "" : { swing: "fx-swing", pulse: "fx-pulse", glow: "fx-glow", sparkle: "fx-sparkle", none: "" }[o.effect];

  return (
    <svg
      viewBox="0 0 40 44"
      width={fill ? "100%" : size}
      height={fill ? undefined : size * 1.1}
      className={`block ${fx}`}
      style={{ ["--glow" as string]: c1, overflow: "visible" }}
      aria-hidden
    >
      <defs>
        <radialGradient id={g} cx="35%" cy="35%" r="75%">
          <stop offset="0" stopColor="#fff" stopOpacity=".85" />
          <stop offset=".25" stopColor={c1} />
          <stop offset="1" stopColor={shade(c1)} />
        </radialGradient>
      </defs>
      {o.shape !== "star" && o.shape !== "snowflake" && o.shape !== "firework" && (
        <g>
          <circle cx="20" cy="3" r="2.4" fill="none" stroke="#c9a227" strokeWidth="1.3" />
          <rect x="16.5" y="5" width="7" height="4.5" rx="1" fill="#c9a227" />
        </g>
      )}
      <Shape shape={o.shape} c1={c1} c2={c2} grad={`url(#${g})`} />
      {GLOSS[o.shape] && (() => {
        const [x, y, rx, ry, rot] = GLOSS[o.shape]!;
        return (
          <g pointerEvents="none">
            <ellipse cx={x} cy={y} rx={rx} ry={ry} transform={`rotate(${rot} ${x} ${y})`} fill="#fff" opacity=".7" />
            <circle cx={x - rx * 0.2} cy={y - ry * 0.1} r=".9" fill="#fff" className={still ? "" : "glint"} />
          </g>
        );
      })()}
      {o.effect === "sparkle" && (
        <g fill="#fff">
          <path className="spark" d="M34 10l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" />
          <path className="spark" style={{ animationDelay: ".7s" }} d="M6 30l.8 2.2 2.2.8-2.2.8L6 36l-.8-2.2L3 33l2.2-.8z" />
        </g>
      )}
    </svg>
  );
}

// specular highlight per shape: [cx, cy, rx, ry, rotation]
const GLOSS: Partial<Record<Ornament["shape"], [number, number, number, number, number]>> = {
  ball: [14, 19, 4.6, 2.4, -35], coin: [14, 19, 4, 2.1, -35], orb: [14, 18, 4, 2.1, -30], globe: [14.5, 15, 3.4, 1.9, -30],
  heart: [13, 19.5, 3.2, 1.7, -40], bell: [15, 19, 1.5, 4.6, 14], lantern: [13.5, 23, 1.5, 6, 0], moon: [17, 19, 1.4, 4, 18],
  sun: [17, 22, 2.6, 1.4, -30], gift: [10.5, 22, 1.2, 4.5, 0], crown: [11, 27, 1.2, 3.5, 0], star: [16, 13, 2.4, 1.3, -30],
};

function shade(hex: string, k = 0.62) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * k), gg = Math.round(((n >> 8) & 255) * k), b = Math.round((n & 255) * k);
  return `rgb(${r},${gg},${b})`;
}

function Shape({ shape, c1, c2, grad }: { shape: Ornament["shape"]; c1: string; c2: string; grad: string }) {
  const ink = "#24324a";
  switch (shape) {
    case "ball":
      return (
        <g>
          <circle cx="20" cy="25" r="14" fill={grad} />
          <path d="M6.5 23 Q20 29 33.5 23" stroke={c2} strokeWidth="2.6" fill="none" />
          <path d="M7.5 29 Q20 35 32.5 29" stroke={c2} strokeWidth="1.4" fill="none" opacity=".8" />
        </g>
      );
    case "star":
      return <path d="M20 2l5.3 11 12 1.6-8.8 8.3 2.2 12L20 29.2 9.3 34.9l2.2-12L2.7 14.6l12-1.6z" fill={grad} stroke={c2} strokeWidth="1.2" />;
    case "heart":
      return <path d="M20 40C5 29 4 16 12 13.5c4-1.2 6.6.8 8 3.5 1.4-2.7 4-4.7 8-3.5 8 2.5 7 15.5-8 26.5z" fill={grad} stroke={c2} strokeWidth="1" />;
    case "gift":
      return (
        <g>
          <rect x="7" y="16" width="26" height="23" rx="2.5" fill={grad} />
          <rect x="17.5" y="16" width="5" height="23" fill={c2} />
          <rect x="7" y="23" width="26" height="4.5" fill={c2} />
          <ellipse cx="15" cy="13" rx="5" ry="3" fill="none" stroke={c2} strokeWidth="2.4" />
          <ellipse cx="25" cy="13" rx="5" ry="3" fill="none" stroke={c2} strokeWidth="2.4" />
        </g>
      );
    case "bell":
      return (
        <g>
          <path d="M20 10c-8 0-9.5 9-10 18l-3.5 6h27L30 28c-.5-9-2-18-10-18z" fill={grad} />
          <rect x="6" y="33" width="28" height="3" rx="1.5" fill={c2} />
          <circle cx="20" cy="38.5" r="3" fill={c2} />
        </g>
      );
    case "snowflake":
      return (
        <g stroke={c1} strokeWidth="2.6" strokeLinecap="round" fill="none">
          {[0, 60, 120].map((a) => (
            <g key={a} transform={`rotate(${a} 20 22)`}>
              <path d="M20 5v34M20 10l-4-4M20 10l4-4M20 34l-4 4M20 34l4 4" />
            </g>
          ))}
          <circle cx="20" cy="22" r="3.5" fill={c2} stroke="none" />
        </g>
      );
    case "candy":
      return (
        <g fill="none" strokeLinecap="round">
          <path d="M25 41V17a6.5 6.5 0 0 0-13 0" stroke={c1} strokeWidth="6" />
          <path d="M25 41V17a6.5 6.5 0 0 0-13 0" stroke={c2} strokeWidth="6" strokeDasharray="3.5 4" />
        </g>
      );
    case "coin":
      return (
        <g>
          <circle cx="20" cy="25" r="14" fill={grad} />
          <circle cx="20" cy="25" r="10.5" fill="none" stroke={c2} strokeWidth="1.5" />
          <rect x="16.5" y="21.5" width="7" height="7" fill={c2} />
          {[0, 90, 180, 270].map((a) => (
            <circle key={a} cx="20" cy="17" r="1.2" fill={c2} transform={`rotate(${a} 20 25)`} />
          ))}
        </g>
      );
    case "lantern":
      return (
        <g>
          <rect x="11" y="11" width="18" height="4" rx="1.5" fill={c2} />
          <rect x="9" y="14" width="22" height="22" rx="9" fill={grad} />
          <path d="M15 15v20M20 14v22M25 15v20" stroke={c2} strokeWidth="1" opacity=".7" />
          <rect x="11" y="35" width="18" height="4" rx="1.5" fill={c2} />
          <path d="M20 39v4" stroke={c2} strokeWidth="1.6" />
        </g>
      );
    case "crown":
      return (
        <g>
          <path d="M5 34l-1-20 9 8 7-12 7 12 9-8-1 20z" fill={grad} stroke={shade(c1, 0.5)} strokeWidth=".8" />
          <rect x="5" y="32" width="30" height="6" rx="1.5" fill={c1} stroke={shade(c1, 0.5)} strokeWidth=".8" />
          <circle cx="20" cy="27" r="2.6" fill={c2} />
          <circle cx="12" cy="29" r="1.8" fill={c2} />
          <circle cx="28" cy="29" r="1.8" fill={c2} />
        </g>
      );
    case "snowman":
      return (
        <g>
          <circle cx="20" cy="32" r="9.5" fill={c1} stroke="#c9d6e3" />
          <circle cx="20" cy="17" r="7" fill={c1} stroke="#c9d6e3" />
          <path d="M12 23h16v3.2H12z" fill={c2} />
          <path d="M25 25l3 6" stroke={c2} strokeWidth="3" strokeLinecap="round" />
          <g className="blink"><circle cx="17.5" cy="16" r="1" fill={ink} /><circle cx="22.5" cy="16" r="1" fill={ink} /></g>
          <path d="M20 18l4 1.2-4 .8z" fill="#f08a24" />
          <path d="M17.6 19.6q2.4 1.6 4.8 0" stroke={ink} strokeWidth=".7" fill="none" strokeLinecap="round" />
          <circle cx="20" cy="31" r="1" fill={ink} />
          <circle cx="20" cy="35" r="1" fill={ink} />
        </g>
      );
    case "globe":
      return (
        <g>
          <circle cx="20" cy="22" r="13" fill={c1} opacity=".9" />
          <path d="M9 27q11-6 22 0v3a13 13 0 0 1-22 0z" fill="#fff" />
          <path d="M20 17l4 8h-8z" fill="#2d9d63" />
          {[[14, 15], [25, 13], [28, 21], [12, 22], [20, 11]].map(([x, y]) => (
            <circle key={`${x}${y}`} className="spark" cx={x} cy={y} r=".9" fill="#fff" />
          ))}
          <ellipse cx="15" cy="15" rx="3.5" ry="2" fill="#fff" opacity=".55" />
          <path d="M9 34h22l-2 6H11z" fill={c2} />
        </g>
      );
    case "orb":
      return (
        <g>
          <circle cx="20" cy="25" r="14" fill={c2} />
          <path d="M7 26c6-8 12 4 26-5" stroke={c1} strokeWidth="5" fill="none" opacity=".85" strokeLinecap="round" />
          <path d="M8 31c8-4 14 2 24-3" stroke="#9ef0ff" strokeWidth="2.5" fill="none" opacity=".7" strokeLinecap="round" />
          <circle cx="20" cy="25" r="14" fill="none" stroke="#fff" strokeOpacity=".5" />
          <ellipse cx="14" cy="17" rx="4" ry="2.2" fill="#fff" opacity=".5" />
        </g>
      );
    case "wing":
      return (
        <g>
          <path d="M20 12c-10 2-16 12-15 26 4-4 7-5 10-5-1 2-1 4 0 6 2-2 4-3 5-3z" fill={c1} stroke={c2} strokeWidth="1.2" />
          <path d="M20 12c10 2 16 12 15 26-4-4-7-5-10-5 1 2 1 4 0 6-2-2-4-3-5-3z" fill={c1} stroke={c2} strokeWidth="1.2" />
          <circle cx="20" cy="22" r="3" fill={c2} />
        </g>
      );
    case "bear":
      return (
        <g>
          <circle cx="11" cy="15" r="5" fill={c1} />
          <circle cx="29" cy="15" r="5" fill={c1} />
          <circle cx="11" cy="15" r="2.4" fill={c2} />
          <circle cx="29" cy="15" r="2.4" fill={c2} />
          <circle cx="20" cy="25" r="13" fill={c1} />
          <ellipse cx="20" cy="30" rx="6.5" ry="5" fill={c2} />
          <ellipse cx="20" cy="28" rx="2.4" ry="1.7" fill={ink} />
          <path d="M17.5 31q2.5 2 5 0" stroke={ink} strokeWidth=".8" fill="none" strokeLinecap="round" />
          <circle cx="11.5" cy="27" r="1.8" fill="#ff8fab" opacity=".5" /><circle cx="28.5" cy="27" r="1.8" fill="#ff8fab" opacity=".5" />
          <g className="blink"><circle cx="15" cy="22" r="1.4" fill={ink} /><circle cx="25" cy="22" r="1.4" fill={ink} /></g>
        </g>
      );
    case "deer":
      return (
        <g>
          <path d="M14 15c-3-3-4-7-3-10M12 9l-4-2M26 15c3-3 4-7 3-10M28 9l4-2" stroke="#7a4a2a" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <ellipse cx="9.5" cy="18" rx="4" ry="2.2" fill={c1} transform="rotate(-25 9.5 18)" />
          <ellipse cx="30.5" cy="18" rx="4" ry="2.2" fill={c1} transform="rotate(25 30.5 18)" />
          <path d="M20 13c7 0 10 6 9 13-1 6-5 12-9 12s-8-6-9-12c-1-7 2-13 9-13z" fill={c1} />
          <g className="blink"><circle cx="16" cy="22" r="1.4" fill={ink} /><circle cx="24" cy="22" r="1.4" fill={ink} /></g>
          <circle cx="13" cy="27" r="1.6" fill="#ff8fab" opacity=".55" /><circle cx="27" cy="27" r="1.6" fill="#ff8fab" opacity=".55" />
          <circle cx="20" cy="34" r="3.4" fill={c2} />
        </g>
      );
    case "firework":
      return (
        <g strokeLinecap="round" strokeWidth="2.2">
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d="M20 13v-8" stroke={i % 2 ? c2 : c1} transform={`rotate(${i * 30} 20 22)`} className="spark" style={{ animationDelay: `${(i % 4) * 0.25}s` }} />
          ))}
          <circle cx="20" cy="22" r="4" fill={c2} stroke="none" />
        </g>
      );
    case "ulzii":
      return (
        <g fill="none" strokeWidth="2.4" strokeLinejoin="round">
          <rect x="12" y="15" width="16" height="16" transform="rotate(45 20 23)" stroke={c1} />
          <rect x="15.5" y="18.5" width="9" height="9" transform="rotate(45 20 23)" stroke={c2} />
          {[[20, 10.5], [32.5, 23], [20, 35.5], [7.5, 23]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="3.2" stroke={c1} />
          ))}
        </g>
      );
    case "moon":
      return (
        <g>
          <path d="M27 11a14 14 0 1 0 0 28 11.5 11.5 0 1 1 0-28z" fill={grad} stroke={c2} strokeWidth="1" />
          <circle cx="30" cy="20" r="1.2" fill="#fff" className="spark" />
        </g>
      );
    case "sun":
      return (
        <g>
          {Array.from({ length: 8 }, (_, i) => (
            <path key={i} d="M20 9.5l2.5 4.5h-5z" fill={c2} transform={`rotate(${i * 45} 20 25)`} />
          ))}
          <circle cx="20" cy="25" r="9.5" fill={grad} />
        </g>
      );
  }
}
