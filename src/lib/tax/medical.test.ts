import { describe, expect, it } from "vitest";
import { medicalCredit } from "./medical";
import { donationCredit } from "./donation";
import { insEduCredit } from "./insedu";

const m = { totalSalary: 40_000_000, general: 0, special: 0, premature: 0, infertility: 0 };

describe("의료비 세액공제", () => {
  it("본인 의료비 200만원, 총급여 4천만원 → (200만 - 120만) × 15%", () => {
    const r = medicalCredit({ ...m, special: 2_000_000 });
    expect(r.threshold).toBe(1_200_000);
    expect(r.bases.special).toBe(800_000);
    expect(r.credit).toBe(120_000);
  });

  it("3%를 안 넘으면 0", () => {
    expect(medicalCredit({ ...m, special: 1_000_000 }).credit).toBe(0);
  });

  it("3%는 일반 부양가족 의료비에서 먼저 뺀다", () => {
    const r = medicalCredit({ ...m, general: 3_000_000, special: 1_000_000 });
    expect(r.bases.general).toBe(1_800_000);
    expect(r.bases.special).toBe(1_000_000);
  });

  it("일반 부양가족 의료비는 700만원까지", () => {
    const r = medicalCredit({ ...m, general: 20_000_000 });
    expect(r.bases.general).toBe(7_000_000);
    expect(r.credit).toBe(1_050_000);
  });

  it("모자란 3%는 본인 등 → 미숙아 → 난임 순서로 뺀다", () => {
    const r = medicalCredit({ ...m, general: 200_000, special: 300_000, premature: 400_000, infertility: 2_000_000 });
    // 3% 120만: 일반 20만 → 100만 모자람 → 본인 30만 → 70만 → 미숙아 40만 → 30만 → 난임 200만-30만
    expect(r.bases).toEqual({ general: 0, special: 0, premature: 0, infertility: 1_700_000 });
    expect(r.credit).toBe(510_000);
  });

  it("공제율: 미숙아 20%, 난임 30%", () => {
    const r = medicalCredit({ ...m, totalSalary: 0, premature: 1_000_000, infertility: 1_000_000 });
    expect(r.credit).toBe(500_000);
  });
});

describe("기부금 세액공제", () => {
  const d = { incomeAmount: 28_750_000, special: 0, general: 0, religious: 0 };

  it("1천만원까지 15%", () => {
    expect(donationCredit({ ...d, general: 1_000_000 }).credit).toBe(150_000);
  });

  it("1천만원 넘는 부분은 30%", () => {
    const r = donationCredit({ ...d, incomeAmount: 100_000_000, special: 12_000_000 });
    expect(r.credit).toBe(1_500_000 + 600_000);
  });

  it("일반기부금은 소득금액 30% 한도, 넘으면 이월", () => {
    const r = donationCredit({ ...d, general: 10_000_000 });
    expect(r.generalAllowed).toBe(8_625_000);
    expect(r.overLimit).toBe(1_375_000);
  });

  it("종교단체 기부가 있으면 10% + min(20%, 비종교분)", () => {
    const r = donationCredit({ ...d, general: 1_000_000, religious: 5_000_000 });
    // 한도 287.5만 + min(575만, 100만) = 387.5만
    expect(r.generalAllowed).toBe(3_875_000);
  });
});

describe("보험료·교육비 세액공제", () => {
  const z = { insurance: 0, disabledInsurance: 0, eduSelf: 0, eduPreschool: [], eduSchool: [], eduCollege: [], eduDisabled: 0 };
  it("보장성 보험료 100만원 한도 12%", () => {
    expect(insEduCredit({ ...z, insurance: 1_500_000 }).insurance).toBe(120_000);
    expect(insEduCredit({ ...z, insurance: 500_000, disabledInsurance: 2_000_000 }).insurance).toBe(60_000 + 150_000);
  });
  it("교육비: 1명당 한도 따로", () => {
    const r = insEduCredit({ ...z, eduSelf: 5_000_000, eduSchool: [4_000_000, 1_000_000], eduCollege: [10_000_000] });
    expect(r.eduBase).toBe(5_000_000 + 3_000_000 + 1_000_000 + 9_000_000);
    expect(r.education).toBe(2_700_000);
  });
});
