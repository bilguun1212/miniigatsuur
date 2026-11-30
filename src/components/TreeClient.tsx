"use client";
import Link from "next/link";
import { useCallback, useMemo, useRef, useState } from "react";
import type { OrnamentView, TreeView } from "@/lib/treeView";
import {
  ALL_ACCESS_PRICE, CATEGORIES, EARLY_UNLOCK_PRICE, FRAMES, MAX_ORNAMENTS_PER_MESSAGE, ORNAMENTS, PRICE_TIERS,
  fmtMNT, getFrame, getOrnament, type OrnamentCategory,
} from "@/lib/catalog";
import { slotFor, TOPPER } from "@/lib/layout";
import { fmtUB } from "@/lib/time";
import { OrnamentIcon } from "./OrnamentIcon";
import { TreeArt, Snow } from "./TreeArt";
import { Scene } from "./Scenes";
import { Countdown } from "./Countdown";
import { Modal } from "./Modal";
import { PayModal, type PayRequest } from "./PayModal";
import { MusicBox } from "./MusicBox";

const SEAL_TEXT = "Шинэ оны 00:00 цагт нээгдэнэ";
const TOPPER_ID = "star-topper";

/** Each ornament sways on its own rhythm so the tree feels alive. */
const sway = (key: string, i: number) => {
  let h = i * 31;
  for (const ch of key) h = (h * 33 + ch.charCodeAt(0)) % 997;
  return { ["--d" as string]: `${3 + (h % 20) / 10}s`, ["--dl" as string]: `-${(h % 30) / 10}s` } as React.CSSProperties;
};

type Placed = { key: string; msg?: OrnamentView; id: string; pos: { x: number; y: number }; topper?: boolean; ghost?: boolean };

