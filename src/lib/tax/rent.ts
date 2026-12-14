// 월세 세액공제 계산 (조세특례제한법 제95조의2).
//
// 계산은 이 코드가 하고, 확인할 수 없는 요건은 '확인 필요'로 돌려준다.
// 기준: 2026년 귀속(시행 2026-09-18 조문 ①항 확인). 2025-12-23 개정으로
// 생긴 ②항(공제받은 세대주의 배우자도 주소를 달리하는 등 요건이면 추가 공제, 부부 합산 1천만원)은 원문 확인(2026-12-14), 계산에는 넣지 않고 안내만.

import { earnedIncomeAmount } from "./earned";

export interface RentPayment {
  month: string; // YYYY-MM
  amount: number; // 실제 낸 월세(관리비 제외), 원
}

export interface RentInput {
  year: number; // 귀속연도
  totalSalary: number; // 총급여(연봉에서 비과세 소득 뺀 금액), 원
  // 종합소득금액. 근로소득만 있으면 비워 두고 총급여로 계산한다.
  comprehensiveIncome?: number;
  homeless: boolean | null; // 12월 31일 기준 세대 전원이 무주택
  householdHead: boolean | null; // 세대주 (아니면 세대주가 주택 관련 공제를 받지 않은 세대원)
  headClaimsHousing?: boolean | null; // 세대원일 때: 세대주가 주택 관련 공제를 받는가
  smallHouse: boolean | null; // 국민주택규모(85㎡) 이하 또는 기준시가 4억원 이하
  addressMatches: boolean | null; // 주민등록 주소가 임대차계약서 주소와 같음
  contractInMyName: boolean | null; // 계약자가 본인(또는 기본공제 대상자)
  payments: RentPayment[];
  subsidy?: number; // 국가·지자체에서 지원받은 월세(청년월세 지원 등), 공제에서 뺀다
}

export type CheckState = "ok" | "fail" | "unknown";

export interface RentCheck {
  label: string;
  state: CheckState;
  note: string;
}

export interface RentResult {
  eligible: CheckState; // ok: 받을 수 있음 / fail: 못 받음 / unknown: 확인할 것이 남음
  checks: RentCheck[];
  paid: number; // 올해 낸 월세 합계
  eligibleRent: number; // 공제 대상 월세(지원금 빼고 1천만원 한도)
  rate: number; // 0.15 또는 0.17
  credit: number; // 예상 세액공제액
  comprehensiveIncome: number;
  notes: string[];
}

export const RENT_LAW = {
  article: "조세특례제한법 제95조의2",
  url: "https://www.law.go.kr/법령/조세특례제한법/제95조의2",
  checkedAt: "2026-12-02",
  salaryLimit: 80_000_000,
  incomeLimit: 70_000_000,
  highRateSalary: 55_000_000,
  highRateIncome: 45_000_000,
  rentCap: 10_000_000,
};

// 지난 연도(경정청구용) 기준. 2023년 이전은 2차 자료 대조라 확인이 더 필요하다.
export interface RentRule {
  salaryLimit: number;
  incomeLimit: number;
  rentCap: number;
  highRateSalary: number;
  highRateIncome: number;
  low: number; // 기본 공제율
  high: number; // 소득이 낮을 때 공제율
  verified: boolean; // 조문 원문으로 확인했는지
}

export function rentRule(year: number): RentRule {
  if (year >= 2024)
    return { salaryLimit: 80_000_000, incomeLimit: 70_000_000, rentCap: 10_000_000, highRateSalary: 55_000_000, highRateIncome: 45_000_000, low: 0.15, high: 0.17, verified: year >= 2026 };
  if (year >= 2022)
    return { salaryLimit: 70_000_000, incomeLimit: 60_000_000, rentCap: 7_500_000, highRateSalary: 55_000_000, highRateIncome: 45_000_000, low: 0.15, high: 0.17, verified: false };
  return { salaryLimit: 70_000_000, incomeLimit: 60_000_000, rentCap: 7_500_000, highRateSalary: 55_000_000, highRateIncome: 40_000_000, low: 0.1, high: 0.12, verified: false };
}

function yes(v: boolean | null | undefined, label: string, okNote: string, failNote: string, unknownNote: string): RentCheck {
  if (v === true) return { label, state: "ok", note: okNote };
  if (v === false) return { label, state: "fail", note: failNote };
  return { label, state: "unknown", note: unknownNote };
}

