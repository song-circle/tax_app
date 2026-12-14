import { describe, expect, it } from "vitest";
import { childCredit, childMinAge } from "./child";
import { pensionCredit } from "./pension";

describe("자녀세액공제", () => {
  it("대상 나이: 2025년 8세, 2026년 9세, 2030년부터 13세", () => {
    expect(childMinAge(2025)).toBe(8);
    expect(childMinAge(2026)).toBe(9);
    expect(childMinAge(2029)).toBe(12);
    expect(childMinAge(2031)).toBe(13);
  });

  it("2026년: 9세 이상 자녀만, 2017년생은 부칙으로 제외", () => {
    // 2016년생 = 10세(대상), 2018년생 = 8세(제외)
    expect(childCredit(2026, [{ birthYear: 2016 }, { birthYear: 2018 }]).base).toBe(250_000);
    // 2017년생 = 9세지만 부칙 제2조 ③으로 2026~2029년 제외, 2030년(13세)부터 대상
    expect(childCredit(2026, [{ birthYear: 2017 }]).base).toBe(0);
    expect(childCredit(2029, [{ birthYear: 2017 }]).base).toBe(0);
    expect(childCredit(2030, [{ birthYear: 2017 }]).base).toBe(250_000);
  });

  it("1명 25만, 2명 55만, 3명 95만, 4명 135만", () => {
    const kids = (n: number) => Array.from({ length: n }, () => ({ birthYear: 2010 }));
    expect(childCredit(2026, kids(1)).base).toBe(250_000);
    expect(childCredit(2026, kids(2)).base).toBe(550_000);
    expect(childCredit(2026, kids(3)).base).toBe(950_000);
    expect(childCredit(2026, kids(4)).base).toBe(1_350_000);
  });

  it("그해 태어난 자녀: 첫째 30만, 둘째 50만, 셋째 70만", () => {
    expect(childCredit(2026, [{ birthYear: 2026, order: 1 }]).birth).toBe(300_000);
    expect(childCredit(2026, [{ birthYear: 2026, order: 2 }]).birth).toBe(500_000);
    expect(childCredit(2026, [{ birthYear: 2026, order: 4 }]).birth).toBe(700_000);
  });
});

describe("연금계좌세액공제", () => {
  const p = { totalSalary: 40_000_000, incomeAmount: 28_750_000, onlyEarned: true, savings: 0, irp: 0, isaTransfer: 0 };

  it("총급여 5,500만원 이하 15%", () => {
    expect(pensionCredit({ ...p, savings: 4_000_000 }).credit).toBe(600_000);
  });

  it("넘으면 12%", () => {
    expect(pensionCredit({ ...p, totalSalary: 60_000_000, savings: 4_000_000 }).credit).toBe(480_000);
  });

  it("연금저축 600만, 합계 900만 한도", () => {
    expect(pensionCredit({ ...p, savings: 8_000_000 }).base).toBe(6_000_000);
    expect(pensionCredit({ ...p, savings: 8_000_000, irp: 5_000_000 }).base).toBe(9_000_000);
    expect(pensionCredit({ ...p, irp: 9_000_000 }).credit).toBe(1_350_000);
  });

  it("ISA 전환 10%, 300만원까지 추가", () => {
    expect(pensionCredit({ ...p, isaTransfer: 20_000_000 }).isaExtra).toBe(2_000_000);
    expect(pensionCredit({ ...p, isaTransfer: 50_000_000 }).isaExtra).toBe(3_000_000);
  });
});
