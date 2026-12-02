// 근로소득공제와 근로소득금액 (소득세법 제47조).
// 근로소득만 있는 사람은 종합소득금액 = 근로소득금액 = 총급여 - 근로소득공제.

const STEPS: { upTo: number; base: number; from: number; rate: number }[] = [
  { upTo: 5_000_000, base: 0, from: 0, rate: 0.7 },
  { upTo: 15_000_000, base: 3_500_000, from: 5_000_000, rate: 0.4 },
  { upTo: 45_000_000, base: 7_500_000, from: 15_000_000, rate: 0.15 },
  { upTo: 100_000_000, base: 12_000_000, from: 45_000_000, rate: 0.05 },
  { upTo: Infinity, base: 14_750_000, from: 100_000_000, rate: 0.02 },
];
const CAP = 20_000_000;

export function earnedIncomeDeduction(totalSalary: number): number {
  const s = Math.max(0, totalSalary);
  const step = STEPS.find((x) => s <= x.upTo)!;
  return Math.min(Math.floor(step.base + (s - step.from) * step.rate), CAP);
}

export function earnedIncomeAmount(totalSalary: number): number {
  return Math.max(0, totalSalary - earnedIncomeDeduction(totalSalary));
}
