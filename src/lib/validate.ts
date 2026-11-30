import { getOrnament, MAX_ORNAMENTS_PER_MESSAGE } from "@/lib/catalog";

export interface OrnamentDraft {
  senderName: string;
  isAnonymous: boolean;
  ornamentIds: string[]; // 1..6 ornaments, each becomes its own garland on the tree
  messageText: string;
}

export function parseOrnamentDraft(b: unknown): { ok: true; draft: OrnamentDraft } | { ok: false; error: string } {
  const x = (b ?? {}) as Record<string, unknown>;
  const raw = Array.isArray(x.ornamentIds) ? x.ornamentIds : x.ornamentId ? [x.ornamentId] : [];
  const ornamentIds = raw.map(String).filter((id) => getOrnament(id));
  if (ornamentIds.length === 0 || ornamentIds.length !== raw.length) return { ok: false, error: "Чимэглэлээ сонгоно уу" };
  if (ornamentIds.length > MAX_ORNAMENTS_PER_MESSAGE) return { ok: false, error: `Нэг удаад ${MAX_ORNAMENTS_PER_MESSAGE} хүртэл чимэглэл` };

  const senderName = String(x.senderName ?? "").trim().slice(0, 40);
  const isAnonymous = !!x.isAnonymous;
  if (!senderName && !isAnonymous) return { ok: false, error: "Нэрээ бичнэ үү" };
  const messageText = String(x.messageText ?? "").trim();
  if (messageText.length < 2) return { ok: false, error: "Мэндчилгээгээ бичнэ үү" };
  if (messageText.length > 1000) return { ok: false, error: "Мэндчилгээ 1000 тэмдэгтээс хэтэрлээ" };

  return { ok: true, draft: { senderName: senderName || "Нууц илгээгч", isAnonymous, ornamentIds, messageText } };
}

/** Total price of a set of ornaments (catalog prices, server-side). */
export const draftPrice = (ids: string[]) => ids.reduce((s, id) => s + (getOrnament(id)?.priceMNT ?? 0), 0);

export const isEmail = (s: unknown): s is string =>
  typeof s === "string" && s.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
