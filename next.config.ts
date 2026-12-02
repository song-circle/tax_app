import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 서버 없이 정적 파일로 내보낸다: 웹(정적 호스팅)과 폰 앱(Capacitor)이 같은 결과물을 쓴다.
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
