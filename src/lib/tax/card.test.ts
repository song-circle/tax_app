import { describe, expect, it } from "vitest";
import { cardDeduction, type CardInput } from "./card";

const x: CardInput = { totalSalary: 40_000_000, credit: 0, debit: 0, culture: 0, market: 0, transit: 0, children: 0 };

describe("신용카드 등 소득공제", () => {
  it("25%를 안 넘으면 0", () => {
    expect(cardDeduction({ ...x, credit: 10_000_000 }).deduction).toBe(0);
  });

  it("신용카드 1,500만원 → (1,500만 - 1,000만) × 15%", () => {
    expect(cardDeduction({ ...x, credit: 15_000_000 }).deduction).toBe(750_000);
  });

  it("문턱은 신용카드부터 채우고 체크카드는 30%", () => {
    const r = cardDeduction({ ...x, credit: 10_000_000, debit: 5_000_000 });
    expect(r.deduction).toBe(1_500_000);
  });

  it("신용카드가 문턱보다 적으면 남는 문턱을 체크카드에서", () => {
    const r = cardDeduction({ ...x, credit: 6_000_000, debit: 6_000_000 });
    // 문턱 1,000만: 신용 600만 다 쓰고 체크 400만 → 체크 200만 × 30%
    expect(r.deduction).toBe(600_000);
  });

  it("기본 한도 300만원, 넘으면 전통시장·대중교통분만큼 추가(최대 300만원)", () => {
    const r = cardDeduction({ ...x, credit: 10_000_000, debit: 12_000_000, market: 3_000_000, transit: 1_000_000 });
    // 체크 360만 + 시장 120만 + 교통 40만 = 520만 → 한도 300만 + 추가 min(220만, 160만, 300만) = 160만
    expect(r.gross).toBe(5_200_000);
    expect(r.limit).toBe(3_000_000);
    expect(r.extra).toBe(1_600_000);
    expect(r.deduction).toBe(4_600_000);
  });

  it("자녀 수에 따라 기본 한도가 늘어남", () => {
    expect(cardDeduction({ ...x, children: 1 }).limit).toBe(3_500_000);
    expect(cardDeduction({ ...x, children: 2 }).limit).toBe(4_000_000);
    expect(cardDeduction({ ...x, totalSalary: 80_000_000 }).limit).toBe(2_500_000);
    expect(cardDeduction({ ...x, totalSalary: 80_000_000, children: 3 }).limit).toBe(3_000_000);
  });

  it("총급여 7천만원 초과면 문화체육분은 따로 30%가 아님, 추가 한도 200만원", () => {
    const r = cardDeduction({ ...x, totalSalary: 80_000_000, culture: 1_000_000, debit: 40_000_000, market: 10_000_000 });
    expect(r.parts.find((p) => p.label === "도서·공연·영화·체육")).toBeUndefined();
    expect(r.extra).toBe(2_000_000);
  });
});
