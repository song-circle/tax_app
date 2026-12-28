import { describe, expect, it } from "vitest";
import { earnedTaxCredit, earnedTaxCreditLimit, incomeTax, yearEnd, type YearEndInput } from "./yearend";

describe("기본세율", () => {
  it.each([
    [0, 0],
    [14_000_000, 840_000],
    [30_000_000, 840_000 + 2_400_000],
    [50_000_000, 6_240_000],
    [100_000_000, 15_360_000 + 4_200_000],
  ])("과세표준 %d → %d", (base, want) => expect(incomeTax(base)).toBe(want));
});

describe("근로소득세액공제", () => {
  it("한도", () => {
    expect(earnedTaxCreditLimit(30_000_000)).toBe(740_000);
    expect(earnedTaxCreditLimit(40_000_000)).toBe(684_000);
    expect(earnedTaxCreditLimit(60_000_000)).toBe(660_000); // 74만 - 21.6만 = 52.4만 → 하한 66만
    expect(earnedTaxCreditLimit(80_000_000)).toBe(500_000); // 66만 - 500만 → 하한 50만
    expect(earnedTaxCreditLimit(200_000_000)).toBe(200_000);
  });
  it("산출세액 130만원 이하 55%, 넘으면 30%", () => {
    expect(earnedTaxCredit(1_000_000, 30_000_000)).toBe(550_000);
    expect(earnedTaxCredit(1_500_000, 30_000_000)).toBe(740_000); // 77.5만 → 한도 74만
  });
});

describe("연말정산 미리보기", () => {
  const base: YearEndInput = {
    totalSalary: 40_000_000,
    people: 1,
    elderly: 0,
    disabled: 0,
    socialInsurance: 3_600_000,
    otherDeduction: 0,
    specialCredits: 0,
    rentCredit: 0,
    otherCredit: 0,
    prepaid: 1_200_000,
  };

  it("1인 가구 총급여 4천만원", () => {
    const r = yearEnd(base);
    expect(r.earnedIncome).toBe(28_750_000);
    expect(r.taxBase).toBe(28_750_000 - 1_500_000 - 3_600_000);
    expect(r.computedTax).toBe(incomeTax(23_650_000)); // 84만 + 965만×15% = 2,287,500
    expect(r.earnedCredit).toBe(684_000);
    expect(r.standardUsed).toBe(false); // 보험료를 공제받으면 표준세액공제 13만원은 없음(제59조의4 ⑨)
    expect(r.decidedTax).toBe(2_287_500 - 684_000);
    expect(r.balance).toBe(r.decidedTax - 1_200_000);
  });

  it("월세 공제가 13만원보다 크면 표준세액공제 대신 씀", () => {
    const r = yearEnd({ ...base, rentCredit: 1_020_000 });
    expect(r.standardUsed).toBe(false);
    expect(r.credits).toBe(1_020_000);
  });

  it("보험료가 적으면 표준세액공제가 유리: 보험료·주택 대출 공제를 빼고 13만원, 국민연금은 유지", () => {
    const r = yearEnd({ ...base, socialInsurance: 2_300_000, nationalPension: 1_800_000 }); // 건강·고용 50만 × 15% = 7.5만 < 13만
    expect(r.standardUsed).toBe(true);
    expect(r.taxBase).toBe(28_750_000 - 1_500_000 - 1_800_000);
    const h = yearEnd({ ...base, socialInsurance: 2_300_000, nationalPension: 1_800_000, otherDeduction: 1_000_000, housingSpecial: 1_000_000 });
    expect(h.standardUsed).toBe(false); // 150만 × 15% = 22.5만 > 13만
  });

  it("결정세액은 0원 밑으로 안 내려감", () => {
    const r = yearEnd({ ...base, totalSalary: 20_000_000, rentCredit: 1_700_000 });
    expect(r.decidedTax).toBe(0);
  });
});
