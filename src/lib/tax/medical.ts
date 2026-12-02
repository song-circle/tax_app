// 의료비 세액공제 (소득세법 제59조의4 ②).
// 확인한 조문: 2026-01-01 시행본(법률 제21223호). 2026-07-01 시행 개정(법률 제21221호)에서
// 이 조항이 바뀌었는지는 원문을 확인하지 못했다.

export interface MedicalInput {
  totalSalary: number;
  // 모두 실손보험금·본인부담상한 환급금으로 돌려받은 금액을 뺀 금액
  general: number; // 그 밖의 부양가족(기본공제 대상자) 의료비: 공제 대상 700만원 한도
  special: number; // 본인·6세 이하·65세 이상·장애인·중증질환자 등: 한도 없음
  premature: number; // 미숙아·선천성이상아: 20%
  infertility: number; // 난임시술비: 30%
}

export interface MedicalResult {
  threshold: number; // 총급여 3%
  bases: { general: number; special: number; premature: number; infertility: number };
  credit: number;
  notes: string[];
}

export const MEDICAL_LAW = {
  article: "소득세법 제59조의4 제2항",
  url: "https://www.law.go.kr/법령/소득세법/제59조의4",
  checkedAt: "2026-12-02",
  generalCap: 7_000_000,
};

export function medicalCredit(x: MedicalInput): MedicalResult {
  const T = Math.floor(Math.max(0, x.totalSalary) * 0.03);
  const nz = (n: number) => Math.max(0, n || 0);
  // 1호(일반 부양가족)에서 먼저 3%를 빼고, 모자라면 2호·3호·4호 순서로 뺀다.
  let short = 0;
  let general = nz(x.general) - T;
  if (general < 0) {
    short = -general;
    general = 0;
  }
  general = Math.min(general, MEDICAL_LAW.generalCap);
  const take = (amount: number) => {
    const v = nz(amount) - short;
    short = Math.max(0, -v);
    return Math.max(0, v);
  };
  const special = take(x.special);
  const premature = take(x.premature);
  const infertility = take(x.infertility);
  const credit = Math.floor((general + special) * 0.15 + premature * 0.2 + infertility * 0.3);
  const notes = [
    `총급여의 3%(${new Intl.NumberFormat("ko-KR").format(T)}원)를 넘게 쓴 의료비부터 공제됩니다.`,
    "실손보험금으로 돌려받은 금액은 빼고 적어야 합니다. 간소화 자료에 실손보험금이 따로 나옵니다.",
    "미용·성형 수술, 건강기능식품은 의료비가 아닙니다. 안경·콘택트렌즈는 1명당 50만원까지, 산후조리원은 출산 1회당 200만원까지로 알려져 있습니다(시행령, 이 앱은 아직 자동으로 나누지 않음).",
    "2026년 7월 시행 개정 내용이 이 계산에 반영됐는지는 아직 확인하지 못했습니다.",
  ];
  return { threshold: T, bases: { general, special, premature, infertility }, credit, notes };
}
