// 연금계좌세액공제 (소득세법 제59조의3).
// 확인한 조문: 2026-07-01 시행본 law.go.kr 원문(2026-12-14): 12%/15%, 600만/900만원 같음.

export interface PensionInput {
  totalSalary: number;
  incomeAmount: number; // 종합소득금액
  onlyEarned: boolean; // 근로소득만 있음
  savings: number; // 연금저축 납입액
  irp: number; // 퇴직연금(IRP·DC 개인 추가 납입) 납입액
  isaTransfer: number; // 만기 ISA에서 연금계좌로 옮긴 금액
}

export interface PensionResult {
  rate: number;
  base: number; // 공제 대상 납입액
  isaExtra: number;
  credit: number;
  notes: string[];
}

export const PENSION_LAW = {
  article: "소득세법 제59조의3",
  url: "https://www.law.go.kr/법령/소득세법/제59조의3",
  checkedAt: "2026-12-02",
};

export function pensionCredit(x: PensionInput): PensionResult {
  const nz = (n: number) => Math.max(0, n || 0);
  const high = x.onlyEarned ? x.totalSalary <= 55_000_000 : x.incomeAmount <= 45_000_000;
  const rate = high ? 0.15 : 0.12;
  const base = Math.min(Math.min(nz(x.savings), 6_000_000) + nz(x.irp), 9_000_000);
  const isaExtra = Math.min(Math.floor(nz(x.isaTransfer) * 0.1), 3_000_000);
  const credit = Math.floor((base + isaExtra) * rate);
  const notes = [
    `공제율 ${Math.round(rate * 100)}%: 총급여 5,500만원 이하(근로소득만 있을 때) 또는 종합소득금액 4,500만원 이하면 15%, 아니면 12%.`,
    "연금저축은 600만원까지, IRP 등 퇴직연금과 합쳐 900만원까지 공제 대상입니다. 회사가 넣어 주는 퇴직연금은 들어가지 않습니다.",
    "12월 31일까지 낸 금액만 그해 공제됩니다. 더 넣을 여유가 있으면 연말 전에 넣으면 공제가 늘어납니다.",
    "공제받은 납입액을 연금이 아닌 방식으로 빼면 기타소득세(16.5%)를 냅니다.",
  ];
  if (isaExtra > 0) notes.push("만기 ISA에서 옮긴 금액은 10%(300만원까지)를 공제 대상에 더했습니다.");
  return { rate, base, isaExtra, credit, notes };
}
