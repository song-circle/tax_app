"use client";

import { emptyRent, useMyData, type MyData, type Tri } from "@/lib/store";
import { HOUSING_LAW, housingDeduction, type MortgageTier } from "@/lib/tax/housing";
import { formatWon } from "@/lib/format";
import { TriPick, WonInput } from "../ui";

type H = MyData["housing"];

const TIERS: { v: MortgageTier; label: string }[] = [
  { v: "none", label: "주택담보대출 없음" },
  { v: "t2000", label: "15년 이상 + 고정금리 + 처음부터 나눠 갚기 (2,000만원)" },
  { v: "t1800", label: "15년 이상 + 고정금리나 나눠 갚기 중 하나 (1,800만원)" },
  { v: "t800", label: "15년 이상, 그 밖 (800만원)" },
  { v: "t600", label: "10년 이상 + 고정금리나 나눠 갚기 중 하나 (600만원)" },
];

export default function HousingPage() {
  const { data, loaded, update } = useMyData();
  if (!loaded) return null;
  const rent = data.rent ?? emptyRent();
  const setRent = (patch: Partial<typeof rent>) => update((d) => ({ ...d, rent: { ...(d.rent ?? emptyRent()), ...patch } }));
  const setH = (patch: Partial<H>) => update((d) => ({ ...d, housing: { ...d.housing, ...patch } }));
  const homelessHead: boolean | null = rent.homeless === true && rent.householdHead === true ? true : rent.homeless === false || rent.householdHead === false ? false : null;
  const r = data.totalSalary === null ? null : housingDeduction({ totalSalary: data.totalSalary, homelessHead, ...data.housing });

  return (
    <main className="mx-auto w-full max-w-5xl space-y-8 p-4 sm:p-6">
      <header>
        <h1 className="text-2xl font-bold">주택자금 소득공제</h1>
        <p className="mt-1 text-sm text-zinc-500">청약통장, 전세대출 상환, 주택담보대출 이자로 줄어드는 소득을 계산합니다.</p>
      </header>

      <section className="space-y-3 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        <h2 className="font-semibold">무주택 세대주인가요? <span className="text-xs font-normal text-zinc-500">(월세 공제 화면과 같은 답을 씁니다)</span></h2>
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm">12월 31일에 우리 세대 누구도 집이 없나요?</p>
          <TriPick value={rent.homeless} onChange={(v: Tri) => setRent({ homeless: v })} />
        </div>
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm">내가 세대주인가요?</p>
          <TriPick value={rent.householdHead} onChange={(v: Tri) => setRent({ householdHead: v })} />
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        {([
          ["subscription", "주택청약종합저축 납입액", "올해 넣은 금액. 300만원까지 40%"],
          ["leaseRepay", "전세자금대출 원리금 상환액", "올해 갚은 원금 + 이자. 40%"],
        ] as const).map(([k, label, help]) => (
          <div key={k} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="text-sm">{label}</p><p className="text-xs text-zinc-500">{help}</p></div>
            <WonInput value={data.housing[k] || null} onChange={(v) => setH({ [k]: v ?? 0 })} />
          </div>
        ))}
        <div className="space-y-2">
          <p className="text-sm">주택담보대출(장기주택저당차입금) 조건</p>
          <select value={data.housing.tier} onChange={(e) => setH({ tier: e.target.value as MortgageTier })}
            className="w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm sm:w-auto dark:border-zinc-700 dark:bg-zinc-900">
            {TIERS.map((t) => <option key={t.v} value={t.v}>{t.label}</option>)}
          </select>
          {data.housing.tier !== "none" && (
            <div className="flex items-center gap-3"><span className="text-sm">올해 낸 이자</span>
              <WonInput value={data.housing.mortgageInterest || null} onChange={(v) => setH({ mortgageInterest: v ?? 0 })} />
            </div>
          )}
        </div>
      </section>

      {!r ? (
        <p className="text-sm text-zinc-500">설정에서 총급여를 넣으면 계산합니다.</p>
      ) : (
        <section className="space-y-3 rounded-xl border-2 border-emerald-300 p-5 dark:border-emerald-800">
          <p className="text-3xl font-bold text-emerald-600">{formatWon(r.deduction)} <span className="text-sm font-normal text-zinc-500">소득공제</span></p>
          <p className="text-sm text-zinc-500">청약 {formatWon(r.subscription)} · 전세대출 {formatWon(r.lease)} · 주택담보대출 이자 {formatWon(r.mortgage)}</p>
          <ul className="list-disc space-y-1 pl-5 text-xs text-zinc-500">{r.notes.map((n) => <li key={n}>{n}</li>)}</ul>
          <p className="text-xs text-zinc-500">근거: <a className="underline" href={HOUSING_LAW.url} target="_blank" rel="noreferrer">{HOUSING_LAW.article}</a> ({HOUSING_LAW.checkedAt} 확인). 연말정산 미리보기에 자동으로 들어갑니다.</p>
        </section>
      )}
    </main>
  );
}
