import { ImageResponse } from "next/og";
import { readFile } from "fs/promises";
import { join } from "path";

// Shared renderer for Facebook / Messenger / Instagram link previews (1200×630).

const DISPLAY = "Comfortaa, ComfortaaX, ComfortaaL";
const BODY = "Nunito, NunitoX, NunitoL";

export const OG_SIZE = { width: 1200, height: 630 };

const root = process.cwd();
const font = (f: string) => readFile(join(root, "src/assets/fonts", f));

async function fonts() {
  const [cy, cyx, la, n8c, n8x, n8l, n6c, n6x, n6l] = await Promise.all([
    font("comfortaa-cyrillic-700-normal.woff"), font("comfortaa-cyrillic-ext-700-normal.woff"), font("comfortaa-latin-700-normal.woff"),
    font("nunito-cyrillic-800-normal.woff"), font("nunito-cyrillic-ext-800-normal.woff"), font("nunito-latin-800-normal.woff"),
    font("nunito-cyrillic-600-normal.woff"), font("nunito-cyrillic-ext-600-normal.woff"), font("nunito-latin-600-normal.woff"),
  ]);
  return [
    // each unicode subset gets its own family name so glyph fallback works (Ө Ү live in cyrillic-ext, digits in latin)
    { name: "Comfortaa", data: cy, weight: 700 as const }, { name: "ComfortaaX", data: cyx, weight: 700 as const }, { name: "ComfortaaL", data: la, weight: 700 as const },
    { name: "Nunito", data: n8c, weight: 800 as const }, { name: "NunitoX", data: n8x, weight: 800 as const }, { name: "NunitoL", data: n8l, weight: 800 as const },
    { name: "Nunito", data: n6c, weight: 600 as const }, { name: "NunitoX", data: n6x, weight: 600 as const }, { name: "NunitoL", data: n6l, weight: 600 as const },
  ];
}

async function treeImage(style: string) {
  const file = style === "white" ? "tree-white.jpg" : "tree-classic.jpg";
  const buf = await readFile(join(root, "public/og", file));
  return `data:image/jpeg;base64,${buf.toString("base64")}`;
}

export async function renderOg({ kicker, title, subtitle, cta, style = "classic" }: {
  kicker: string; title: string; subtitle: string; cta: string; style?: string;
}) {
  const [f, tree] = await Promise.all([fonts(), treeImage(style)]);
  const stripe = "repeating-linear-gradient(-45deg, #d62839 0 18px, #fffaf2 18px 36px)";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "linear-gradient(135deg,#071530 0%,#123a66 60%,#1d4d36 100%)", fontFamily: BODY }}>
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 14, backgroundImage: stripe, display: "flex" }} />
        <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 14, backgroundImage: stripe, display: "flex" }} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: 650, padding: "40px 20px 40px 64px" }}>
          <div style={{ display: "flex", color: "#e9b949", fontSize: 30, fontWeight: 800, fontFamily: DISPLAY }}>{kicker}</div>
          <div style={{ display: "flex", color: "#ffffff", fontSize: title.length > 40 ? 52 : 60, lineHeight: 1.12, fontFamily: DISPLAY, marginTop: 18 }}>{title}</div>
          <div style={{ display: "flex", color: "#ffe9b0", fontSize: 30, fontWeight: 600, marginTop: 22, lineHeight: 1.3 }}>{subtitle}</div>
          <div style={{ display: "flex", marginTop: 34 }}>
            <div style={{ display: "flex", background: "#d62839", color: "#fff", fontSize: 30, fontWeight: 800, padding: "16px 34px", borderRadius: 999, boxShadow: "0 8px 0 #8c1426" }}>{cta}</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 550, padding: "36px 48px 36px 0" }}>
          <div style={{ display: "flex", width: 462, height: 554, borderRadius: 36, overflow: "hidden", border: "6px solid rgba(255,255,255,.85)", boxShadow: "0 30px 60px rgba(0,0,0,.45)" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={tree} width={450} height={540} style={{ objectFit: "cover" }} alt="" />
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: f }
  );
}
