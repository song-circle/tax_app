// 자녀세액공제 (소득세법 제59조의2).
// 확인한 조문: 2026-04-21 시행본(법률 제21548호, casenote): 대상 "13세 이상" 자녀·손자녀,
// 1명 25만원, 2명 55만원, 3명 이상 55만원 + 2명 넘는 1명당 40만원. 출산·입양: 첫째 30만, 둘째 50만, 셋째 이상 70만원.
// 나이 기준은 아동수당 확대에 맞춰 2026~2029년 부칙으로 단계적(2026년 9세 이상 …)이라고 알려져 있으나 부칙 원문은 확인하지 못했다.

export interface Child {
  birthYear: number;
  order?: number; // 몇째인지(출산·입양 공제용). 모르면 비움
}

export interface ChildResult {
  minAge: number;
  eligible: number; // 나이 기준을 넘는 자녀 수
  base: number; // 기본 자녀세액공제
  birth: number; // 출산·입양 공제
  credit: number;
  notes: string[];
}

export const CHILD_LAW = {
  article: "소득세법 제59조의2",
  url: "https://www.law.go.kr/법령/소득세법/제59조의2",
  checkedAt: "2026-12-02",
};

// 과세연도별 대상 나이(이상). 2025년까지 8세, 2026년 9세부터 해마다 1세씩, 2030년 13세(부칙, 2차 자료 기준).
export function childMinAge(year: number): number {
  if (year <= 2025) return 8;
  return Math.min(13, 9 + (year - 2026));
}

export function childCredit(year: number, children: Child[]): ChildResult {
  const minAge = childMinAge(year);
  // 과세기간 종료일(12월 31일) 현재 만 나이 = 연도 - 태어난 해
  const eligible = children.filter((c) => year - c.birthYear >= minAge).length;
  const base = eligible === 0 ? 0 : eligible === 1 ? 250_000 : 550_000 + (eligible - 2) * 400_000;
  const birth = children
    .filter((c) => c.birthYear === year)
    .reduce((a, c) => a + ((c.order ?? 1) >= 3 ? 700_000 : (c.order ?? 1) === 2 ? 500_000 : 300_000), 0);
  const notes = [
    `${year}년 귀속은 ${minAge}세 이상 자녀가 대상입니다(그보다 어린 자녀는 아동수당을 받으므로 제외).`,
    "기본공제를 받는 자녀만 해당합니다. 맞벌이면 자녀를 기본공제 받는 쪽 한 명만 받습니다.",
    "그해 태어나거나 입양한 자녀는 나이와 상관없이 출산·입양 공제(첫째 30만, 둘째 50만, 셋째 이상 70만원)를 받습니다.",
    "나이 기준을 해마다 1세씩 올리는 부칙은 원문을 확인하지 못했습니다(2026년 9세 이상이라는 2차 자료 기준).",
  ];
  return { minAge, eligible, base, birth, credit: base + birth, notes };
}
