// Meta (Facebook) Pixel helper. Does nothing until NEXT_PUBLIC_META_PIXEL_ID is set.
type Fbq = (cmd: "track" | "trackCustom", event: string, params?: Record<string, unknown>) => void;

export function track(event: string, params?: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  const fbq = (window as unknown as { fbq?: Fbq }).fbq;
  try { fbq?.("track", event, params); } catch { /* never break the page for analytics */ }
}
