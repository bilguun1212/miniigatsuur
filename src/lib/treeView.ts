import { Tree } from "@/models/Tree";
import { OrnamentMessage } from "@/models/OrnamentMessage";
import { hasAllAccess } from "@/lib/entitlements";
import { isUnlocked } from "@/lib/time";

export interface OrnamentView {
  id: string;
  ornamentId: string;
  ornamentIds: string[];
  isPaid: boolean;
  senderName: string;
  createdAt: string;
  locked: boolean;
  isUnlockedEarly: boolean;
  isMine: boolean;
  messageText?: string; // present only when the viewer may read it
  lengthHint: number;
}

export interface TreeView {
  slug: string;
  ownerName: string;
  baseTreeStyle: string;
  activeFrameId: string;
  unlockedFrameIds: string[];
  musicEnabled: boolean;
  unlockAt: string;
  serverNow: string;
  isOwner: boolean;
  viewerHasAllAccess: boolean;
  ownerEmail?: string;
  ornaments: OrnamentView[];
}

/**
 * Builds what a given session is allowed to see. Message text is stripped server-side
 * until midnight — it never reaches the browser while sealed.
 */
export async function buildTreeView(slug: string, sessionId: string): Promise<TreeView | null> {
  const tree = await Tree.findOne({ slug }).lean();
  if (!tree) return null;

  const now = new Date();
  const isOwner = tree.ownerSessionId === sessionId;
  const viewerHasAllAccess = await hasAllAccess(sessionId, tree._id);
  const globalOpen = isUnlocked(tree.unlockAt, now);

  const msgs = await OrnamentMessage.find({ treeId: tree._id }).sort({ createdAt: 1 }).lean();

  const ornaments: OrnamentView[] = msgs.map((m) => {
    const isMine = !!m.senderSessionId && m.senderSessionId === sessionId;
    const canRead =
      globalOpen || isMine || (isOwner && (m.isUnlockedEarly || viewerHasAllAccess));
    return {
      id: String(m._id),
      ornamentId: m.ornamentId,
      ornamentIds: m.ornamentIds?.length ? m.ornamentIds : [m.ornamentId],
      isPaid: !!m.isPaidOrnament,
      senderName: m.isAnonymous ? "Нууц илгээгч" : m.senderName,
      createdAt: new Date(m.createdAt as unknown as Date).toISOString(),
      locked: !canRead,
      isUnlockedEarly: !!m.isUnlockedEarly,
      isMine,
      messageText: canRead ? m.messageText : undefined,
      lengthHint: m.messageText.length,
    };
  });

  return {
    slug: tree.slug,
    ownerName: tree.ownerName,
    baseTreeStyle: tree.baseTreeStyle ?? "classic",
    activeFrameId: tree.activeFrameId ?? "winter",
    unlockedFrameIds: tree.unlockedFrameIds ?? ["winter"],
    musicEnabled: !!tree.musicEnabled,
    unlockAt: new Date(tree.unlockAt).toISOString(),
    serverNow: now.toISOString(),
    isOwner,
    viewerHasAllAccess,
    ownerEmail: isOwner ? tree.ownerEmail ?? undefined : undefined,
    ornaments,
  };
}
