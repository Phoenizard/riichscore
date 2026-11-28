import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "RiichScore · 立直记分",
  description: "线下半庄记分册 · 三麻与四麻排行榜、对局记录、规则速查",
  icons: { icon: "/favicon.svg" },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
