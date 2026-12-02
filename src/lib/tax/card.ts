// 신용카드 등 사용금액 소득공제 (조세특례제한법 제126조의2).
// 확인한 조문: 2026-01-02 시행본(casenote, 법률 제21065호, 2025-12-23 개정 제11항 추가한도 포함).
// 2026-09-18 시행본(법률 제21467호, 타법개정)은 본문을 확인하지 못했다.

export interface CardInput {
  totalSalary: number;
  credit: number; // 신용카드 (아래 칸에 넣은 금액은 빼고)
  debit: number; // 체크카드·현금영수증·선불카드
  culture: number; // 도서·신문·공연·박물관·미술관·영화·체육시설 (총급여 7천만원 이하만 따로 30%)
  market: number; // 전통시장
  transit: number; // 대중교통
  children: number; // 기본공제 받는 자녀 수 (한도가 늘어남)
}

export interface CardResult {
  threshold: number; // 최저사용금액 = 총급여 25%
  spent: number;
  gross: number; // 한도 전 공제액
  limit: number; // 기본 한도
  extra: number; // 추가 한도로 더 받은 금액
  deduction: number; // 소득공제액
  parts: { label: string; amount: number; rate: number; deduct: number }[];
  notes: string[];
}

export const CARD_LAW = {
  article: "조세특례제한법 제126조의2",
  url: "https://www.law.go.kr/법령/조세특례제한법/제126조의2",
  checkedAt: "2026-12-02",
};

export function cardDeduction(x: CardInput): CardResult {
  const nz = (n: number) => Math.max(0, n || 0);
  const low = x.totalSalary <= 70_000_000;
  const T = Math.floor(Math.max(0, x.totalSalary) * 0.25);
  // 7천만원 초과면 문화체육분을 따로 보지 않는다: 결제 수단을 모르니 보수적으로 신용카드(15%)로 본다.
  const parts = [
    { label: "신용카드", amount: nz(x.credit) + (low ? 0 : nz(x.culture)), rate: 0.15 },
    { label: "체크카드·현금영수증", amount: nz(x.debit), rate: 0.3 },
    ...(low ? [{ label: "도서·공연·영화·체육", amount: nz(x.culture), rate: 0.3 }] : []),
    { label: "전통시장", amount: nz(x.market), rate: 0.4 },
    { label: "대중교통", amount: nz(x.transit), rate: 0.4 },
  ];
  // 25% 문턱은 공제율이 낮은 것부터 채운다(신용카드 → 체크·문화 → 전통시장·대중교통).
  let left = T;
  const done = parts.map((p) => {
    const used = Math.min(left, p.amount);
    left -= used;
    return { ...p, deduct: Math.floor((p.amount - used) * p.rate) };
  });
  const gross = done.reduce((a, p) => a + p.deduct, 0);
  const kids = Math.max(0, Math.floor(x.children || 0));
  const limit = low ? (kids >= 2 ? 4_000_000 : kids === 1 ? 3_500_000 : 3_000_000) : kids >= 2 ? 3_000_000 : kids === 1 ? 2_750_000 : 2_500_000;
  const base = Math.min(gross, limit);
  const extraPool = done.filter((p) => p.label === "전통시장" || p.label === "대중교통" || p.label === "도서·공연·영화·체육").reduce((a, p) => a + p.deduct, 0);
  const extra = Math.min(gross - base, extraPool, low ? 3_000_000 : 2_000_000);
  const spent = parts.reduce((a, p) => a + p.amount, 0);
  const notes = [
    `총급여의 25%(${new Intl.NumberFormat("ko-KR").format(T)}원)를 넘게 쓴 금액부터 공제됩니다. 문턱은 공제율이 낮은 신용카드부터 채웁니다.`,
    "25%까지는 카드사 혜택이 큰 신용카드로 쓰고, 넘는 부분은 체크카드·현금영수증(30%)으로 쓰면 공제가 커집니다.",
    "보험료, 세금·공과금, 아파트 관리비, 상품권 구매, 해외 사용, 자동차 구입은 들어가지 않습니다(중고차는 구입액의 10%만 들어감).",
    "2026년 9월 시행 개정 내용이 반영됐는지는 아직 확인하지 못했습니다. 대중교통 공제를 2027년부터 없애는 개편안이 보도됐습니다(2026년 사용분은 해당 없음).",
  ];
  return { threshold: T, spent, gross, limit, extra, deduction: base + extra, parts: done, notes };
}
