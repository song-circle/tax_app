import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Link from "next/link";
import { Nav } from "./ui";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "내 세금 한눈에",
  description: "내 세금 찾기와 공제 계산. 자료는 내 기기에만 저장됩니다.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Nav />
        <main className="mx-auto w-full max-w-5xl p-4 sm:p-6">{children}</main>
        <footer className="mx-auto mt-auto flex w-full flex-wrap max-w-5xl gap-4 px-4 py-6 text-xs text-zinc-500 sm:px-6">
          <Link href="/beta/" className="whitespace-nowrap underline">플레이스토어 테스터 모집</Link>
          <Link href="/privacy/" className="whitespace-nowrap underline">개인정보처리방침</Link>
          <span>참고용 계산이며 세무 상담이 아닙니다.</span>
        </footer>
      </body>
    </html>
  );
}
