// 연말정산 미리보기: 총급여에서 결정세액과 환급(추가 납부) 예상까지.
//
// 근거와 확인 상태(2026-12-02):
// - 기본세율 소득세법 제55조: 2023-01-01 시행본 표(그 뒤 이 조문 개정 연혁 없음, casenote 기준). law.go.kr 최신 본문은 확인 못 함.
// - 근로소득세액공제 소득세법 제59조: ② 한도는 2026-01-01 시행 원문 확인. ① 공제율(130만원 이하 55%, 초과 30%)은 원문이 이미지라 2차 자료 기준.
// - 인적공제(제50·51조), 표준세액공제(제59조의4 ⑨ 13만원)는 2026-12-14 law.go.kr 원문 대조.
// - 표준세액공제는 특별소득공제(제52조: 건강·고용보험료, 전세대출·주택담보대출)나 특별세액공제·월세를 하나라도 신청하면 못 받는다(제59조의4 ⑨ 1호). 두 경우를 다 계산해 유리한 쪽을 쓴다.
// 신용카드·주택자금 등 복잡한 소득공제와 자녀·연금계좌·보험료·교육비 세액공제는 아직 계산하지 않고 직접 넣는 칸으로 받는다.

import { earnedIncomeAmount } from "./earned";

export interface YearEndInput {
  totalSalary: number;
  people: number; // 기본공제 인원(본인 포함)
  elderly: number; // 그중 70세 이상
  disabled: number; // 그중 장애인
  socialInsurance: number; // 본인이 낸 국민연금 + 건강(장기요양) + 고용보험 1년 합계
  nationalPension?: number; // 그중 국민연금(표준세액공제를 받아도 공제됨). 모르면 비움
  housingSpecial?: number; // otherDeduction 중 전세대출·주택담보대출 공제(제52조 ④⑤)
  otherDeduction: number; // 그 밖의 소득공제(신용카드 등, 주택자금 등) 직접 입력
  specialCredits: number; // 특별세액공제: 의료비 + 기부금 (+ 보험료·교육비) 세액공제 합
  rentCredit: number; // 월세 세액공제
  otherCredit: number; // 그 밖의 세액공제(자녀, 연금계좌 등) 직접 입력
  prepaid: number; // 이미 낸 소득세(급여명세서 매달 소득세 합계, 지방소득세 제외)
}

export interface YearEndResult {
  earnedIncome: number; // 근로소득금액
  personal: number; // 인적공제
  deductions: number; // 소득공제 합계
  taxBase: number; // 과세표준
  computedTax: number; // 산출세액
  earnedCredit: number; // 근로소득세액공제
  standardUsed: boolean; // 표준세액공제(13만원)를 쓰는 게 나은지
  credits: number; // 세액공제 합계(근로소득세액공제 제외)
  decidedTax: number; // 결정세액
  localTax: number; // 지방소득세(결정세액의 10%)
  balance: number; // 결정세액 - 기납부세액: 음수면 환급
  notes: string[];
}

const BRACKETS: [upTo: number, base: number, from: number, rate: number][] = [
  [14_000_000, 0, 0, 0.06],
  [50_000_000, 840_000, 14_000_000, 0.15],
  [88_000_000, 6_240_000, 50_000_000, 0.24],
  [150_000_000, 15_360_000, 88_000_000, 0.35],
  [300_000_000, 37_060_000, 150_000_000, 0.38],
  [500_000_000, 94_060_000, 300_000_000, 0.4],
  [1_000_000_000, 174_060_000, 500_000_000, 0.42],
  [Infinity, 384_060_000, 1_000_000_000, 0.45],
];

// 2022년 귀속까지의 세율(2022-12 개정 전). 경정청구 계산용.
const BRACKETS_2022: [upTo: number, base: number, from: number, rate: number][] = [
  [12_000_000, 0, 0, 0.06],
  [46_000_000, 720_000, 12_000_000, 0.15],
  [88_000_000, 5_820_000, 46_000_000, 0.24],
  [150_000_000, 15_900_000, 88_000_000, 0.35],
  [300_000_000, 37_600_000, 150_000_000, 0.38],
  [500_000_000, 94_600_000, 300_000_000, 0.4],
  [1_000_000_000, 174_600_000, 500_000_000, 0.42],
  [Infinity, 384_600_000, 1_000_000_000, 0.45],
];

