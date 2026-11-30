"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { TREE_STYLES, NEW_TREE_PRICE, fmtMNT, getOrnament, type TreeStyle } from "@/lib/catalog";
import { PayModal, type PayRequest } from "./PayModal";
import { track } from "@/lib/pixel";
import { slotFor, TOPPER } from "@/lib/layout";
import { OrnamentIcon } from "./OrnamentIcon";
import { TreeArt, Snow } from "./TreeArt";
import { Scene } from "./Scenes";

type MyTree = { slug: string; ownerName: string };
const DEMO = ["red-heart", "gold-ball", "snowglobe", "lucky-coin", "reindeer", "lantern", "crystal-flake", "teddy", "gift-box", "snowman", "aurora-orb", "jingle-bell", "ulzii", "candy-cane", "angel-wing", "new-sun"];

export function HomeHero({ trees }: { trees: MyTree[]; pass?: boolean }) {
  const router = useRouter();
  const [idx, setIdx] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [forceForm, setForceForm] = useState(false);
  const [payReq, setPayReq] = useState<PayRequest | null>(null);
  const style = TREE_STYLES[idx];
  const existing = trees[0];

  const go = (next: number) => {
    const n = (next + TREE_STYLES.length) % TREE_STYLES.length;
    if (n === idx) return;
    setDir(n > idx || (idx === TREE_STYLES.length - 1 && n === 0) ? 1 : -1);
    setIdx(n);
  };

  // keyboard arrows + swipe on the tree
  const touchX = useRef<number | null>(null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "ArrowRight") go(idx + 1);
      if (e.key === "ArrowLeft") go(idx - 1);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (existing) {
      // extra tree → pay first, the tree is created when the payment is confirmed
      setPayReq({ targetType: "tree", payload: { ownerName: name, baseTreeStyle: style.id }, title: `Шинэ гацуур — ${fmtMNT(NEW_TREE_PRICE)}` });
      return;
    }
    setBusy(true);
    const r = await fetch("/api/trees", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ownerName: name, baseTreeStyle: style.id }) });
    const j = await r.json();
    setBusy(false);
    if (r.ok) { track("CompleteRegistration", { content_name: "tree", value: 0, currency: "MNT" }); return router.push(`/t/${j.slug}`); }
    setErr(j.error || "Алдаа гарлаа");
  }

  const showExisting = existing && !forceForm;

  return (
    <section className="relative mx-auto grid max-w-[1240px] items-center gap-8 px-4 pb-14 pt-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:pt-14">
      <div>
        <p className="font-display text-lg font-bold text-gold">🎄 Миний Гацуур</p>
        <h1 className="mt-3 font-display text-4xl font-bold leading-[1.08] [text-wrap:balance] sm:text-5xl">
          Хайртай хүмүүсийнхээ мэндчилгээг гацуур дээрээ цуглуул
        </h1>
        <p className="mt-4 max-w-xl text-lg text-white/85">
          Гацуураа үүсгээд холбоосоо гэр бүл, найз нөхөддөө илгээ. Тэд чимэглэл өлгөж мэндчилгээ үлдээнэ — бүгд <b className="text-white">шинэ оны шөнө 00:00 цагт</b> нэгэн зэрэг нээгдэнэ.
        </p>

        {showExisting ? (
          <div className="candy pop-in mt-6 rounded-3xl p-5 text-[#1d4d36] shadow-2xl sm:p-6">
            <p className="text-sm font-extrabold text-berry">ТАНЫ ГАЦУУР БЭЛЭН БАЙНА</p>
            <h2 className="mt-1 font-display text-2xl font-bold">{existing.ownerName}-ийн гацуур</h2>
            <p className="mt-1 text-sm text-[#1d4d36]/70">Холбоосоо хуваалцаад мэндчилгээ цуглуулж эхлээрэй.</p>
            <Link href={`/t/${existing.slug}`} className="btn-red mt-4 flex h-12 w-full items-center justify-center rounded-xl text-lg font-extrabold text-white">
              Миний гацуурыг нээх →
            </Link>
            {trees.length > 1 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {trees.slice(1).map((t) => (
                  <Link key={t.slug} href={`/t/${t.slug}`} className="inline-flex h-10 items-center rounded-full bg-[#1d4d36]/[.07] px-3 text-sm font-bold">{t.ownerName}-ийн гацуур →</Link>
                ))}
              </div>
            )}
            <button onClick={() => setForceForm(true)} className="mt-3 h-12 w-full rounded-xl border-2 border-[#1d4d36]/15 text-base font-extrabold text-[#1d4d36] hover:bg-[#1d4d36]/[.05]">
              + Шинэ гацуур үүсгэх — {fmtMNT(NEW_TREE_PRICE)}
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="candy mt-6 space-y-4 rounded-3xl p-5 text-night shadow-2xl sm:p-6">
            <label className="block">
              <span className="font-bold">Таны нэр эсвэл хоч</span>
              <input required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="Жишээ нь: Сарнай, Бат-Эрдэнэ, Манай гэр бүл"
                className="mt-1 h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base" />
            </label>
            <fieldset>
              <legend className="font-bold">Гацуурын загвар</legend>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {TREE_STYLES.map((s, i) => (
                  <button type="button" key={s.id} onClick={() => go(i)} aria-pressed={idx === i}
                    className={`flex min-h-14 items-center gap-2 rounded-xl p-2 text-left text-sm font-bold ring-2 transition ${idx === i ? "scale-[1.03] bg-amber-50 ring-gold" : "bg-white/70 ring-transparent hover:bg-white"}`}>
                    <svg viewBox="0 0 20 22" width="22" height="24" aria-hidden>
                      <path d="M10 1 3 11h3l-4 7h16l-4-7h3z" fill={s.colors[1]} />
                      <rect x="8.5" y="18" width="3" height="3" fill="#7a4a2a" />
                    </svg>
                    {s.label}
                  </button>
                ))}
              </div>
            </fieldset>
            {existing && (
              <button type="button" onClick={() => setForceForm(false)} className="text-sm font-bold text-[#1d4d36]/70 underline-offset-2 hover:underline">← Миний гацуур руу буцах</button>
            )}
            {err && <p className="rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-800">{err}</p>}
            <button disabled={busy || !name.trim()} className="btn-red min-h-12 w-full rounded-xl text-lg font-extrabold text-white disabled:opacity-40">
              {busy ? "Үүсгэж байна…" : existing ? `QPay-ээр ${fmtMNT(NEW_TREE_PRICE)} төлөөд үүсгэх 🎄` : "Гацуураа үнэгүй үүсгэх 🎄"}
            </button>
          </form>
        )}
        {!showExisting && trees.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {trees.map((t) => (
              <Link key={t.slug} href={`/t/${t.slug}`} className="inline-flex h-11 items-center rounded-full bg-white/15 px-4 font-bold ring-1 ring-white/25 backdrop-blur hover:bg-white/25">{t.ownerName}-ийн гацуур →</Link>
            ))}
          </div>
        )}
      </div>

      {/* ---------- animated tree carousel ---------- */}
      <div className="relative mx-auto w-full max-w-[520px]">
        <div
          className="relative aspect-[5/6] w-full overflow-hidden rounded-[2rem] shadow-2xl ring-4 ring-white/70"
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX.current == null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1));
            touchX.current = null;
          }}
        >
          <Scene id="aurora" />
          <Snow count={30} />
          <div key={style.id} className={`absolute inset-x-[7%] bottom-[2%] top-[4%] ${dir === 1 ? "tree-in-right" : "tree-in-left"}`}>
            <TreeArt style={style.id} topper={false} />
            {DEMO.map((id, n) => {
              const p = slotFor(n);
              return (
                <div key={id} className="orn-shadow orn-drop absolute -translate-x-1/2 -translate-y-[10%]"
                  style={{ left: `${p.x}%`, top: `${p.y}%`, width: "clamp(22px,8%,44px)", animationDelay: `${0.25 + n * 0.07}s` }}>
                  <span className="alive block" style={{ ["--d" as string]: `${3 + ((n * 7) % 10) / 5}s`, ["--dl" as string]: `-${(n * 0.7) % 3}s` }}>
                    <OrnamentIcon o={getOrnament(id)!} fill />
                  </span>
                </div>
              );
            })}
            <div className="orn-shadow orn-drop absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${TOPPER.x}%`, top: `${TOPPER.y}%`, width: "clamp(34px,12%,64px)", animationDelay: "1.4s" }}>
              <OrnamentIcon o={getOrnament("star-topper")!} fill />
            </div>
          </div>

          <button onClick={() => go(idx - 1)} aria-label="Өмнөх загвар" className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-xl font-bold text-night shadow-lg hover:bg-white">‹</button>
          <button onClick={() => go(idx + 1)} aria-label="Дараагийн загвар" className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-xl font-bold text-night shadow-lg hover:bg-white">›</button>
          <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-2">
            <span key={style.id} className="pop-in rounded-full bg-white/90 px-3 py-1 text-sm font-extrabold text-night shadow">{style.label} · {idx + 1}/{TREE_STYLES.length}</span>
          </div>
        </div>
        <div className="mt-3 flex justify-center gap-2">
          {TREE_STYLES.map((s, i) => (
            <button key={s.id} onClick={() => go(i)} aria-label={s.label} className="grid h-8 w-8 place-items-center">
              <span className={`block h-2.5 rounded-full transition-all ${i === idx ? "w-7 bg-gold" : "w-2.5 bg-white/50"}`} />
            </button>
          ))}
        </div>
      </div>

      <PayModal req={payReq} onClose={() => setPayReq(null)} onPaid={({ slug }) => slug && router.push(`/t/${slug}`)} />
    </section>
  );
}

export type { TreeStyle };
