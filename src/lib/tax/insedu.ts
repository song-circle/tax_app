// 보험료·교육비 세액공제 (소득세법 제59조의4 ① 보험료, ③ 교육비).
// 2026-07-01 시행본 law.go.kr 원문과 2026-12-14 대조: 보험 12%/15%·100만원, 교육비 300만/900만원 같음.
// ③1마(초등 저학년 예체능 학원, 2026년 지출부터)는 인정 금액이 시행령이라 안내만 한다.

export interface InsEduInput {
  insurance: number; // 보장성 보험료(기본공제 대상자를 피보험자로)
  disabledInsurance: number; // 장애인 전용 보장성 보험료
  eduSelf: number; // 본인 교육비(대학원·직업능력개발훈련 포함, 한도 없음)
  eduPreschool: number[]; // 취학 전 아동 1명씩(학원·어린이집 포함), 1명당 300만원
  eduSchool: number[]; // 초·중·고 1명씩, 1명당 300만원
  eduCollege: number[]; // 대학생 1명씩, 1명당 900만원
  eduDisabled: number; // 장애인 특수교육비(한도 없음)
}

export interface InsEduResult {
  insurance: number; // 보험료 세액공제
  education: number; // 교육비 세액공제
  eduBase: number; // 교육비 공제 대상 금액
  notes: string[];
}

export const INSEDU_LAW = {
  article: "소득세법 제59조의4 제1항·제3항",
  url: "https://www.law.go.kr/법령/소득세법/제59조의4",
  checkedAt: "2026-12-14",
};

export function insEduCredit(x: InsEduInput): InsEduResult {
  const nz = (n: number) => Math.max(0, n || 0);
  const insurance = Math.floor(Math.min(nz(x.insurance), 1_000_000) * 0.12 + Math.min(nz(x.disabledInsurance), 1_000_000) * 0.15);
  const capEach = (list: number[], cap: number) => list.reduce((a, v) => a + Math.min(nz(v), cap), 0);
  const eduBase = nz(x.eduSelf) + capEach(x.eduPreschool, 3_000_000) + capEach(x.eduSchool, 3_000_000) + capEach(x.eduCollege, 9_000_000) + nz(x.eduDisabled);
  const education = Math.floor(eduBase * 0.15);
  const notes = [
    "보장성 보험료(실손·암·자동차보험 등)는 연 100만원까지 12%, 장애인 전용 보험은 따로 100만원까지 15%. 저축성 보험은 안 됩니다.",
    "교육비 15%: 본인은 한도 없음, 취학 전·초중고는 1명당 300만원, 대학생은 1명당 900만원. 취학 전 아동은 학원·체육시설비도 됩니다. 2026년 지출부터는 9세 미만 또는 2학년 이하 초등학생의 예체능 학원·체육시설비도 들어갑니다(인정 금액은 시행령 기준이라 이 앱은 넣은 금액을 그대로 씀). 그 밖의 초등학생 학원비는 안 됩니다.",
    "중·고등학생 교복은 1명당 50만원, 체험학습비는 30만원까지만 교육비에 들어갑니다(이 앱은 넣은 금액을 그대로 씀).",
    "보험료·교육비도 특별세액공제라, 의료비·기부금·월세와 합쳐 표준세액공제 13만원보다 클 때만 의미가 있습니다.",
  ];
  return { insurance, education, eduBase, notes };
}
