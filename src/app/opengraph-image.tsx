import { renderOg, OG_SIZE } from "@/lib/og";

export const alt = "Миний Гацуур — шинэ жилийн мэндчилгээний гацуур";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderOg({
    kicker: "Миний Гацуур",
    title: "Хайртай хүмүүсийнхээ мэндчилгээг гацуур дээрээ цуглуул",
    subtitle: "Бүх мэндчилгээ шинэ оны 00:00 цагт нээгдэнэ",
    cta: "Гацуураа үнэгүй үүсгэх",
  });
}
