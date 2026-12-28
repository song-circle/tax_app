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
import { housingDeduction } from "./tax/housing";

export interface Summary {
  rent: RentResult | null;
  medical: number;
  donation: number;
  insurance: number;
  education: number;
  card: number; // 신용카드 등 소득공제
  housing: number; // 주택자금 소득공제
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
  // 무주택 세대주 여부는 월세 화면의 답을 같이 쓴다(둘 다 '무주택 세대주'가 요건).
  const homelessHead = d.rent ? (d.rent.homeless === true && d.rent.householdHead === true ? true : d.rent.homeless === false || d.rent.householdHead === false ? false : null) : null;
  const hd = housingDeduction({ totalSalary: salary, homelessHead, ...d.housing });
  const housing = hd.deduction;
  const card = cardDeduction({ totalSalary: salary, ...d.card }).deduction;
  const child = childCredit(d.year, d.children).credit;
  const pension = pensionCredit({ totalSalary: salary, incomeAmount: income, onlyEarned: !d.otherIncome, ...d.pension }).credit;
  const ye = yearEnd({
    totalSalary: salary,
    ...d.yearend,
    otherDeduction: d.yearend.otherDeduction + card + housing,
    housingSpecial: hd.lease + hd.mortgage,
    otherCredit: d.yearend.otherCredit + child + pension,
    specialCredits: medical + donation + ie.insurance + ie.education,
    rentCredit: rent && rent.eligible !== "fail" ? rent.credit : 0,
  });
  return { rent, medical, donation, insurance: ie.insurance, education: ie.education, card, housing, child, pension, yearEnd: ye };
}
