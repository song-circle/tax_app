import type { CapacitorConfig } from "@capacitor/cli";

// 웹과 같은 정적 결과물(out/)을 폰 앱으로 감싼다. 자료는 앱 안 저장소에만 남는다.
const config: CapacitorConfig = {
  appId: "kr.songcircle.taxapp",
  appName: "내 세금 한눈에",
  webDir: "out",
  server: { androidScheme: "https" },
};

export default config;
