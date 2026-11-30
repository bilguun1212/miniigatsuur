import { Entitlement } from "@/models/Entitlement";

/** The 25,000₮ pass belongs to ONE tree: it does not carry over to trees created later. */
export async function hasAllAccess(sessionId: string, treeId: unknown): Promise<boolean> {
  if (!treeId) return false;
  const e = await Entitlement.exists({
    sessionId,
    treeId,
    planType: "all_access_25000",
    $or: [{ expiresAt: { $exists: false } }, { expiresAt: null }, { expiresAt: { $gt: new Date() } }],
  });
  return !!e;
}
