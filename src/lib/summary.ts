// 저장된 내 자료로 각 공제와 연말정산 미리보기를 한 번에 계산한다(화면 여러 곳에서 같이 씀).

import type { MyData } from "./store";
import { earnedIncomeAmount } from "./tax/earned";
import { rentCredit, type RentResult } from "./tax/rent";
import { medicalCredit } from "./tax/medical";
import { donationCredit } from "./tax/donation";
import { yearEnd, type YearEndResult } from "./tax/yearend";
import { cardDeduction } from "./tax/card";
import { childCredit } from "./tax/child";
import { pensionCredit } from "./tax/pension";
import { insEduCredit } from "./tax/insedu";

export interface Summary {
  rent: RentResult | null;
  medical: number;
  donation: number;
  insurance: number;
  education: number;
  card: number; // 신용카드 등 소득공제
  child: number; // 자녀세액공제
  pension: number; // 연금계좌세액공제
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
  const ie = insEduCredit(d.insedu);
  const card = cardDeduction({ totalSalary: salary, ...d.card }).deduction;
  const child = childCredit(d.year, d.children).credit;
  const pension = pensionCredit({ totalSalary: salary, incomeAmount: income, onlyEarned: !d.otherIncome, ...d.pension }).credit;
  const ye = yearEnd({
    totalSalary: salary,
    ...d.yearend,
    otherDeduction: d.yearend.otherDeduction + card,
    otherCredit: d.yearend.otherCredit + child + pension,
    specialCredits: medical + donation + ie.insurance + ie.education,
    rentCredit: rent && rent.eligible !== "fail" ? rent.credit : 0,
  });
  return { rent, medical, donation, insurance: ie.insurance, education: ie.education, card, child, pension, yearEnd: ye };
}
