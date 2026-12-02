// 기부금 세액공제 (소득세법 제59조의4 ④).
// 확인한 조문: 2026-01-01 시행본. 정치자금·고향사랑기부금(조세특례제한법)은 따로 계산해야 해서 여기 넣지 않는다.

export interface DonationInput {
  incomeAmount: number; // 종합소득금액 (근로소득만 있으면 근로소득금액)
  special: number; // 특례기부금: 국가·지자체, 재난 구호, 대학 등
  general: number; // 일반기부금 중 종교단체가 아닌 곳 (사회복지법인, 공익법인 등)
  religious: number; // 일반기부금 중 종교단체
}

export interface DonationResult {
  specialAllowed: number;
  generalAllowed: number; // 한도 적용 뒤 일반기부금(종교 포함)
  base: number; // 공제 대상 합계
  credit: number;
  overLimit: number; // 한도를 넘어 올해 공제받지 못한 금액(다음 해로 이월될 수 있음)
  notes: string[];
}

export const DONATION_LAW = {
  article: "소득세법 제59조의4 제4항",
  url: "https://www.law.go.kr/법령/소득세법/제59조의4",
  checkedAt: "2026-12-02",
};

export function donationCredit(x: DonationInput): DonationResult {
  const nz = (n: number) => Math.max(0, n || 0);
  const income = nz(x.incomeAmount);
  // 특례기부금은 소득금액 한도(제34조), 일반기부금은 특례를 뺀 소득금액의 30%(종교단체가 있으면 10% + 20%와 비종교분 중 작은 값).
  const specialAllowed = Math.min(nz(x.special), income);
  const rest = income - specialAllowed;
  let generalLimit: number;
  if (nz(x.religious) > 0) {
    generalLimit = Math.floor(rest * 0.1) + Math.min(Math.floor(rest * 0.2), nz(x.general));
  } else {
    generalLimit = Math.floor(rest * 0.3);
  }
  const generalWanted = nz(x.general) + nz(x.religious);
  const generalAllowed = Math.min(generalWanted, generalLimit);
  const base = specialAllowed + generalAllowed;
  const credit = Math.floor(Math.min(base, 10_000_000) * 0.15 + Math.max(0, base - 10_000_000) * 0.3);
  const overLimit = nz(x.special) + generalWanted - base;
  const notes = [
    "1,000만원까지 15%, 넘는 부분은 30%입니다.",
    "기부금 영수증이 있어야 합니다. 간소화 자료에 없는 단체(교회 등)는 직접 영수증을 받아 회사에 냅니다.",
    "정치자금(10만원까지 거의 전액)과 고향사랑기부금은 다른 법으로 따로 공제되어 여기에 넣지 않습니다.",
  ];
  if (overLimit > 0) notes.push("한도를 넘은 금액은 올해 공제되지 않고 10년 안에 이월해 공제받을 수 있습니다(회사에 이월 명세를 냅니다).");
  return { specialAllowed, generalAllowed, base, credit, overLimit, notes };
}
