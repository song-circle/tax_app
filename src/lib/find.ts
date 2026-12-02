// '내 세금 찾기': 한 번씩 직접 확인할 곳. 공식 사이트에서 본인 인증 후 조회하고,
// 나온 내역은 '내 내역'에 적어 두면 한눈에 화면에 모인다.

export interface FindPlace {
  id: string;
  title: string;
  why: string;
  where: string; // 메뉴 경로(사이트 개편으로 바뀔 수 있음)
  href: string;
  every: string; // 얼마나 자주
}

export const FIND_PLACES: FindPlace[] = [
  {
    id: "hometax-refund",
    title: "안 찾아간 국세 환급금",
    why: "환급이 결정됐는데 계좌가 없거나 주소가 바뀌어 못 받은 돈. 5년이 지나면 국고로 넘어갑니다.",
    where: "홈택스 > 조회/발급 > 세금신고납부 > 국세환급금 찾기",
    href: "https://hometax.go.kr",
    every: "1년에 한 번",
  },
  {
    id: "wetax-refund",
    title: "안 찾아간 지방세 환급금",
    why: "자동차세·재산세를 두 번 냈거나 차를 팔아 남은 돈 등.",
    where: "위택스 > 환급신청 > 지방세 환급금 조회",
    href: "https://www.wetax.go.kr",
    every: "1년에 한 번",
  },
  {
    id: "wetax-bills",
    title: "지방세 고지·체납",
    why: "자동차세(6·12월), 재산세(7·9월), 주민세(8월). 체납되면 가산금이 붙습니다.",
    where: "위택스 > 납부 > 지방세 납부",
    href: "https://www.wetax.go.kr",
    every: "고지 달마다",
  },
  {
    id: "hometax-bills",
    title: "국세 고지·체납",
    why: "고지서를 못 받았어도 내야 할 세금이 있을 수 있습니다.",
    where: "홈택스 > 납부·고지·환급 > 세금납부 > 납부할 세액 조회",
    href: "https://hometax.go.kr",
    every: "분기에 한 번",
  },
  {
    id: "hometax-withholding",
    title: "지난해 원천징수영수증(연말정산 결과)",
    why: "총급여·결정세액·반영된 공제를 확인. 빠진 공제가 있으면 5년 안에 경정청구로 돌려받을 수 있습니다.",
    where: "홈택스 > 조회/발급 > 지급명세서 등 제출내역",
    href: "https://hometax.go.kr",
    every: "매년 3월 이후",
  },
];

// 확인한 지 1년이 지나면 다시 확인할 차례로 본다.
export function due(checkedAt: string | undefined, today = new Date()): boolean {
  if (!checkedAt) return true;
  const t = new Date(`${checkedAt}T00:00:00+09:00`).getTime();
  return today.getTime() - t > 365 * 86_400_000;
}
