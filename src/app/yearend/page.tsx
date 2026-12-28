"use client";

import Link from "next/link";
import { useMyData, type MyData } from "@/lib/store";
import { summarize } from "@/lib/summary";
import { formatWon } from "@/lib/format";
import { WonInput } from "../ui";

type YE = MyData["yearend"];

const MONEY: { key: keyof YE; label: string; help: string }[] = [
  { key: "prepaid", label: "이미 낸 소득세", help: "급여명세서의 '소득세'를 1년치 더한 것(지방소득세 빼고). 12월 급여까지 예상해서 넣으세요." },
  { key: "socialInsurance", label: "국민연금·건강보험·고용보험", help: "급여명세서에서 내가 낸 금액 1년 합계. 전액 소득공제됩니다." },
  { key: "nationalPension", label: "그중 국민연금", help: "알면 넣으세요. 표준세액공제(13만원)와 비교할 때 씁니다" },
  { key: "otherDeduction", label: "그 밖의 소득공제", help: "다른 화면에 없는 소득공제를 알면 넣으세요. 신용카드·주택자금 공제는 각 화면에서 계산해 자동으로 들어갑니다." },
  { key: "otherCredit", label: "그 밖의 세액공제", help: "다른 화면에 없는 세액공제를 알면 넣으세요. 자녀·연금저축·보험료·교육비는 각 화면에서 계산해 자동으로 들어갑니다." },
];

function Row({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <div className={`flex justify-between py-1 ${strong ? "font-semibold" : ""}`}>
      <span>{label}</span>
      <span>{formatWon(value)}</span>
    </div>
  );
}

export default function YearEndPage() {
  const { data, loaded, update } = useMyData();
  if (!loaded) return null;
  const s = summarize(data);
  const set = (k: keyof YE, v: number) => update((d) => ({ ...d, yearend: { ...d.yearend, [k]: v } }));

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold">{data.year}년 연말정산 미리보기</h1>
        <p className="mt-1 text-sm text-zinc-500">
          {data.year + 1}년 1~2월 연말정산에서 돌려받을지 더 낼지 미리 계산합니다. 월세·의료비·기부금 화면에 넣은 금액이 같이 반영됩니다.
        </p>
      </header>

      {!s ? (
        <p className="text-sm">먼저 <Link className="underline" href="/settings/">설정</Link>에서 총급여를 넣으세요.</p>
      ) : (
        <>
          <section className="space-y-4 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
            <h2 className="font-semibold">가족</h2>
            <div className="flex flex-wrap gap-6 text-sm">
              {([
                ["people", "기본공제 받는 사람(나 포함)"],
                ["elderly", "그중 70세 이상"],
                ["disabled", "그중 장애인"],
              ] as const).map(([k, label]) => (
                <label key={k} className="flex items-center gap-2">
                  {label}
                  <input type="number" min={k === "people" ? 1 : 0} max={20} value={data.yearend[k]}
                    onChange={(e) => set(k, Math.max(k === "people" ? 1 : 0, Number(e.target.value) || 0))}
                    className="w-16 rounded-md border border-zinc-300 bg-white px-2 py-1 text-right dark:border-zinc-700 dark:bg-zinc-900" />
                  명
                </label>
              ))}
            </div>
            <p className="text-xs text-zinc-500">기본공제 대상: 소득금액 100만원 이하(근로소득만 있으면 총급여 500만원 이하)인 배우자, 20세 이하 자녀, 60세 이상 부모 등. 다른 형제가 이미 공제받는 부모는 빼세요.</p>
          </section>

          <section className="space-y-4 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
            <h2 className="font-semibold">급여명세서에서</h2>
            {MONEY.map((f) => (
              <div key={f.key} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm">{f.label}</p>
                  <p className="text-xs text-zinc-500">{f.help}</p>
                </div>
                <WonInput value={data.yearend[f.key] || null} onChange={(v) => set(f.key, v ?? 0)} />
              </div>
            ))}
          </section>

          <section className="space-y-3 rounded-xl border-2 border-emerald-300 p-5 dark:border-emerald-800">
            <h2 className="font-semibold">결과</h2>
            <p className={`text-3xl font-bold ${s.yearEnd.balance <= 0 ? "text-emerald-600" : "text-red-600"}`}>
              {s.yearEnd.balance <= 0 ? `${formatWon(-s.yearEnd.balance)} 돌려받음` : `${formatWon(s.yearEnd.balance)} 더 냄`}
              <span className="ml-2 text-sm font-normal text-zinc-500">(예상, 지방소득세 10% 별도)</span>
            </p>
            <div className="max-w-md text-sm">
              <Row label="총급여" value={data.totalSalary ?? 0} />
              <Row label="근로소득금액 (근로소득공제 뒤)" value={s.yearEnd.earnedIncome} />
              <Row label="소득공제 (인적·보험료·카드·그 밖)" value={s.yearEnd.deductions} />
              {s.card > 0 && <Row label="　└ 그중 신용카드 등" value={s.card} />}
              {s.housing > 0 && <Row label="　└ 그중 주택자금" value={s.housing} />}
              <Row label="과세표준" value={s.yearEnd.taxBase} />
              <Row label="산출세액" value={s.yearEnd.computedTax} />
              <Row label="근로소득세액공제" value={s.yearEnd.earnedCredit} />
              <Row label={s.yearEnd.standardUsed ? "표준세액공제" : "월세·의료비·기부금·보험료·교육비 공제"} value={s.yearEnd.standardUsed ? 130_000 : (s.rent && s.rent.eligible !== "fail" ? s.rent.credit : 0) + s.medical + s.donation + s.insurance + s.education} />
              {s.child > 0 && <Row label="자녀세액공제" value={s.child} />}
              {s.pension > 0 && <Row label="연금계좌세액공제" value={s.pension} />}
              {data.yearend.otherCredit > 0 && <Row label="그 밖의 세액공제" value={data.yearend.otherCredit} />}
              <Row label="결정세액" value={s.yearEnd.decidedTax} strong />
              <Row label="이미 낸 소득세" value={data.yearend.prepaid} />
            </div>
            <ul className="list-disc space-y-1 pl-5 text-xs text-zinc-500">{s.yearEnd.notes.map((n) => <li key={n}>{n}</li>)}</ul>
            <p className="text-xs text-zinc-500">
              근거: 소득세법 제55조(세율), 제59조(근로소득세액공제), 제50·51조(인적공제). 참고용 계산이며 세무 상담이 아닙니다. 실제 결과는 회사 연말정산이나 홈택스 &apos;연말정산 미리보기&apos;로 확인하세요.
            </p>
          </section>
        </>
      )}
    </div>
  );
}