export default function TreeClient({ initial }: { initial: TreeView }) {
  const [view, setView] = useState(initial);
  const [cat, setCat] = useState<OrnamentCategory | "all">("all");
  const [tier, setTier] = useState<string>("all");
  const [cart, setCart] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [anon, setAnon] = useState(false);
  const [text, setText] = useState("");
  const [openMsg, setOpenMsg] = useState<OrnamentView | null>(null);
  const [payReq, setPayReq] = useState<PayRequest | null>(null);
  const [previewFrame, setPreviewFrame] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [sending, setSending] = useState(false);
  const [snowOn, setSnowOn] = useState(true);
  const stageRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(""), 3200); };

  const refresh = useCallback(async () => {
    const r = await fetch(`/api/trees/${view.slug}`, { cache: "no-store" });
    if (r.ok) setView(await r.json());
  }, [view.slug]);

  const pass = view.viewerHasAllAccess;
  const frameId = previewFrame ?? view.activeFrameId;
  const frame = getFrame(frameId) ?? FRAMES[0];
  const total = pass ? 0 : cart.reduce((s, id) => s + (getOrnament(id)?.priceMNT ?? 0), 0);

  const list = useMemo(() => {
    const t = PRICE_TIERS.find((p) => p.id === tier);
    return ORNAMENTS.filter((o) => (cat === "all" || o.category === cat) && (!t || (o.priceMNT >= t.min && o.priceMNT <= t.max)));
  }, [cat, tier]);

  // Automatic layout: every ornament is one piece, spread evenly over the branches.
  const placed = useMemo(() => {
    const out: Placed[] = [];
    let n = 0, hasTopper = false;
    const put = (key: string, id: string, msg?: OrnamentView) => {
      if (id === TOPPER_ID && !hasTopper) { hasTopper = true; out.push({ key, msg, id, pos: TOPPER, topper: true, ghost: !msg }); return; }
      out.push({ key, msg, id, pos: slotFor(n++), ghost: !msg });
    };
    view.ornaments.forEach((m) => m.ornamentIds.forEach((id, j) => put(`${m.id}-${j}`, id, m)));
    cart.forEach((id, j) => put(`g-${j}`, id));
    return { out, hasTopper };
  }, [view.ornaments, cart]);

  function toggle(id: string) {
    setCart((c) => {
      if (c.includes(id)) return c.filter((x) => x !== id);
      if (c.length >= MAX_ORNAMENTS_PER_MESSAGE) { flash(`Нэг удаад ${MAX_ORNAMENTS_PER_MESSAGE} хүртэл чимэглэл`); return c; }
      return [...c, id];
    });
  }

  async function hang() {
    if (!cart.length) return;
    const payload = { ornamentIds: cart, senderName: name, isAnonymous: anon, messageText: text };
    if (total > 0) {
      setPayReq({ targetType: "ornament", slug: view.slug, payload, title: cart.length > 1 ? `${cart.length} чимэглэл өлгөх` : `${getOrnament(cart[0])!.name} өлгөх` });
      return;
    }
    setSending(true);
    const r = await fetch(`/api/trees/${view.slug}/ornaments`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const j = await r.json();
    setSending(false);
    if (!r.ok) return flash(j.error || "Алдаа гарлаа");
    setCart([]); setText(""); await refresh(); flash("Чимэглэл өлгөгдлөө! 🎄");
  }

  const onPaid = useCallback(async () => {
    if (payReq?.targetType === "ornament") { setCart([]); setText(""); }
    if (payReq?.targetType === "frame") setPreviewFrame(null);
    await refresh();
    setOpenMsg(null);
  }, [payReq, refresh]);

  function tryFrame(id: string) {
    const f = getFrame(id)!;
    const owned = f.priceMNT === 0 || pass || view.unlockedFrameIds.includes(id);
    if (owned) {
      setPreviewFrame(null);
      fetch(`/api/trees/${view.slug}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ activeFrameId: id }) }).then(refresh);
    } else {
      setPreviewFrame(id);
    }
    stageRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  const canSubmit = cart.length > 0 && text.trim().length >= 2 && (anon || name.trim().length > 0) && !sending;
  const previewing = previewFrame ? getFrame(previewFrame) : undefined;

  return (
    <main className="relative min-h-dvh overflow-x-clip pb-24 text-[#1d4d36] lg:pb-10">
      {/* immersive page backdrop: the tree's own scene, softened */}
      <div className="fixed inset-0 -z-10 overflow-hidden bg-night" aria-hidden>
        <div className="absolute inset-[-24px] scale-105 blur-[6px]"><Scene id={frame.id} /></div>
        <div className="absolute inset-0 bg-gradient-to-b from-[#0b1f38]/30 via-transparent to-[#0b1f38]/40" />
      </div>
      {snowOn && <div className="pointer-events-none fixed inset-0 -z-[5]"><Snow count={50} /></div>}

      <header className="candy mx-auto mt-4 flex max-w-[1240px] items-center justify-between gap-3 rounded-3xl px-4 py-2.5 shadow-xl sm:mx-6 lg:mx-auto" style={{ marginInline: "max(16px, calc((100% - 1240px) / 2))" }}>
        <Link href="/" className="flex items-center gap-2 font-display text-xl font-bold text-[#1d4d36]">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#1d4d36]/[.07] text-xl">🎄</span>Миний Гацуур<span className="text-gold">✦</span>
        </Link>
        <div className="flex items-center gap-2">
          <button onClick={() => setSnowOn((v) => !v)} aria-pressed={snowOn} title="Цас" className={`grid h-11 w-11 place-items-center rounded-full text-lg ${snowOn ? "bg-sky-100" : "bg-slate-100 opacity-60"}`}>❄️</button>
          {!pass && (
            <button onClick={() => setPayReq({ targetType: "all_access", slug: view.slug, title: `Бүрэн Багц — ${fmtMNT(ALL_ACCESS_PRICE)}` })} className="btn-red hidden h-11 rounded-full px-4 text-sm font-extrabold text-white sm:block">
              Бүрэн Багц — {fmtMNT(ALL_ACCESS_PRICE)}
            </button>
          )}
        </div>
      </header>

      <section className="candy mx-auto mt-4 max-w-[1240px] rounded-3xl px-5 py-6 text-center shadow-xl" style={{ marginInline: "max(16px, calc((100% - 1240px) / 2))" }}>
        <p className="text-xs font-extrabold tracking-wide text-berry">ГАЦУУРЫН ЭЗЭН</p>
        <h1 className="mt-1 font-display text-3xl font-bold leading-tight [text-wrap:balance] sm:text-5xl">{view.ownerName}-ийн гацуур</h1>
        <p className="mt-2 text-[#1d4d36]/70">{view.ornaments.length} мэндчилгээ · Шинэ оны 00:00 цагт нээгдэнэ</p>
      </section>

      <div className="mx-auto mt-5 grid max-w-[1240px] grid-cols-[minmax(0,1fr)] gap-6 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        {/* ---------- Stage ---------- */}
        <div ref={stageRef} className="scroll-mt-4 lg:sticky lg:top-4 lg:self-start">
          <div className="relative mx-auto aspect-[5/6] w-full max-w-[640px] overflow-hidden rounded-[2rem] shadow-[0_30px_80px_-20px_rgba(0,0,0,.7)] ring-4 ring-white/70" style={{ border: frame.border }}>
            <Scene id={frame.id} />
            {["winter", "aurora", "window"].includes(frame.id) && <Snow count={frame.id === "window" ? 0 : 36} />}
            <div className="tree-rise absolute inset-x-[7%] bottom-[2%] top-[4%]">
              <TreeArt style={view.baseTreeStyle} topper={!placed.hasTopper} />
              {placed.out.map((p) => {
                const o = getOrnament(p.id)!;
                return (
                  <button
                    key={p.key}
                    tabIndex={p.ghost ? -1 : 0}
                    aria-hidden={p.ghost}
                    aria-label={p.msg ? `${p.msg.senderName}-ийн ${o.name}` : undefined}
                    onClick={() => p.msg && setOpenMsg(p.msg)}
                    className={`absolute -translate-x-1/2 ${p.topper ? "-translate-y-1/2" : "-translate-y-[10%]"} ${p.ghost ? "ghost pointer-events-none z-10" : "hover:z-20 hover:scale-125"} transition-[scale]`}
                    style={{ left: `${p.pos.x}%`, top: `${p.pos.y}%`, width: p.topper ? "clamp(38px,13%,76px)" : "clamp(26px,8.5%,50px)" }}
                  >
                    <span className="alive orn-shadow block" style={sway(p.key, 0)}><OrnamentIcon o={o} fill /></span>
                    {p.msg && (
                      <span className="name-tag pointer-events-none absolute left-1/2 top-full -mt-0.5 max-w-[80px] -translate-x-1/2 truncate whitespace-nowrap text-[10px] font-extrabold text-white sm:text-[11px]">
                        {p.msg.senderName}
                      </span>
                    )}
                    {p.msg?.locked && <span className="absolute -right-1 -top-0.5 grid h-4 w-4 place-items-center rounded-full bg-night/85 text-[9px] ring-1 ring-white/30">🔒</span>}
                    {p.ghost && <span className="absolute left-1/2 top-full -translate-x-1/2 rounded-full bg-gold px-1.5 text-[9px] font-extrabold text-night">шинэ</span>}
                  </button>
                );
              })}
            </div>

            {cart.length > 0 && !previewing && (
              <div className="absolute inset-x-3 top-3 mx-auto w-fit rounded-full bg-white/95 px-4 py-2 text-center text-sm font-bold text-night shadow-lg">
                👀 Урьдчилан харж байна · {cart.length} чимэглэл · {total ? fmtMNT(total) : "Багцад багтсан"}
              </div>
            )}
            {previewing && (
              <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/95 p-3 text-night shadow-xl">
                <div className="text-sm font-bold">👀 Туршиж үзэж байна: {previewing.name}</div>
                <div className="flex gap-2">
                  <button onClick={() => setPreviewFrame(null)} className="h-11 rounded-xl bg-slate-100 px-4 font-bold">Болих</button>
                  <button onClick={() => setPayReq({ targetType: "frame", slug: view.slug, targetId: previewing.id, title: `Дэвсгэр: ${previewing.name}` })}
                    className="h-11 rounded-xl bg-pine px-4 font-extrabold text-white">Авах — {fmtMNT(previewing.priceMNT)}</button>
                </div>
              </div>
            )}
            {(view.musicEnabled || previewFrame === "musicbox") && !previewing && <div className="absolute bottom-3 left-3"><MusicBox /></div>}
            {previewFrame === "musicbox" && previewing && <div className="absolute left-3 top-3"><MusicBox /></div>}
          </div>
          <div className="candy mx-auto mt-5 max-w-[640px] rounded-3xl p-4 text-center shadow-xl">
            <p className="text-sm font-extrabold">📅 Мэндчилгээнүүд нээгдэхэд</p>
            <div className="mt-2 flex justify-center"><Countdown unlockAt={view.unlockAt} serverNow={view.serverNow} onDone={refresh} light /></div>
            <p className="mt-2 border-t border-dashed border-[#1d4d36]/15 pt-2 text-xs text-[#1d4d36]/60">🔒 {SEAL_TEXT}</p>
          </div>
        </div>

        {/* ---------- Side panel ---------- */}
        <div className="min-w-0 space-y-5">
          <MessageList items={view.ornaments} onOpen={setOpenMsg} />
          {view.isOwner && <OwnerPanel view={view} pass={pass} frameId={frameId} onFrame={tryFrame} onChanged={refresh} flash={flash} />}

          <section className="candy rounded-3xl p-5 text-night shadow-xl">
            <h2 className="font-display text-xl font-bold">{view.isOwner ? "Өөрөө чимэглэх" : "Чимэглэл өлгөж мэндчилгээ үлдээх"}</h2>
            <p className="mt-1 text-sm text-slate-600">
              Хүссэн чимэглэлээ хүссэн тоогоороо сонго — гацуур дээр шууд харагдаж, өөрөө гоё байрлана. Таалагдвал мэндчилгээгээ бичээд нэг дор төлнө.
            </p>

            <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
              {[{ id: "all", label: "Бүгд" }, ...CATEGORIES].map((c) => (
                <Chip key={c.id} on={cat === c.id} onClick={() => setCat(c.id as OrnamentCategory | "all")}>{c.label}</Chip>
              ))}
            </div>
            <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
              {[{ id: "all", label: "Бүх үнэ" }, ...PRICE_TIERS].map((t) => (
                <Chip key={t.id} on={tier === t.id} onClick={() => setTier(t.id)} small>{t.label}</Chip>
              ))}
            </div>

            <div className="mt-3 grid max-h-[380px] grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4 lg:grid-cols-3">
              {list.map((o) => {
                const on = cart.includes(o.id);
                return (
                  <button key={o.id} onClick={() => toggle(o.id)} aria-pressed={on}
                    className={`relative flex flex-col items-center gap-1 rounded-2xl p-2 pt-3 text-center ring-2 transition ${on ? "bg-amber-50 ring-gold" : "bg-slate-50 ring-transparent hover:ring-slate-200"}`}>
                    {o.badge && <span className="absolute left-1 top-1 rounded-full bg-berry px-1.5 text-[10px] font-bold text-white">{o.badge}</span>}
                    {on && <span className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-pine text-[11px] font-bold text-white">✓</span>}
                    <OrnamentIcon o={o} size={44} still />
                    <span className="text-xs font-semibold leading-tight">{o.name}</span>
                    <span className="text-xs font-extrabold text-pine">
                      {pass && o.priceMNT ? "Багцад" : fmtMNT(o.priceMNT)}
                    </span>
                  </button>
                );
              })}
              {list.length === 0 && <p className="col-span-full py-6 text-center text-sm text-slate-500">Энэ шүүлтүүрт чимэглэл алга</p>}
            </div>

            {cart.length > 0 && (
              <div ref={formRef} className="mt-5 scroll-mt-4 space-y-3 border-t border-slate-100 pt-4">
                <div className="flex flex-wrap gap-2">
                  {cart.map((id) => {
                    const o = getOrnament(id)!;
                    return (
                      <span key={id} className="inline-flex items-center gap-1 rounded-full bg-slate-100 py-1 pl-1 pr-1 text-xs font-bold">
                        <OrnamentIcon o={o} size={22} still /> {o.name}
                        <button onClick={() => toggle(id)} className="grid h-7 w-7 place-items-center rounded-full text-slate-500 hover:bg-slate-200" aria-label={`${o.name} хасах`}>×</button>
                      </span>
                    );
                  })}
                </div>
                <label className="block">
                  <span className="text-sm font-semibold">Таны нэр</span>
                  <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} disabled={anon} placeholder="Жишээ нь: Ээж, Бат, Ангийн найз"
                    className="mt-1 h-12 w-full rounded-xl border border-slate-300 px-3 text-base disabled:bg-slate-100" />
                </label>
                <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
                  <input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} className="h-5 w-5 accent-pine" />
                  Нэрээ нууцлах
                </label>
                <label className="block">
                  <span className="text-sm font-semibold">Мэндчилгээ, дурсамж, хүсэл</span>
                  <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} rows={4} placeholder="Шинэ ондоо улам их аз жаргал, эрүүл энхийг хүсье…"
                    className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-base" />
                  <span className="block text-right text-xs text-slate-500">{text.length}/1000</span>
                </label>
                <p className="text-xs text-slate-500">🔒 Мэндчилгээ {SEAL_TEXT.toLowerCase()}.</p>
                <div className="flex items-center justify-between font-bold">
                  <span>Нийт</span><span className="font-display text-xl">{total ? fmtMNT(total) : "Багцад багтсан"}</span>
                </div>
                <button disabled={!canSubmit} onClick={hang} className="btn-red h-12 w-full rounded-xl text-base font-extrabold text-white disabled:opacity-40">
                  {total > 0 ? `QPay-ээр ${fmtMNT(total)} төлөөд өлгөх` : "Чимэглэл өлгөх"}
                </button>
                <button onClick={() => setCart([])} className="h-11 w-full rounded-xl text-sm font-bold text-slate-500 hover:bg-slate-50">Бүгдийг арилгах</button>
              </div>
            )}
          </section>

          {!pass && <PassCard owner={view.isOwner} onBuy={() => setPayReq({ targetType: "all_access", slug: view.slug, title: `Бүрэн Багц — ${fmtMNT(ALL_ACCESS_PRICE)}` })} />}
        </div>
      </div>

      {/* mobile: sticky cart bar */}
      {cart.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-night/95 p-3 backdrop-blur lg:hidden">
          <button onClick={() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
            className="flex h-12 w-full items-center justify-between rounded-xl bg-gold px-4 font-extrabold text-night">
            <span>{cart.length} чимэглэл · {total ? fmtMNT(total) : "Багцад багтсан"}</span><span>Мэндчилгээ бичих →</span>
          </button>
        </div>
      )}

      {/* ---------- Message modal ---------- */}
      <Modal open={!!openMsg} onClose={() => setOpenMsg(null)} title={openMsg ? `${openMsg.senderName}-ээс` : ""}>
        {openMsg && (
          <div className="space-y-4 text-night">
            <div className="flex flex-wrap items-center gap-2">
              {openMsg.ornamentIds.map((id, i) => <OrnamentIcon key={i} o={getOrnament(id)!} size={44} />)}
              <span className="ml-auto text-sm text-slate-500">{fmtUB(openMsg.createdAt).slice(0, 10)}</span>
            </div>
            {openMsg.locked ? (
              <div className="rounded-2xl bg-night p-5 text-center text-white">
                <div className="text-4xl">🔒</div>
                <p className="mt-2 font-display text-lg font-bold">Битүүмжлэгдсэн мэндчилгээ</p>
                <p className="mt-1 text-sm text-white/75">{SEAL_TEXT}</p>
                <p className="mt-1 text-xs text-white/50">≈ {openMsg.lengthHint} тэмдэгт</p>
              </div>
            ) : (
              <p className="whitespace-pre-wrap rounded-2xl bg-amber-50 p-5 text-lg leading-relaxed">{openMsg.messageText}</p>
            )}
            {openMsg.locked && view.isOwner && (
              <div className="space-y-2">
                <button onClick={() => setPayReq({ targetType: "early_unlock", slug: view.slug, targetId: openMsg.id, title: "Мэндчилгээг эрт нээх" })}
                  className="h-12 w-full rounded-xl bg-pine font-extrabold text-white">Одоо нээх — {fmtMNT(EARLY_UNLOCK_PRICE)}</button>
                <button onClick={() => setPayReq({ targetType: "all_access", slug: view.slug, title: `Бүрэн Багц — ${fmtMNT(ALL_ACCESS_PRICE)}` })}
                  className="h-12 w-full rounded-xl bg-gold font-extrabold text-night">Бүгдийг нь нээх — Бүрэн Багц {fmtMNT(ALL_ACCESS_PRICE)}</button>
              </div>
            )}
          </div>
        )}
      </Modal>

      <PayModal req={payReq} onClose={() => setPayReq(null)} onPaid={onPaid} />

      {toast && (
        <div role="status" className="pop-in fixed inset-x-0 bottom-20 z-[60] mx-auto w-fit max-w-[90vw] rounded-full bg-white px-5 py-3 font-bold text-night shadow-2xl lg:bottom-5">
          {toast}
        </div>
      )}
    </main>
  );
}

function MessageList({ items, onOpen }: { items: OrnamentView[]; onOpen: (m: OrnamentView) => void }) {
  return (
    <section className="candy rounded-3xl p-4 text-[#1d4d36] shadow-xl">
      <div className="flex items-center justify-between px-1">
        <h2 className="font-display text-xl font-bold">Гацуурын мэндчилгээнүүд</h2>
        <span className="grid h-8 min-w-8 place-items-center rounded-full bg-[#1d4d36]/[.08] px-2 text-sm font-extrabold">{items.length}</span>
      </div>
      {items.length === 0 ? (
        <p className="px-1 py-6 text-center text-sm text-[#1d4d36]/60">Анхны чимэглэлийг та өлгөөрэй 🎁</p>
      ) : (
        <ul className="mt-2 max-h-[300px] divide-y divide-[#1d4d36]/10 overflow-y-auto">
          {[...items].reverse().map((m) => (
            <li key={m.id}>
              <button onClick={() => onOpen(m)} className="flex min-h-14 w-full items-center gap-3 rounded-xl px-1 py-2 text-left hover:bg-[#1d4d36]/[.04]">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-50">
                  <OrnamentIcon o={getOrnament(m.ornamentIds[0])!} size={30} still />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-extrabold">{m.senderName}</span>
                  <span className="block text-xs text-[#1d4d36]/60">
                    {m.ornamentIds.length > 1 ? `${m.ornamentIds.length} чимэглэл · ` : ""}{m.locked ? "🔒 Шинэ онд нээгдэнэ" : "Нээлттэй — уншах"}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Chip({ on, onClick, children, small }: { on: boolean; onClick: () => void; children: React.ReactNode; small?: boolean }) {
  return (
    <button onClick={onClick} aria-pressed={on}
      className={`shrink-0 rounded-full px-3 font-bold ring-1 transition ${small ? "h-9 text-xs" : "h-10 text-sm"} ${on ? "bg-night text-white ring-night" : "bg-white text-slate-700 ring-slate-200 hover:bg-slate-50"}`}>
      {children}
    </button>
  );
}

function PassCard({ owner, onBuy }: { owner: boolean; onBuy: () => void }) {
  return (
    <section className="rounded-3xl bg-gradient-to-br from-gold to-amber-300 p-5 text-night shadow-xl">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-xl font-bold">Бүрэн Багц <span className="text-sm font-bold opacity-70">· энэ гацуурт</span></h2>
        <span className="font-display text-2xl font-bold">{fmtMNT(ALL_ACCESS_PRICE)}</span>
      </div>
      <ul className="mt-3 space-y-1 text-sm font-semibold">
        {owner && <li>✓ Бүх мэндчилгээг шөнө дундаас өмнө унших</li>}
        <li>✓ Бүх чимэглэл үнэгүй, хязгааргүй</li>
        <li>✓ Бүх дэвсгэр, хөгжмийн хайрцаг</li>
        <li>✓ Имэйлээр дурсамжийн архив</li>
      </ul>
      <button onClick={onBuy} className="mt-4 h-12 w-full rounded-xl bg-night font-extrabold text-white">QPay-ээр авах</button>
    </section>
  );
}

function OwnerPanel({ view, pass, frameId, onFrame, onChanged, flash }: {
  view: TreeView; pass: boolean; frameId: string; onFrame: (id: string) => void; onChanged: () => Promise<void>; flash: (m: string) => void;
}) {
  const [email, setEmail] = useState(view.ownerEmail ?? "");
  const [busy, setBusy] = useState(false);
  const link = typeof window !== "undefined" ? `${window.location.origin}/t/${view.slug}` : `/t/${view.slug}`;

  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: "Миний гацуурт чимэглэл өлгөөрэй!", url: link });
      else { await navigator.clipboard.writeText(link); flash("Холбоос хуулагдлаа ✓"); }
    } catch { /* cancelled */ }
  }

  async function music(on: boolean) {
    await fetch(`/api/trees/${view.slug}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ musicEnabled: on }) });
    await onChanged();
  }

  async function sendEmail() {
    setBusy(true);
    const r = await fetch("/api/email/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: view.slug, email }) });
    const j = await r.json();
    setBusy(false);
    flash(r.ok ? `Имэйл илгээгдлээ ✓ (${j.included} мэндчилгээ)` : j.error);
  }

  return (
    <section className="candy space-y-5 rounded-3xl p-5 text-night shadow-xl">
      <div>
        <h2 className="font-display text-xl font-bold">Холбоосоо хуваалц</h2>
        <p className="mt-1 text-sm text-slate-600">Гэр бүл, найз нөхөддөө илгээгээд гацуураа хамтдаа чимэглээрэй.</p>
        <div className="mt-3 flex gap-2">
          <input readOnly value={link} onFocus={(e) => e.target.select()} className="h-12 min-w-0 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm" />
          <button onClick={share} className="h-12 shrink-0 rounded-xl bg-night px-4 font-bold text-white">Хуваалцах</button>
        </div>
      </div>

      <div>
        <h3 className="font-bold">Дэвсгэр</h3>
        <p className="text-sm text-slate-600">Дарж гацуур дээрээ туршиж үзээрэй — таалагдвал авна.</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {FRAMES.map((f) => {
            const owned = f.priceMNT === 0 || pass || view.unlockedFrameIds.includes(f.id);
            const shown = frameId === f.id;
            const active = view.activeFrameId === f.id;
            return (
              <button key={f.id} onClick={() => onFrame(f.id)} aria-pressed={shown}
                className={`overflow-hidden rounded-2xl text-left ring-2 transition ${shown ? "ring-gold" : "ring-slate-200 hover:ring-slate-300"}`}>
                <div className="relative h-16 overflow-hidden"><Scene id={f.id} /></div>
                <div className="p-2">
                  <div className="text-xs font-bold leading-tight">{f.name}</div>
                  <div className="text-xs font-extrabold text-pine">{active ? "Идэвхтэй" : owned ? "Сонгох" : shown ? "Туршиж байна" : `Туршиж үзэх · ${fmtMNT(f.priceMNT)}`}</div>
                </div>
              </button>
            );
          })}
        </div>
        {(pass || view.unlockedFrameIds.includes("musicbox")) && (
          <label className="mt-3 flex min-h-11 items-center gap-3 text-sm font-semibold">
            <input type="checkbox" checked={view.musicEnabled} onChange={(e) => music(e.target.checked)} className="h-5 w-5 accent-pine" />
            Хөгжмийн хайрцаг харуулах
          </label>
        )}
      </div>

      <div>
        <h3 className="font-bold">Имэйлээр хадгалах</h3>
        <p className="mt-1 text-sm text-slate-600">
          Эзэмшигчийн холбоос ирнэ — өөр утаснаас гацуураа нээх боломжтой. {pass ? "Бүх мэндчилгээ архивд орно." : "Нээгдсэн мэндчилгээнүүд хамт ирнэ."}
        </p>
        <div className="mt-2 flex gap-2">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@gmail.com" className="h-12 min-w-0 flex-1 rounded-xl border border-slate-300 px-3 text-base" />
          <button disabled={busy || !email} onClick={sendEmail} className="h-12 shrink-0 rounded-xl bg-pine px-4 font-bold text-white disabled:opacity-40">Илгээх</button>
        </div>
      </div>
    </section>
  );
}
