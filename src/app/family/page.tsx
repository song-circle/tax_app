"use client";

import { useMyData, type MyData } from "@/lib/store";
import { CHILD_LAW, childCredit } from "@/lib/tax/child";
import { PENSION_LAW, pensionCredit } from "@/lib/tax/pension";
import { earnedIncomeAmount } from "@/lib/tax/earned";
import { formatWon } from "@/lib/format";
import { WonInput } from "../ui";

type Pension = MyData["pension"];

const PENSION_FIELDS: { key: keyof Pension; label: string; help: string }[] = [
  { key: "savings", label: "연금저축 납입액", help: "증권사·은행·보험사 연금저축. 600만원까지 공제 대상" },
  { key: "irp", label: "IRP·퇴직연금 개인 납입액", help: "회사가 넣어 주는 돈은 빼고 내가 넣은 것만. 연금저축과 합쳐 900만원까지" },
  { key: "isaTransfer", label: "만기 ISA에서 연금계좌로 옮긴 금액", help: "있을 때만. 10%(300만원까지)를 더 공제" },
];

export default function FamilyPage() {
  const { data, loaded, update } = useMyData();
  if (!loaded) return null;
  const ch = childCredit(data.year, data.children);
  const salary = data.totalSalary;
  const pen =
    salary === null
      ? null
      : pensionCredit({ totalSalary: salary, incomeAmount: earnedIncomeAmount(salary) + (data.otherIncome ?? 0), onlyEarned: !data.otherIncome, ...data.pension });
  const setKids = (fn: (k: MyData["children"]) => MyData["children"]) => update((d) => ({ ...d, children: fn(d.children) }));

  return (
    <main className="mx-auto w-full max-w-5xl space-y-8 p-4 sm:p-6">
      <h1 className="text-2xl font-bold">자녀·연금저축 세액공제</h1>

      <section className="space-y-3 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        <h2 className="font-semibold">기본공제 받는 자녀(손자녀 포함)</h2>
        {data.children.length === 0 && <p className="text-sm text-zinc-500">자녀가 없으면 비워 두세요.</p>}
        <ul className="space-y-2">
          {data.children.map((c, i) => (
            <li key={i} className="flex flex-wrap items-center gap-3 text-sm">
              <span className="w-10 text-zinc-500">{i + 1}.</span>
              <label>태어난 해
                <input type="number" min={1950} max={data.year} value={c.birthYear}
                  onChange={(e) => setKids((k) => k.map((x, j) => (j === i ? { ...x, birthYear: Number(e.target.value) || x.birthYear } : x)))}
                  className="ml-2 w-24 rounded-md border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900" />
              </label>
              {c.birthYear === data.year && (
                <label>몇째
                  <input type="number" min={1} max={10} value={c.order ?? 1}
                    onChange={(e) => setKids((k) => k.map((x, j) => (j === i ? { ...x, order: Math.max(1, Number(e.target.value) || 1) } : x)))}
                    className="ml-2 w-16 rounded-md border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900" />
                </label>
              )}
              <span className="text-xs text-zinc-500">{data.year - c.birthYear}세{data.year - c.birthYear >= ch.minAge ? " · 대상" : c.birthYear === data.year ? " · 출산 공제" : " · 나이 기준 미만"}</span>
              <button className="text-xs text-red-600 underline" onClick={() => setKids((k) => k.filter((_, j) => j !== i))}>빼기</button>
            </li>
          ))}
        </ul>
        <button onClick={() => setKids((k) => [...k, { birthYear: data.year - 10 }])} className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700">자녀 추가</button>
        <div className="rounded-lg bg-emerald-50 p-4 dark:bg-emerald-950/30">
          <p className="text-2xl font-bold text-emerald-600">{formatWon(ch.credit)}</p>
          <p className="text-sm text-zinc-500">대상 자녀 {ch.eligible}명 {formatWon(ch.base)}{ch.birth > 0 && ` + 출산·입양 ${formatWon(ch.birth)}`}</p>
          <ul className="mt-2 list-disc pl-5 text-xs text-zinc-500">{ch.notes.map((n) => <li key={n}>{n}</li>)}</ul>
          <p className="mt-2 text-xs text-zinc-500">근거: <a className="underline" href={CHILD_LAW.url} target="_blank" rel="noreferrer">{CHILD_LAW.article}</a> ({CHILD_LAW.checkedAt} 확인)</p>
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        <h2 className="font-semibold">연금저축·IRP</h2>
        {PENSION_FIELDS.map((f) => (
          <div key={f.key} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm">{f.label}</p>
              <p className="text-xs text-zinc-500">{f.help}</p>
            </div>
            <WonInput value={data.pension[f.key] || null} onChange={(v) => update((d) => ({ ...d, pension: { ...d.pension, [f.key]: v ?? 0 } }))} />
          </div>
        ))}
        {!pen ? (
          <p className="text-sm text-zinc-500">설정에서 총급여를 넣으면 계산합니다.</p>
        ) : (
          <div className="rounded-lg bg-emerald-50 p-4 dark:bg-emerald-950/30">
            <p className="text-2xl font-bold text-emerald-600">{formatWon(pen.credit)}</p>
            <p className="text-sm text-zinc-500">공제 대상 {formatWon(pen.base + pen.isaExtra)} × {Math.round(pen.rate * 100)}%</p>
            {pen.base < 9_000_000 && (
              <p className="mt-1 text-sm">
                올해 안에 {formatWon(9_000_000 - pen.base)}을 더 넣으면 최대 {formatWon(Math.floor((9_000_000 - pen.base) * pen.rate))}을 더 공제받습니다(연금저축은 600만원까지, 나머지는 IRP로). 낼 세금이 그만큼 남아 있을 때만 다 돌려받습니다.
              </p>
            )}
            <ul className="mt-2 list-disc pl-5 text-xs text-zinc-500">{pen.notes.map((n) => <li key={n}>{n}</li>)}</ul>
            <p className="mt-2 text-xs text-zinc-500">근거: <a className="underline" href={PENSION_LAW.url} target="_blank" rel="noreferrer">{PENSION_LAW.article}</a> ({PENSION_LAW.checkedAt} 확인). 연말정산 미리보기에 자동으로 들어갑니다.</p>
          </div>
        )}
      </section>
    </main>
  );
}
