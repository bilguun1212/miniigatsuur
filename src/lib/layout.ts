// Geometry shared by the tree drawing and the automatic ornament layout.
// Tree box = 100 × 120 units. Ornament positions are returned as % of that box.

export interface Tier { top: number; bottom: number; hw: number }

export const TIER_COUNT = 8;
export const TIERS: Tier[] = Array.from({ length: TIER_COUNT }, (_, k) => {
  const t = k / (TIER_COUNT - 1);
  const top = 4 + k * 10.6;
  return { top, bottom: top + 15 + k * 1.3, hw: 7 + t * 36 };
});

/** Deterministic PRNG so server and client draw the same tree. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Single-ornament slots spread over the branches. Positions are fixed and ordered so the
// first ornaments land evenly over the whole tree, later ones fill the gaps.
const SLOTS: { x: number; y: number }[] = (() => {
  const pts: { x: number; y: number }[] = [];
  TIERS.forEach((t, k) => {
    if (k === 0) return;
    const h = t.bottom - t.top;
    (k === TIERS.length - 1 ? [0.64, 0.32] : [0.82, 0.42]).forEach((d, row) => {
      if (row === 1 && k < 3) return;
      const half = t.hw * d * 0.88;
      const n = Math.max(2, Math.floor((half * 2) / 10.5)) - row; // inner row sits between outer ones
      for (let i = 0; i < n; i++) {
        const uu = -1 + (2 * i + 1) / n;
        const x = 50 + uu * half;
        const y = t.top + h * d + 3.2 * d * (1 - uu * uu);
        pts.push({ x, y });
      }
    });
  });
  // spread order: deterministic shuffle so early ornaments cover the whole tree
  const r = rng(2027);
  for (let i = pts.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [pts[i], pts[j]] = [pts[j], pts[i]];
  }
  return pts;
})();

export const SLOT_COUNT = SLOTS.length;

/** Position (% of tree box) of the n-th ornament on the tree. */
export function slotFor(n: number): { x: number; y: number } {
  const base = SLOTS[n % SLOTS.length];
  const lap = Math.floor(n / SLOTS.length);
  if (!lap) return { x: base.x, y: (base.y / 120) * 100 };
  // tree is full: nudge into the gaps between existing ornaments
  const dx = ((lap * 37) % 7) - 3, dy = ((lap * 53) % 5) - 2;
  return { x: Math.min(92, Math.max(8, base.x + dx)), y: ((base.y + dy) / 120) * 100 };
}

export const TOPPER = { x: 50, y: (2.2 / 120) * 100 };
