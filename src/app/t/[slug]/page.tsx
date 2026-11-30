import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { dbConnect } from "@/lib/db";
import { getSessionId } from "@/lib/session";
import { buildTreeView } from "@/lib/treeView";
import TreeClient from "@/components/TreeClient";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await dbConnect();
  const { Tree } = await import("@/models/Tree");
  const t = await Tree.findOne({ slug: (await params).slug }, { ownerName: 1 }).lean();
  const title = t ? `${t.ownerName}-ийн гацуурт чимэглэл өлгөөрэй 🎄` : "Миний Гацуур";
  return { title, openGraph: { title, description: "Мэндчилгээгээ үлдээгээрэй — шинэ оны шөнө 00:00 цагт нээгдэнэ." } };
}

export default async function TreePage({ params }: Props) {
  await dbConnect();
  const view = await buildTreeView((await params).slug, await getSessionId());
  if (!view) notFound();
  return <TreeClient initial={view} />;
}
