import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { getSessionId } from "@/lib/session";
import { Tree } from "@/models/Tree";
import { OrnamentMessage } from "@/models/OrnamentMessage";
import { hasAllAccess } from "@/lib/entitlements";
import { isEmail } from "@/lib/validate";
import { emailService, emailLayout, esc } from "@/services/email";
import { getOrnament } from "@/lib/catalog";
import { isUnlocked } from "@/lib/time"; // unlock = New Year 00:00 Asia/Ulaanbaatar (server-side)
import { appUrl } from "@/lib/sign";

// POST /api/email/send { slug, email } — owner only.
// Always sends the private owner link. Message texts are included when they are readable:
// after midnight, or any time with the 25,000₮ pass (full keepsake archive).
export async function POST(req: Request) {
  await dbConnect();
  const sid = await getSessionId();
  const { slug, email } = await req.json().catch(() => ({}));
  if (!isEmail(email)) return NextResponse.json({ error: "Имэйл хаяг буруу байна" }, { status: 400 });

  const tree = await Tree.findOne({ slug: String(slug ?? "") });
  if (!tree) return NextResponse.json({ error: "Гацуур олдсонгүй" }, { status: 404 });
  if (tree.ownerSessionId !== sid) return NextResponse.json({ error: "Зөвхөн эзэмшигч" }, { status: 403 });

  tree.ownerEmail = email.toLowerCase();
  await tree.save();

  const pass = await hasAllAccess(sid, tree._id);
  const open = isUnlocked(tree.unlockAt);
  const msgs = await OrnamentMessage.find({ treeId: tree._id }).sort({ createdAt: 1 }).lean();
  const ownerLink = `${appUrl()}/api/trees/${tree.slug}/claim?k=${tree.ownerKey}`;
  const shareLink = `${appUrl()}/t/${tree.slug}`;

  const readable = msgs.filter((m) => open || pass || m.isUnlockedEarly);
  const list = readable
    .map(
      (m) => `<div style="border-left:4px solid #e9b949;padding:8px 12px;margin:10px 0;background:#fffbeb">
      <div style="font-size:13px;color:#6b7280">${esc((m.ornamentIds?.length ? m.ornamentIds : [m.ornamentId]).map((id) => getOrnament(id)?.name ?? "Чимэглэл").join(", "))} · ${esc(m.isAnonymous ? "Нууц илгээгч" : m.senderName)}</div>
      <div style="font-size:16px;white-space:pre-wrap">${esc(m.messageText)}</div></div>`
    )
    .join("");
  const sealed = msgs.length - readable.length;

  const body = `<p>Сайн байна уу, ${esc(tree.ownerName)}! Таны гацуур дээр <b>${msgs.length}</b> чимэглэл өлгөгдсөн байна.</p>
    ${list || ""}
    ${sealed ? `<p>🔒 ${sealed} мэндчилгээ шинэ оны 00:00 цагт нээгдэнэ.</p>` : ""}
    <p><a href="${ownerLink}" style="display:inline-block;background:#1f7a4d;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none">Миний гацуурыг нээх (эзэмшигчийн холбоос)</a></p>
    <p style="font-size:13px;color:#6b7280">Энэ холбоосыг бусадтай бүү хуваалц. Найз нөхөдтөө энэ холбоосыг илгээнэ үү: ${shareLink}</p>`;

  const r = await emailService.send({
    to: email,
    kind: readable.length ? "tree_recap" : "owner_link",
    treeId: tree._id,
    subject: readable.length ? `🎄 ${tree.ownerName}-ийн гацуурын дурсамж` : "🎄 Таны гацуурын холбоос",
    html: emailLayout("Миний Гацуур", body),
  });
  if (r.status === "failed") return NextResponse.json({ error: "Имэйл илгээж чадсангүй" }, { status: 502 });
  return NextResponse.json({ ok: true, included: readable.length, sealed });
}
