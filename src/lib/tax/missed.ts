// 놓친 공제 찾기(경정청구 예상).
// 지난 연말정산의 원천징수영수증 숫자(총급여·과세표준·결정세액)를 기준으로,
// 그때 빠뜨린 공제를 넣었다면 결정세액이 얼마나 줄었을지 그해 기준으로 다시 계산한다.
// 경정청구는 법정신고기한(다음 해 5월 31일)부터 5년 안에 할 수 있다(국세기본법 제45조의2).

import { incomeTax, earnedTaxCredit, STANDARD_CREDIT } from "./yearend";
import { rentCredit, rentRule } from "./rent";
import { medicalCredit } from "./medical";
import { donationCredit } from "./donation";
import { pensionCredit } from "./pension";
import { earnedIncomeAmount } from "./earned";

export interface MissedInput {
  year: number;
  // 원천징수영수증에서
  totalSalary: number;
  taxBase: number; // 과세표준
  decidedTax: number; // 결정세액(소득세)
  usedStandard: boolean; // 그해 표준세액공제(13만원)를 받았나
  health?: number; // 표준세액공제를 받았을 때: 그해 본인이 낸 건강·장기요양·고용보험료(그때는 공제 안 됨)
  claimedMedical: number; // 그해 이미 공제받은 의료비(공제 대상 금액)
  claimedDonation: number; // 그해 이미 공제받은 기부금
  claimedPension: number; // 그해 이미 공제받은 연금저축·IRP 납입액
  // 빠뜨린 것
  missedPeople: number; // 빠뜨린 기본공제 가족 수
  missedElderly: number; // 그중 70세 이상
  missedDisabled: number; // 그중 장애인
  missedRent: number; // 빠뜨린 월세(요건을 갖췄다고 확인한 경우만)
  missedMedical: number; // 빠뜨린 의료비(본인·65세 이상 등, 한도 없는 쪽으로 계산)
  missedDonation: number;
  missedPension: number;
}

export interface MissedResult {
  deadline: string; // 경정청구 마감일
  open: boolean; // 아직 청구할 수 있나
  byDeduction: number; // 인적공제로 줄어드는 세금
  byCredits: number; // 세액공제(와 표준세액공제 대신 받는 보험료 공제)로 줄어드는 세금, 표준세액공제 포기분 반영
  refund: number; // 돌려받을 소득세(결정세액 한도)
  localRefund: number; // 지방소득세 10%
  parts: { label: string; amount: number }[];
  notes: string[];
}

export function claimDeadline(year: number): string {
  return `${year + 6}-05-31`;
}

export function missed(x: MissedInput, today = new Date()): MissedResult {
  const nz = (n: number) => Math.max(0, n || 0);
  const deadline = claimDeadline(x.year);
  const open = today.getTime() <= new Date(`${deadline}T23:59:59+09:00`).getTime();

  // 1) 인적공제: 과세표준이 줄어 산출세액과 근로소득세액공제가 같이 바뀐다.
  const extra = nz(x.missedPeople) * 1_500_000 + nz(x.missedElderly) * 1_000_000 + nz(x.missedDisabled) * 2_000_000;
  const before = incomeTax(x.taxBase, x.year) - earnedTaxCredit(incomeTax(x.taxBase, x.year), x.totalSalary);
  const taxAt = (base: number) => incomeTax(base, x.year) - earnedTaxCredit(incomeTax(base, x.year), x.totalSalary);
  const after = taxAt(x.taxBase - extra);
  const byDeduction = Math.max(0, before - after);

  // 2) 세액공제: 이미 받은 것에 더했을 때 늘어나는 만큼.
  const income = earnedIncomeAmount(x.totalSalary);
  const rule = rentRule(x.year);
  const rent = nz(x.missedRent)
    ? rentCredit({
        year: x.year, totalSalary: x.totalSalary, homeless: true, householdHead: true, smallHouse: true, addressMatches: true, contractInMyName: true,
        payments: [{ month: `${x.year}-12`, amount: nz(x.missedRent) }],
      })
    : null;
  const rentGain = rent && rent.eligible !== "fail" ? rent.credit : 0;
  const med = (m: number) => medicalCredit({ totalSalary: x.totalSalary, general: 0, special: m, premature: 0, infertility: 0 }).credit;
  const medGain = med(nz(x.claimedMedical) + nz(x.missedMedical)) - med(nz(x.claimedMedical));
  const don = (d: number) => donationCredit({ incomeAmount: income, special: 0, general: d, religious: 0 }).credit;
  const donGain = don(nz(x.claimedDonation) + nz(x.missedDonation)) - don(nz(x.claimedDonation));
  const pen = (p: number) => pensionCredit({ totalSalary: x.totalSalary, incomeAmount: income, onlyEarned: true, savings: 0, irp: p, isaTransfer: 0 }).credit;
  const penGain = pen(nz(x.claimedPension) + nz(x.missedPension)) - pen(nz(x.claimedPension));

  // 표준세액공제를 받았던 사람이 월세·의료비·기부금을 새로 넣으면 13만원은 포기해야 한다.
  // 대신 그때 못 받은 건강·고용보험료 소득공제를 받을 수 있다(소득세법 제52조 ①, 제59조의4 ⑨ 1호).
  const healthGain = x.usedStandard ? Math.max(0, after - taxAt(x.taxBase - extra - nz(x.health ?? 0))) : 0;
  const gain = rentGain + medGain + donGain + healthGain;
  const switched = !x.usedStandard || gain > STANDARD_CREDIT; // 손해면 표준세액공제를 그대로 둔다
  const byCredits = (switched ? gain - (x.usedStandard ? STANDARD_CREDIT : 0) : 0) + penGain;

  const refund = Math.min(nz(x.decidedTax), byDeduction + byCredits);
  const parts = [
    { label: "빠뜨린 가족 공제", amount: byDeduction },
    ...(switched ? [
      { label: "월세", amount: rentGain },
      { label: "의료비", amount: medGain },
      { label: "기부금", amount: donGain },
      { label: "건강·고용보험료 공제", amount: healthGain },
    ] : []),
    { label: "연금저축·IRP", amount: penGain },
    ...(x.usedStandard && switched ? [{ label: "표준세액공제 포기", amount: -STANDARD_CREDIT }] : []),
  ].filter((p) => p.amount !== 0);

  const notes = [
    `${x.year}년 귀속 경정청구 마감: ${deadline}${open ? "" : " — 이미 지났습니다"}.`,
    "돌려받는 금액은 그해 낸 소득세(결정세액)를 넘을 수 없습니다. 지방소득세 10%는 따로 돌려받습니다(위택스나 홈택스에서 같이 신청).",
    "월세는 요건(무주택 세대주, 전입신고, 집 크기 등)을 그해 기준으로 갖췄다고 보고 계산했습니다.",
    "빠뜨린 가족은 그해 소득금액 100만원 이하(근로소득만 있으면 총급여 500만원 이하)이고 다른 가족이 공제받지 않았어야 합니다.",
  ];
  if (!rule.verified) notes.push(`${x.year}년 월세·세율 기준 일부는 법 조문 원문이 아니라 2차 자료로 맞춘 값입니다.`);
  return { deadline, open, byDeduction, byCredits, refund, localRefund: Math.floor(refund * 0.1), parts, notes };
}
