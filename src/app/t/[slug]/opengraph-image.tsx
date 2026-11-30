import { renderOg, OG_SIZE } from "@/lib/og";

export const alt = "Миний гацуурт чимэглэл өлгөөрэй";
export const size = OG_SIZE;
export const contentType = "image/png";

// Personalised preview: "Бат-ийн гацуурт чимэглэл өлгөөрэй"
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  let name = "", style = "classic", count = 0;
  try {
    const { dbConnect } = await import("@/lib/db");
    const { Tree } = await import("@/models/Tree");
    const { OrnamentMessage } = await import("@/models/OrnamentMessage");
    await dbConnect();
    const t = await Tree.findOne({ slug: (await params).slug }, { ownerName: 1, baseTreeStyle: 1 }).lean();
    if (t) {
      name = t.ownerName;
      style = t.baseTreeStyle ?? "classic";
      count = await OrnamentMessage.countDocuments({ treeId: t._id });
    }
  } catch {
    /* fall back to the generic card */
  }
  return renderOg({
    kicker: count ? `${count} мэндчилгээ цугларсан` : "Миний Гацуур",
    title: name ? `${name}-ийн гацуурт чимэглэл өлгөөрэй` : "Миний гацуурт чимэглэл өлгөөрэй",
    subtitle: "Мэндчилгээ чинь шинэ оны 00:00 цагт нээгдэнэ",
    cta: "Чимэглэл өлгөх",
    style,
  });
}
