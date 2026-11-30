// Single source of truth for everything that has a price.
// Prices are ALWAYS read from here on the server — never trusted from the client.

export type OrnamentCategory = "classic" | "shiny" | "love" | "fun" | "luck";
export type OrnamentShape =
  | "ball" | "star" | "heart" | "gift" | "bell" | "snowflake" | "candy" | "coin"
  | "lantern" | "crown" | "snowman" | "globe" | "orb" | "wing" | "bear" | "deer"
  | "firework" | "ulzii" | "moon" | "sun";
export type OrnamentEffect = "none" | "glow" | "sparkle" | "swing" | "pulse";

export interface Ornament {
  id: string;
  name: string;
  category: OrnamentCategory;
  priceMNT: number; // 500 – 3,000 (no free ornaments)
  shape: OrnamentShape;
  colors: [string, string]; // [main, accent]
  effect: OrnamentEffect;
  badge?: string;
}

export const CATEGORIES: { id: OrnamentCategory; label: string }[] = [
  { id: "classic", label: "Классик & Бэлэг" },
  { id: "shiny", label: "Гялалзсан & Гэрэлтдэг" },
  { id: "love", label: "Хайр & Гэр бүл" },
  { id: "fun", label: "Хөгжилтэй & Амьтад" },
  { id: "luck", label: "Аз & Шинэ Эхлэл" },
];

export const PRICE_TIERS = [
  { id: "500-800", label: "500–800₮", min: 500, max: 800 },
  { id: "1000-1500", label: "1,000–1,500₮", min: 1000, max: 1500 },
  { id: "2000-3000", label: "2,000–3,000₮", min: 2000, max: 3000 },
] as const;

export const ORNAMENTS: Ornament[] = [
  // Классик & Бэлэг
  { id: "red-ball", name: "Улаан бөмбөлөг", category: "classic", priceMNT: 500, shape: "ball", colors: ["#d62839", "#ffd166"], effect: "none" },
  { id: "candy-cane", name: "Чихэр таяг", category: "classic", priceMNT: 800, shape: "candy", colors: ["#ffffff", "#e63946"], effect: "swing" },
  { id: "gold-ball", name: "Алтан бөмбөлөг", category: "classic", priceMNT: 800, shape: "ball", colors: ["#e9b949", "#fff3c4"], effect: "sparkle" },
  { id: "gift-box", name: "Бэлгийн хайрцаг", category: "classic", priceMNT: 1000, shape: "gift", colors: ["#2a9d8f", "#ffd166"], effect: "none" },
  { id: "jingle-bell", name: "Жингэнэх хонх", category: "classic", priceMNT: 1000, shape: "bell", colors: ["#f4a261", "#9c4a1a"], effect: "swing" },
  { id: "silver-bell", name: "Мөнгөн хонх", category: "classic", priceMNT: 1500, shape: "bell", colors: ["#cfd8e3", "#5d6b7e"], effect: "swing" },
  { id: "star-topper", name: "Алтан од (оройн)", category: "classic", priceMNT: 3000, shape: "star", colors: ["#ffd23f", "#fff8d6"], effect: "glow", badge: "Оройн" },

  // Гялалзсан & Гэрэлтдэг
  { id: "snowflake", name: "Цасан ширхэг", category: "shiny", priceMNT: 500, shape: "snowflake", colors: ["#e6f4ff", "#7cc4f5"], effect: "none" },
  { id: "crystal-flake", name: "Болор цасан ширхэг", category: "shiny", priceMNT: 1000, shape: "snowflake", colors: ["#b8f2ff", "#ffffff"], effect: "sparkle" },
  { id: "lantern", name: "Гэрэлт дэнлүү", category: "shiny", priceMNT: 1500, shape: "lantern", colors: ["#ff9f1c", "#ffe8a3"], effect: "glow" },
  { id: "sparkler", name: "Салют оч", category: "shiny", priceMNT: 1500, shape: "firework", colors: ["#ff4d6d", "#ffd166"], effect: "sparkle" },
  { id: "crescent", name: "Мөнгөн саран", category: "shiny", priceMNT: 2000, shape: "moon", colors: ["#e8eefc", "#8ea7e9"], effect: "glow" },
  { id: "snowglobe", name: "Болор цасан бөмбөг", category: "shiny", priceMNT: 2000, shape: "globe", colors: ["#a8dadc", "#1d3557"], effect: "sparkle", badge: "Шинэ" },
  { id: "aurora-orb", name: "Туйлын гэрэл бөмбөг", category: "shiny", priceMNT: 2500, shape: "orb", colors: ["#3ddc97", "#7b2cbf"], effect: "glow", badge: "Онцгой" },

  // Хайр & Гэр бүл
  { id: "red-heart", name: "Улаан зүрх", category: "love", priceMNT: 800, shape: "heart", colors: ["#e63946", "#ffb3c1"], effect: "pulse" },
  { id: "family-ball", name: "Гэр бүлийн бөмбөлөг", category: "love", priceMNT: 1000, shape: "ball", colors: ["#ff8fab", "#fff0f3"], effect: "none" },
  { id: "pink-heart", name: "Ягаан зүрх", category: "love", priceMNT: 1000, shape: "heart", colors: ["#ff70a6", "#ffd6e7"], effect: "pulse" },
  { id: "glow-heart", name: "Гэрэлтэх зүрх", category: "love", priceMNT: 1500, shape: "heart", colors: ["#ff3864", "#ffe066"], effect: "glow" },
  { id: "teddy", name: "Бамбарууш", category: "love", priceMNT: 2000, shape: "bear", colors: ["#b5835a", "#f3d5b5"], effect: "swing" },
  { id: "angel-wing", name: "Сахиусны далавч", category: "love", priceMNT: 2000, shape: "wing", colors: ["#ffffff", "#ffd166"], effect: "glow" },

  // Хөгжилтэй & Амьтад
  { id: "blue-ball", name: "Цэнхэр бөмбөлөг", category: "fun", priceMNT: 500, shape: "ball", colors: ["#3a86ff", "#caf0f8"], effect: "none" },
  { id: "pink-candy", name: "Ягаан чихэр", category: "fun", priceMNT: 1000, shape: "candy", colors: ["#ffffff", "#ff70a6"], effect: "swing" },
  { id: "snowman", name: "Цасан хүн", category: "fun", priceMNT: 1000, shape: "snowman", colors: ["#ffffff", "#e63946"], effect: "swing" },
  { id: "reindeer", name: "Цаа буга", category: "fun", priceMNT: 1500, shape: "deer", colors: ["#9c6644", "#e63946"], effect: "swing" },
  { id: "little-bear", name: "Цагаан баавгай", category: "fun", priceMNT: 1500, shape: "bear", colors: ["#f1f5f9", "#94a3b8"], effect: "swing" },

  // Аз & Шинэ Эхлэл
  { id: "lucky-bell", name: "Азын хонх", category: "luck", priceMNT: 1000, shape: "bell", colors: ["#ffd23f", "#b8860b"], effect: "swing" },
  { id: "lucky-coin", name: "Азын зоос", category: "luck", priceMNT: 1000, shape: "coin", colors: ["#e9b949", "#8a6100"], effect: "sparkle" },
  { id: "ulzii", name: "Өлзий хээ", category: "luck", priceMNT: 1500, shape: "ulzii", colors: ["#d62839", "#ffd166"], effect: "none" },
  { id: "new-sun", name: "Шинэ нар", category: "luck", priceMNT: 1500, shape: "sun", colors: ["#ffb703", "#fb8500"], effect: "glow" },
  { id: "gold-lantern", name: "Алтан дэнлүү", category: "luck", priceMNT: 2500, shape: "lantern", colors: ["#ffd23f", "#d62839"], effect: "glow" },
  { id: "crown", name: "Хаан титэм", category: "luck", priceMNT: 3000, shape: "crown", colors: ["#ffd23f", "#d62839"], effect: "sparkle", badge: "Хамгийн үнэтэй" },
];

