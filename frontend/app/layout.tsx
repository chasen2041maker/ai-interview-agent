import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NLP 面试 Agent",
  description: "高质量 NLP / 大模型模拟面试、评分与复盘助手",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
