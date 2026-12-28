import { describe, expect, it } from "vitest";
import { claimDeadline, missed, type MissedInput } from "./missed";
import { incomeTax } from "./yearend";

const base: MissedInput = {
  year: 2024,
  totalSalary: 40_000_000,
  taxBase: 23_650_000,
  decidedTax: 1_473_500,
  usedStandard: true,
  claimedMedical: 0,
  claimedDonation: 0,
  claimedPension: 0,
  missedPeople: 0,
  missedElderly: 0,
  missedDisabled: 0,
  missedRent: 0,
  missedMedical: 0,
  missedDonation: 0,
  missedPension: 0,
};
const today = new Date("2026-12-02T12:00:00+09:00");

describe("놓친 공제 찾기", () => {
  it("마감일: 귀속연도 + 6년 5월 31일", () => {
    expect(claimDeadline(2021)).toBe("2027-05-31");
    expect(missed({ ...base, year: 2020 }, today).open).toBe(false);
    expect(missed({ ...base, year: 2021 }, today).open).toBe(true);
  });

  it("빠뜨린 게 없으면 0", () => {
    expect(missed(base, today).refund).toBe(0);
  });

  it("2024년 월세 600만원을 빠뜨림: 17% − 표준세액공제 13만원", () => {
    const r = missed({ ...base, missedRent: 6_000_000 }, today);
    expect(r.refund).toBe(1_020_000 - 130_000);
    expect(r.localRefund).toBe(89_000);
  });

  it("표준세액공제를 포기하면 그해 건강·고용보험료 공제를 새로 받음", () => {
    const r = missed({ ...base, missedRent: 6_000_000, health: 1_600_000 }, today);
    expect(r.refund).toBe(1_020_000 - 130_000 + 240_000); // 160만 × 15%
    const small = missed({ ...base, health: 500_000 }, today); // 7.5만 < 13만: 표준세액공제 유지
    expect(small.refund).toBe(0);
    expect(small.parts).toEqual([]);
  });

  it("보험료를 이미 공제받은 사람(표준세액공제 없음): 월세 + 부모님 1명", () => {
    const r = missed({ ...base, decidedTax: 1_603_500, usedStandard: false, missedRent: 6_000_000, missedPeople: 1 }, today);
    expect(r.refund).toBe(1_245_000);
    expect(r.localRefund).toBe(124_500);
  });

  it("2022년 월세는 750만원 한도", () => {
    const r = missed({ ...base, year: 2022, usedStandard: false, missedRent: 10_000_000 }, today);
    expect(r.refund).toBe(Math.floor(7_500_000 * 0.17));
  });

  it("부모님 1명을 빠뜨림: 과세표준 150만원 줄어든 만큼", () => {
    const r = missed({ ...base, missedPeople: 1 }, today);
    expect(r.byDeduction).toBe(incomeTax(23_650_000) - incomeTax(22_150_000)); // 근로소득세액공제는 한도(68.4만)에 걸려 그대로
    expect(r.byDeduction).toBe(225_000);
  });

  it("2022년 귀속은 옛 세율표", () => {
    expect(incomeTax(20_000_000, 2022)).toBe(720_000 + 1_200_000);
  });

  it("이미 받은 의료비가 3%를 채웠으면 빠뜨린 의료비는 전부 15%", () => {
    const r = missed({ ...base, usedStandard: false, claimedMedical: 2_000_000, missedMedical: 1_000_000 }, today);
    expect(r.refund).toBe(150_000);
  });

  it("돌려받는 돈은 결정세액을 넘지 않음", () => {
    const r = missed({ ...base, decidedTax: 300_000, missedRent: 6_000_000 }, today);
    expect(r.refund).toBe(300_000);
  });
});
