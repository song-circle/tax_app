// 급여명세서 한 달 치로 1년 합계 추정: 총급여·이미 낸 소득세·4대보험.

export interface Payslip {
  monthlyTaxable: number; // 한 달 과세 급여(식대 등 비과세 빼고)
  monthlyIncomeTax: number; // 한 달 소득세(지방소득세 빼고)
  monthlyInsurance: number; // 한 달 국민연금+건강(장기요양)+고용보험 본인 부담
  months: number; // 그해 일한 달 수(12월 예상 포함)
  bonus: number; // 상여·성과급 등 과세 급여 1년 합계
  bonusTax: number; // 상여에서 뗀 소득세 합계
}

export function payslipYear(p: Payslip) {
  const nz = (n: number) => Math.max(0, n || 0);
  const m = Math.min(12, Math.max(0, Math.floor(p.months || 0)));
  return {
    totalSalary: nz(p.monthlyTaxable) * m + nz(p.bonus),
    prepaid: nz(p.monthlyIncomeTax) * m + nz(p.bonusTax),
    socialInsurance: nz(p.monthlyInsurance) * m,
  };
}
