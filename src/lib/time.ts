// Asia/Ulaanbaatar is UTC+8 all year (no DST since 2017), so the offset is fixed.
const UB_OFFSET_MS = 8 * 60 * 60 * 1000;

/** Next New Year midnight (Jan 1, 00:00) in Ulaanbaatar, as a UTC Date. */
export function nextNewYearMidnightUB(now: Date = new Date()): Date {
  const override = process.env.UNLOCK_AT_OVERRIDE;
  if (override) {
    const d = new Date(override);
    if (!Number.isNaN(d.getTime())) return d;
  }
  const ubNow = new Date(now.getTime() + UB_OFFSET_MS); // shifted clock, read with UTC getters
  const year = ubNow.getUTCFullYear() + 1;
  return new Date(Date.UTC(year, 0, 1, 0, 0, 0) - UB_OFFSET_MS);
}

export function isUnlocked(unlockAt: Date | string, now: Date = new Date()): boolean {
  return now.getTime() >= new Date(unlockAt).getTime();
}

/** Format a date as Ulaanbaatar wall-clock text, e.g. "2027.01.01 00:00". */
export function fmtUB(d: Date | string): string {
  const x = new Date(new Date(d).getTime() + UB_OFFSET_MS);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${x.getUTCFullYear()}.${p(x.getUTCMonth() + 1)}.${p(x.getUTCDate())} ${p(x.getUTCHours())}:${p(x.getUTCMinutes())}`;
}
