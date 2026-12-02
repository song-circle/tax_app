import { describe, expect, it } from "vitest";
import { earnedIncomeAmount, earnedIncomeDeduction } from "./earned";
import { rentCredit, type RentInput } from "./rent";

const months = (year: number, amount: number, n = 12) =>
  Array.from({ length: n }, (_, i) => ({ month: `${year}-${String(i + 1).padStart(2, "0")}`, amount }));

const base: RentInput = {
  year: 2026,
  totalSalary: 40_000_000,
  homeless: true,
  householdHead: true,
  smallHouse: true,
  addressMatches: true,
  contractInMyName: true,
  payments: months(2026, 500_000),
};

describe("근로소득공제", () => {
  it.each([
    [5_000_000, 3_500_000],
    [15_000_000, 7_500_000],
    [40_000_000, 11_250_000],
    [45_000_000, 12_000_000],
    [100_000_000, 14_750_000],
    [400_000_000, 20_000_000], // 한도 2천만원
  ])("총급여 %d → 공제 %d", (salary, want) => {
    expect(earnedIncomeDeduction(salary)).toBe(want);
  });
  it("근로소득금액", () => {
    expect(earnedIncomeAmount(40_000_000)).toBe(28_750_000);
  });
});

describe("월세 세액공제", () => {
  it("요건을 모두 갖추면 17% (총급여 4천만원, 월 50만원)", () => {
    const r = rentCredit(base);
    expect(r.eligible).toBe("ok");
    expect(r.paid).toBe(6_000_000);
    expect(r.rate).toBe(0.17);
    expect(r.credit).toBe(1_020_000);
  });

  it("총급여 5,500만원 초과면 15%", () => {
    const r = rentCredit({ ...base, totalSalary: 60_000_000 });
    expect(r.rate).toBe(0.15);
    expect(r.credit).toBe(900_000);
  });

  it("총급여는 5,500만원 이하여도 종합소득금액이 4,500만원을 넘으면 15%", () => {
    const r = rentCredit({ ...base, totalSalary: 50_000_000, comprehensiveIncome: 46_000_000 });
    expect(r.rate).toBe(0.15);
  });

  it("월세는 1천만원까지만", () => {
    const r = rentCredit({ ...base, payments: months(2026, 1_000_000) });
    expect(r.eligibleRent).toBe(10_000_000);
    expect(r.credit).toBe(1_700_000);
  });

  it("지원금은 빼고 계산", () => {
    const r = rentCredit({ ...base, subsidy: 2_400_000 });
    expect(r.eligibleRent).toBe(3_600_000);
    expect(r.credit).toBe(612_000);
  });

  it("다른 해에 낸 월세는 넣지 않음", () => {
    const r = rentCredit({ ...base, payments: [...months(2025, 500_000), ...months(2026, 500_000, 3)] });
    expect(r.paid).toBe(1_500_000);
  });

  it("총급여 8천만원 초과면 못 받음", () => {
    const r = rentCredit({ ...base, totalSalary: 80_000_001 });
    expect(r.eligible).toBe("fail");
    expect(r.credit).toBe(0);
  });

  it("집이 있으면 못 받음", () => {
    expect(rentCredit({ ...base, homeless: false }).eligible).toBe("fail");
  });

  it("모르는 요건이 있으면 확인 필요, 금액은 예상치로 보여 줌", () => {
    const r = rentCredit({ ...base, smallHouse: null });
    expect(r.eligible).toBe("unknown");
    expect(r.credit).toBe(1_020_000);
    expect(r.checks.find((c) => c.label === "집 크기·가격")?.state).toBe("unknown");
  });

  it("세대원은 세대주가 주택 공제를 받지 않을 때만", () => {
    expect(rentCredit({ ...base, householdHead: false, headClaimsHousing: true }).eligible).toBe("fail");
    expect(rentCredit({ ...base, householdHead: false, headClaimsHousing: false }).eligible).toBe("ok");
    expect(rentCredit({ ...base, householdHead: false }).eligible).toBe("unknown");
  });
});
