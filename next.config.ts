import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 서버 없이 정적 파일로 내보낸다: 웹(정적 호스팅)과 폰 앱(Capacitor)이 같은 결과물을 쓴다.
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  // GitHub Pages는 song-circle.github.io/tax_app/ 아래에 올라가므로 웹 배포 때만 경로를 붙인다(폰 앱은 붙이지 않음).
  basePath: process.env.PAGES_BASE_PATH || undefined,
};

export default nextConfig;