export function incomeTax(taxBase: number, year = 2026): number {
  const b = Math.max(0, taxBase);
  const table = year <= 2022 ? BRACKETS_2022 : BRACKETS;
  const [, base, from, rate] = table.find(([upTo]) => b <= upTo)!;
  return Math.floor(base + (b - from) * rate);
}

export function earnedTaxCreditLimit(totalSalary: number): number {
  const s = totalSalary;
  if (s <= 33_000_000) return 740_000;
  if (s <= 70_000_000) return Math.max(660_000, Math.floor(740_000 - (s - 33_000_000) * 0.008));
  if (s <= 120_000_000) return Math.max(500_000, Math.floor(660_000 - (s - 70_000_000) / 2));
  return Math.max(200_000, Math.floor(500_000 - (s - 120_000_000) / 2));
}

export function earnedTaxCredit(computedTax: number, totalSalary: number): number {
  const t = Math.max(0, computedTax);
  const raw = t <= 1_300_000 ? t * 0.55 : 715_000 + (t - 1_300_000) * 0.3;
  return Math.floor(Math.min(raw, earnedTaxCreditLimit(totalSalary)));
}

export const STANDARD_CREDIT = 130_000;

export function yearEnd(x: YearEndInput): YearEndResult {
  const nz = (n: number) => Math.max(0, n || 0);
  const earnedIncome = earnedIncomeAmount(x.totalSalary);
  const people = Math.max(1, Math.floor(x.people || 1));
  const personal = people * 1_500_000 + nz(x.elderly) * 1_000_000 + nz(x.disabled) * 2_000_000;
  const all = personal + nz(x.socialInsurance) + nz(x.otherDeduction);
  // 표준세액공제를 고르면 못 받는 소득공제. 국민연금을 모르면 보험료 전부로 봐서 환급을 부풀리지 않는다.
  const special = nz(x.socialInsurance) - Math.min(nz(x.nationalPension ?? 0), nz(x.socialInsurance)) + nz(x.housingSpecial ?? 0);
  const itemized = nz(x.specialCredits) + nz(x.rentCredit);
  const calc = (deductions: number, credit: number) => {
    const taxBase = Math.max(0, earnedIncome - deductions);
    const computedTax = incomeTax(taxBase);
    const earnedCredit = earnedTaxCredit(computedTax, x.totalSalary);
    const credits = credit + nz(x.otherCredit);
    return { deductions, taxBase, computedTax, earnedCredit, credits, decidedTax: Math.max(0, computedTax - earnedCredit - credits) };
  };
  const byItem = calc(all, itemized);
  const byStandard = calc(all - special, STANDARD_CREDIT);
  const standardUsed = byStandard.decidedTax < byItem.decidedTax;
  const { deductions, taxBase, computedTax, earnedCredit, credits, decidedTax } = standardUsed ? byStandard : byItem;
  const localTax = Math.floor(decidedTax * 0.1);
  const balance = decidedTax - nz(x.prepaid);
  const notes = [
    "인적공제: 기본공제 1명당 150만원, 70세 이상 100만원, 장애인 200만원을 더했습니다. 부녀자·한부모 공제는 아직 넣지 않았습니다.",
    standardUsed
      ? "표준세액공제 13만원을 받는 쪽이 유리해 그렇게 계산했습니다. 이 경우 건강·고용보험료와 주택 대출 소득공제, 의료비·기부금·보험료·교육비·월세 공제는 받지 못합니다(소득세법 제59조의4 ⑨)."
      : "건강·고용보험료 등을 공제받아 표준세액공제 13만원은 넣지 않았습니다(둘 다 받을 수 없음, 소득세법 제59조의4 ⑨).",
    "신용카드 등 소득공제는 '카드' 화면에서 계산한 값이 들어갑니다. 주택자금 공제, 자녀·연금계좌·보험료·교육비 세액공제는 직접 넣은 금액만 반영합니다(간소화 자료 올리기가 되면 자동으로).",
    "세액공제가 산출세액보다 크면 결정세액은 0원이고, 남는 공제는 사라집니다.",
    "환급(추가 납부)되는 지방소득세는 위 금액의 10%가 따로 붙습니다.",
  ];
  return { earnedIncome, personal, deductions, taxBase, computedTax, earnedCredit, standardUsed, credits, decidedTax, localTax, balance, notes };
}
