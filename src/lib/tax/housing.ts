// 주택자금 소득공제: 주택청약종합저축(조세특례제한법 제87조 ②, 2026-01-01 시행본 확인),
// 전세대출 원리금 상환액(소득세법 제52조 ④), 주택담보대출 이자(제52조 ⑤⑥).
// 제52조는 casenote 2024-01-01 시행본 기준이라 그 뒤 개정 여부는 확인하지 못했다.

export type MortgageTier = "none" | "t2000" | "t1800" | "t800" | "t600";

export interface HousingInput {
  totalSalary: number;
  homelessHead: boolean | null; // 무주택 세대의 세대주(청약은 세대주의 배우자도)
  subscription: number; // 주택청약종합저축 납입액
  leaseRepay: number; // 전세자금대출 원리금 상환액(국민주택규모 이하, 금융기관 대출)
  mortgageInterest: number; // 장기주택저당차입금 이자 상환액
  tier: MortgageTier; // 주택담보대출 조건
}

export interface HousingResult {
  subscription: number;
  lease: number;
  mortgage: number;
  deduction: number;
  notes: string[];
}

export const TIER_LIMIT: Record<MortgageTier, number> = {
  none: 8_000_000,
  t2000: 20_000_000, // 15년 이상 + 고정금리 + 비거치식 분할상환
  t1800: 18_000_000, // 15년 이상 + 고정금리 또는 비거치식
  t800: 8_000_000, // 15년 이상(그 밖)
  t600: 6_000_000, // 10년 이상 + 고정금리 또는 비거치식
};

export const HOUSING_LAW = {
  article: "조세특례제한법 제87조, 소득세법 제52조",
  url: "https://www.law.go.kr/법령/조세특례제한법/제87조",
  checkedAt: "2026-12-02",
};

export function housingDeduction(x: HousingInput): HousingResult {
  const nz = (n: number) => Math.max(0, n || 0);
  const ok = x.homelessHead === true;
  const subscription = ok && x.totalSalary <= 70_000_000 ? Math.floor(Math.min(nz(x.subscription), 3_000_000) * 0.4) : 0;
  const leaseRaw = ok ? Math.floor(nz(x.leaseRepay) * 0.4) : 0;
  // 청약 + 전세대출 합계 400만원
  const first = Math.min(subscription + leaseRaw, 4_000_000);
  const lease = first - subscription;
  // 주택담보대출 이자까지 합쳐 조건별 한도(기본 800만원)
  const limit = TIER_LIMIT[x.tier];
  const mortgage = x.tier === "none" ? 0 : Math.max(0, Math.min(nz(x.mortgageInterest), limit - first));
  const deduction = first + mortgage; // first는 400만원 이하라 어떤 한도(최소 600만원)보다 작다
  const notes = [
    "청약저축: 총급여 7천만원 이하, 무주택 세대의 세대주(또는 배우자), 연 300만원까지 40%. 다음 해 2월 말까지 은행에 '무주택 확인서'를 내야 합니다.",
    "전세대출 원리금: 무주택 세대주, 국민주택규모 이하, 금융기관(또는 요건을 갖춘 개인) 대출. 40%이고 청약저축과 합쳐 400만원까지.",
    "주택담보대출 이자: 취득 당시 기준시가 6억원 이하, 상환기간·고정금리·분할상환 조건에 따라 한도 600만~2,000만원(위 공제와 합쳐서).",
    "청약통장을 5년 안에 해지하면(당첨 등 제외) 공제받은 세금을 다시 낼 수 있습니다.",
    "소득세법 제52조는 2024년 시행본까지만 확인했습니다.",
  ];
  if (!ok) notes.unshift("무주택 세대주가 아니면 청약저축·전세대출 공제를 받을 수 없습니다(세대주 '예'를 고르면 계산합니다).");
  return { subscription, lease, mortgage, deduction, notes };
}
