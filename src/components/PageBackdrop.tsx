"use client";
import { Scene } from "./Scenes";
import { Snow } from "./TreeArt";

/** Full-page softened scene + falling snow behind everything. */
export function PageBackdrop({ id }: { id: string }) {
  return (
    <>
      <div className="fixed inset-0 -z-10 overflow-hidden bg-night" aria-hidden>
        <div className="absolute inset-[-24px] scale-105 blur-[6px]"><Scene id={id} /></div>
        <div className="absolute inset-0 bg-gradient-to-b from-[#0b1f38]/40 via-[#0b1f38]/10 to-[#0b1f38]/50" />
      </div>
      <div className="pointer-events-none fixed inset-0 -z-[5]"><Snow count={45} /></div>
    </>
  );
}