export function rentCredit(input: RentInput): RentResult {
  const L = rentRule(input.year);
  const capText = `${L.rentCap / 10_000}만원`;
  const income = input.comprehensiveIncome ?? earnedIncomeAmount(input.totalSalary);
  const checks: RentCheck[] = [];
  const won = (n: number) => `${new Intl.NumberFormat("ko-KR").format(n)}원`;

  checks.push(
    input.totalSalary <= L.salaryLimit
      ? { label: `총급여 ${L.salaryLimit / 10_000_000}천만원 이하`, state: "ok", note: `총급여 ${won(input.totalSalary)}` }
      : { label: `총급여 ${L.salaryLimit / 10_000_000}천만원 이하`, state: "fail", note: `총급여 ${won(input.totalSalary)} — 기준 초과` },
  );
  checks.push(
    income <= L.incomeLimit
      ? { label: `종합소득금액 ${L.incomeLimit / 10_000_000}천만원 이하`, state: "ok", note: `종합소득금액 ${won(income)}` }
      : { label: `종합소득금액 ${L.incomeLimit / 10_000_000}천만원 이하`, state: "fail", note: `종합소득금액 ${won(income)} — 기준 초과` },
  );
  checks.push(yes(input.homeless, "12월 31일 기준 세대 전원 무주택", "무주택", "집이 있는 세대는 받을 수 없습니다", "12월 31일에 세대원 누구도 집이 없는지 확인하세요"));
  if (input.householdHead === false) {
    checks.push(
      yes(
        input.headClaimsHousing === undefined || input.headClaimsHousing === null ? null : !input.headClaimsHousing,
        "세대원 신청 조건",
        "세대주가 주택 관련 공제를 받지 않아 세대원이 받을 수 있습니다",
        "세대주가 주택 관련 공제(월세·주택자금 등)를 받으면 세대원은 받을 수 없습니다",
        "세대원은 세대주가 주택 관련 공제를 받지 않을 때만 받을 수 있습니다. 세대주에게 확인하세요",
      ),
    );
  } else {
    checks.push(yes(input.householdHead, "세대주", "세대주", "", "주민등록등본에서 세대주인지 확인하세요"));
  }
  checks.push(yes(input.smallHouse, "집 크기·가격", "85㎡ 이하 또는 기준시가 4억원 이하", "85㎡ 초과이면서 기준시가 4억원 초과인 집은 대상이 아닙니다", "전용면적 85㎡ 이하이거나 기준시가 4억원 이하인지 확인하세요(계약서·건축물대장)"));
  checks.push(yes(input.addressMatches, "전입신고 주소", "계약서 주소와 같음", "주민등록 주소가 계약서 주소와 같아야 합니다", "주민등록등본 주소가 계약서 주소와 같은지 확인하세요"));
  checks.push(yes(input.contractInMyName, "계약자", "본인(또는 기본공제 대상자) 명의", "계약자가 본인이나 기본공제 대상자가 아니면 받을 수 없습니다", "계약서의 임차인이 본인인지 확인하세요"));

  const paid = input.payments.filter((p) => p.month.startsWith(`${input.year}-`)).reduce((a, p) => a + Math.max(0, p.amount), 0);
  const subsidy = Math.max(0, input.subsidy ?? 0);
  const eligibleRent = Math.min(Math.max(0, paid - subsidy), L.rentCap);
  const rate = input.totalSalary <= L.highRateSalary && income <= L.highRateIncome ? L.high : L.low;

  const states = checks.map((c) => c.state);
  const eligible: CheckState = states.includes("fail") ? "fail" : states.includes("unknown") ? "unknown" : "ok";
  const credit = eligible === "fail" ? 0 : Math.floor(eligibleRent * rate);

  const notes = [
    `공제율 ${Math.round(rate * 100)}%: 총급여 5,500만원 이하이면서 종합소득금액 ${L.highRateIncome / 10_000}만원 이하면 ${Math.round(L.high * 100)}%, 아니면 ${Math.round(L.low * 100)}%.`,
    "공제액은 낸 세금(산출세액)에서 빠지므로, 낼 세금이 공제액보다 적으면 그만큼만 줄어듭니다.",
    "관리비는 월세에 들어가지 않습니다. 계약서에 월세와 관리비가 나뉘어 있으면 월세만 적으세요.",
  ];
  if (paid - subsidy > L.rentCap) notes.push(`월세는 1년에 ${capText}까지만 공제 대상입니다(낸 금액 ${won(paid - subsidy)}).`);
  if (!L.verified && input.year < 2026) notes.push(`${input.year}년 기준(한도·공제율)은 법 조문 원문이 아니라 2차 자료로 맞춘 값입니다.`);
  if (subsidy > 0) notes.push(`국가·지자체 지원금 ${won(subsidy)}은 공제 대상에서 뺐습니다.`);
  notes.push("2026년부터 세대주가 월세 공제를 받고, 배우자도 주소를 달리하는 등 요건을 갖추면 배우자도 따로 공제받을 수 있습니다(부부 월세 합계 1천만원까지). 이 앱은 한 사람 기준으로만 계산합니다.");

  return { eligible, checks, paid, eligibleRent, rate, credit, comprehensiveIncome: income, notes };
}