export type TreeStyle = "classic" | "white" | "snowy" | "pastel" | "midnight";
export const TREE_STYLES: { id: TreeStyle; label: string; colors: [string, string, string] }[] = [
  { id: "classic", label: "Сонгодог ногоон", colors: ["#1f7a4d", "#2d9d63", "#3fbf7f"] },
  { id: "white", label: "Цагаан", colors: ["#b9c8d8", "#e4edf5", "#ffffff"] },
  { id: "snowy", label: "Цастай", colors: ["#2f6e5a", "#4f9a82", "#dff3ee"] },
  { id: "pastel", label: "Пастел", colors: ["#7fb7a4", "#a7d3c3", "#f6d6e3"] },
  { id: "midnight", label: "Шөнийн хөх", colors: ["#173a5e", "#24578a", "#3b7cc4"] },
];

export interface Frame {
  id: string;
  name: string;
  priceMNT: number;
  bg: string; // CSS background
  border: string; // CSS border/frame look
  music?: boolean;
}

export const FRAMES: Frame[] = [
  { id: "winter", name: "Энгийн өвөл", priceMNT: 0, bg: "linear-gradient(#0e2a47,#24507a 60%,#e9f1f7 60.5%)", border: "none" },
  { id: "window", name: "Цастай цонх", priceMNT: 1000, bg: "linear-gradient(#173b5c,#3c6e96 62%,#f4f8fb 62.5%)", border: "none" },
  { id: "musicbox", name: "Хөгжмийн хайрцаг", priceMNT: 1000, bg: "linear-gradient(#3b1f4a,#6d3b7c 62%,#f3e3d3 62.5%)", border: "none", music: true },
  { id: "fireplace", name: "Дулаан задгай зуух", priceMNT: 1500, bg: "linear-gradient(#4a1e12,#8c3b1f 60%,#5b3a29 60.5%)", border: "none" },
  { id: "golden", name: "Алтан тансаг хүрээ", priceMNT: 2000, bg: "linear-gradient(#1b1405,#3d2c0a 62%,#f1e3b8 62.5%)", border: "10px double #e9b949" },
  { id: "aurora", name: "Туйлын гэрэлт шөнө", priceMNT: 3000, bg: "linear-gradient(160deg,#04121f,#0b3d3a 35%,#3a1f6b 65%,#e8f0f7 65.5%)", border: "none" },
];

export const MAX_ORNAMENTS_PER_MESSAGE = 12;

export const EARLY_UNLOCK_PRICE = 1000; // per single message
export const NEW_TREE_PRICE = 2000; // first tree is free, every extra tree costs this
export const ALL_ACCESS_PRICE = 25000; // change here to adjust the pass price everywhere

export const getOrnament = (id: string) => ORNAMENTS.find((o) => o.id === id);
export const getFrame = (id: string) => FRAMES.find((f) => f.id === id);

export const fmtMNT = (n: number) => (n === 0 ? "0₮" : `${n.toLocaleString("en-US")}₮`);
