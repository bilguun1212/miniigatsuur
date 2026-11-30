import Link from "next/link";
import { cookies } from "next/headers";
import { HomeHero } from "@/components/HomeHero";
import { PageBackdrop } from "@/components/PageBackdrop";
import { ALL_ACCESS_PRICE, CATEGORIES, ORNAMENTS, fmtMNT } from "@/lib/catalog";
import { SESSION_COOKIE } from "@/lib/session";

export const dynamic = "force-dynamic";

async function mine() {
  try {
    const sid = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!sid) return { trees: [], pass: false };
    const { dbConnect } = await import("@/lib/db");
    const { Tree } = await import("@/models/Tree");
    await dbConnect();
    const trees = await Tree.find({ ownerSessionId: sid }, { slug: 1, ownerName: 1 }).sort({ createdAt: -1 }).limit(10).lean();
    return { trees, pass: false };
  } catch {
    return { trees: [], pass: false }; // DB down → still render the landing page
  }
}

export default async function Home() {
  const { trees, pass } = await mine();

  return (
    <main className="relative overflow-x-clip text-white">
      <PageBackdrop id="winter" />
      <HomeHero trees={trees.map((t) => ({ slug: t.slug, ownerName: t.ownerName }))} pass={pass} />

      <section className="px-4 py-10 text-night sm:px-6">
        <div className="mx-auto max-w-[1240px]">
          <h2 className="font-display text-3xl font-bold text-white drop-shadow">Гурван алхам</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-3">
            {[
              ["Гацуураа үүсгэ", "Нэрээ бичээд загвараа сонго. Эхний гацуур үнэгүй, бүртгэл шаардлагагүй."],
              ["Холбоосоо хуваалц", "Messenger, Facebook, имэйлээр гэр бүл, найз нөхөд, хамт олондоо илгээ."],
              ["Шөнө дунд нээгдэнэ", "Шинэ оны 00:00 цагт бүх мэндчилгээ нэг дор нээгдэнэ."],
            ].map(([t, d], i) => (
              <li key={t} className="candy rounded-3xl p-5 shadow-xl">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-pine font-display text-lg font-bold text-white">{i + 1}</span>
                <h3 className="mt-3 text-lg font-extrabold">{t}</h3>
                <p className="mt-1 text-slate-600">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="px-4 pb-14 sm:px-6">
        <div className="mx-auto grid max-w-[1240px] gap-6 rounded-3xl bg-[#0b2a1c]/80 p-6 backdrop-blur lg:grid-cols-[minmax(0,1fr)_380px]">
          <div>
            <h2 className="font-display text-3xl font-bold">{ORNAMENTS.length} төрлийн чимэглэл</h2>
            <p className="mt-2 text-white/80">
              {CATEGORIES.map((c) => c.label).join(" · ")}. 500₮-өөс 3,000₮ хүртэл — хүссэн тоогоороо өлгөхөд гацуур дээр өөрөө гоё байрлана. Төлбөрийг QPay-ээр бүх банкны аппаар төлнө.
            </p>
          </div>
          <div className="rounded-3xl bg-gold p-6 text-night">
            <h3 className="font-display text-xl font-bold">Бүрэн Багц — {fmtMNT(ALL_ACCESS_PRICE)}</h3>
            <p className="mt-2 text-sm font-semibold">Мэндчилгээг эрт унших, бүх чимэглэл үнэгүй, бүх хүрээ, имэйл архив.</p>
          </div>
        </div>
      </section>

      <footer className="px-4 py-8 text-center text-sm text-white/60">© Миний Гацуур · Шинэ оны мэнд хүргэе!</footer>
    </main>
  );
}
