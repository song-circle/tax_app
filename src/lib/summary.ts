// 저장된 내 자료로 각 공제와 연말정산 미리보기를 한 번에 계산한다(화면 여러 곳에서 같이 씀).

import type { MyData } from "./store";
import { earnedIncomeAmount } from "./tax/earned";
import { rentCredit, type RentResult } from "./tax/rent";
import { medicalCredit } from "./tax/medical";
import { donationCredit } from "./tax/donation";
import { yearEnd, type YearEndResult } from "./tax/yearend";
import { cardDeduction } from "./tax/card";

export interface Summary {
  rent: RentResult | null;
  medical: number;
  donation: number;
  card: number; // 신용카드 등 소득공제
  yearEnd: YearEndResult;
}

export function summarize(d: MyData): Summary | null {
  if (d.totalSalary === null) return null;
  const salary = d.totalSalary;
  const income = earnedIncomeAmount(salary) + (d.otherIncome ?? 0);
  const rent = d.rent
    ? rentCredit({ year: d.year, totalSalary: salary, comprehensiveIncome: d.otherIncome ? income : undefined, ...d.rent })
    : null;
  const medical = medicalCredit({ totalSalary: salary, ...d.medical }).credit;
  const donation = donationCredit({ incomeAmount: income, ...d.donation }).credit;
  const card = cardDeduction({ totalSalary: salary, ...d.card }).deduction;
  const ye = yearEnd({
    totalSalary: salary,
    ...d.yearend,
    otherDeduction: d.yearend.otherDeduction + card,
    specialCredits: medical + donation,
    rentCredit: rent && rent.eligible !== "fail" ? rent.credit : 0,
  });
  return { rent, medical, donation, card, yearEnd: ye };
}
