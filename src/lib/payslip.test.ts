import { expect, it } from "vitest";
import { payslipYear } from "./payslip";

it("한 달 치 × 일한 달 + 상여", () => {
  expect(payslipYear({ monthlyTaxable: 3_000_000, monthlyIncomeTax: 80_000, monthlyInsurance: 300_000, months: 12, bonus: 4_000_000, bonusTax: 200_000 }))
    .toEqual({ totalSalary: 40_000_000, prepaid: 1_160_000, socialInsurance: 3_600_000 });
});

it("중간 입사: 일한 달만, 13개월 이상은 12로", () => {
  expect(payslipYear({ monthlyTaxable: 3_000_000, monthlyIncomeTax: 80_000, monthlyInsurance: 300_000, months: 5, bonus: 0, bonusTax: 0 }).totalSalary).toBe(15_000_000);
  expect(payslipYear({ monthlyTaxable: 1, monthlyIncomeTax: 0, monthlyInsurance: 0, months: 20, bonus: 0, bonusTax: 0 }).totalSalary).toBe(12);
});
