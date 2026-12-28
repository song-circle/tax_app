"use client";

import { useState } from "react";
import { useMyData } from "@/lib/store";
import { claimDeadline, missed, type MissedInput } from "@/lib/tax/missed";
import { formatWon } from "@/lib/format";
import { WonInput } from "../ui";

const blank = (year: number): MissedInput => ({
  year,
  totalSalary: 0,
  taxBase: 0,
  decidedTax: 0,
  usedStandard: false, // 건강보험료를 공제받는 직장인은 대부분 표준세액공제를 안 받는다
  claimedMedical: 0,
  claimedDonation: 0,
  claimedPension: 0,
  missedPeople: 0,
  missedElderly: 0,
  missedDisabled: 0,
  missedRent: 0,
  missedMedical: 0,
  missedDonation: 0,
  missedPension: 0,
});

type MoneyKey = "health" | "totalSalary" | "taxBase" | "decidedTax" | "claimedMedical" | "claimedDonation" | "claimedPension" | "missedRent" | "missedMedical" | "missedDonation" | "missedPension";

const RECEIPT: { key: MoneyKey; label: string; help: string }[] = [
  { key: "totalSalary", label: "총급여", help: "원천징수영수증 '총급여'(16번)" },
  { key: "taxBase", label: "과세표준", help: "'종합소득 과세표준'(46번 근처)" },
  { key: "decidedTax", label: "결정세액(소득세)", help: "'결정세액' 줄의 소득세 칸" },
  { key: "claimedMedical", label: "그때 공제받은 의료비", help: "특별세액공제 '의료비' 공제대상금액. 없으면 0" },
  { key: "claimedDonation", label: "그때 공제받은 기부금", help: "없으면 0" },
  { key: "claimedPension", label: "그때 공제받은 연금저축·IRP", help: "연금계좌 공제대상금액. 없으면 0" },
];

const MISSED: { key: MoneyKey; label: string; help: string }[] = [
  { key: "missedRent", label: "빠뜨린 월세", help: "그해 낸 월세 합계. 무주택 세대주·전입신고 요건을 갖췄을 때만" },
  { key: "missedMedical", label: "빠뜨린 의료비", help: "간소화에 안 나온 병원·약국(안경, 해외 병원 제외), 실손보험금 뺀 금액" },
  { key: "missedDonation", label: "빠뜨린 기부금", help: "교회·절 헌금 등 영수증을 안 냈던 것" },
  { key: "missedPension", label: "빠뜨린 연금저축·IRP", help: "회사에 증명서를 안 내서 빠진 납입액" },
];

export default function MissedPage() {
  const { data, loaded, update } = useMyData();
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: 6 }, (_, i) => thisYear - 1 - i).filter((y) => new Date(`${claimDeadline(y)}T23:59:59+09:00`) >= new Date());
  const [year, setYear] = useState(years[0]);
  if (!loaded) return null;
  const x = data.missed[year] ?? blank(year);
  const set = (patch: Partial<MissedInput>) => update((d) => ({ ...d, missed: { ...d.missed, [year]: { ...(d.missed[year] ?? blank(year)), ...patch } } }));
  const ready = x.totalSalary > 0 && x.decidedTax >= 0 && x.taxBase > 0;
  const r = ready ? missed(x) : null;
  const total = Object.values(data.missed).map((m) => missed(m)).filter((m) => m.open).reduce((a, m) => a + m.refund + m.localRefund, 0);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold">놓친 공제 찾기 (경정청구)</h1>
        <p className="mt-1 text-sm text-zinc-500">
          지난 연말정산에서 빠뜨린 월세·가족·의료비 등이 있으면 5년 안에 홈택스에서 &apos;경정청구&apos;로 돌려받을 수 있습니다. 그해 원천징수영수증 숫자를 넣고 빠뜨린 것을 적으세요.
        </p>
        {total > 0 && <p className="mt-2 font-semibold text-emerald-600">지금까지 찾은 금액 합계: {formatWon(total)} (지방소득세 포함, 예상)</p>}
      </header>

      <div className="flex flex-wrap gap-2">
        {years.map((y) => (
          <button key={y} onClick={() => setYear(y)}
            className={`rounded-md px-3 py-1.5 text-sm ${y === year ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900" : "border border-zinc-300 dark:border-zinc-700"}`}>
            {y}년 귀속 <span className="text-xs opacity-70">~{claimDeadline(y).slice(0, 7)}</span>
          </button>
        ))}
      </div>

      <section className="space-y-3 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        <h2 className="font-semibold">{year}년 원천징수영수증에서</h2>
        <p className="text-xs text-zinc-500">홈택스 &gt; 지급명세서 등 제출내역 &gt; 근로소득 원천징수영수증에서 볼 수 있습니다.</p>
        {RECEIPT.map((f) => (
          <div key={f.key} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="text-sm">{f.label}</p><p className="text-xs text-zinc-500">{f.help}</p></div>
            <WonInput value={x[f.key] || null} onChange={(v) => set({ [f.key]: v ?? 0 })} />
          </div>
        ))}
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={x.usedStandard} onChange={(e) => set({ usedStandard: e.target.checked })} />
          그해 &apos;표준세액공제 13만원&apos;을 받았다 (영수증의 표준세액공제 칸에 130,000이 있으면)
        </label>
        {x.usedStandard && (
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="text-sm">그해 낸 건강·장기요양·고용보험료</p><p className="text-xs text-zinc-500">표준세액공제를 포기하면 이 보험료를 대신 공제받을 수 있습니다. 국민연금은 빼고 넣으세요.</p></div>
            <WonInput value={x.health || null} onChange={(v) => set({ health: v ?? 0 })} />
          </div>
        )}
      </section>

      <section className="space-y-3 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        <h2 className="font-semibold">빠뜨린 것</h2>
        <div className="flex flex-wrap gap-6 text-sm">
          {([
            ["missedPeople", "빠뜨린 가족(부모님·배우자·자녀 등)"],
            ["missedElderly", "그중 70세 이상"],
            ["missedDisabled", "그중 장애인"],
          ] as const).map(([k, label]) => (
            <label key={k} className="flex items-center gap-2">{label}
              <input type="number" min={0} max={10} value={x[k]} onChange={(e) => set({ [k]: Math.max(0, Number(e.target.value) || 0) })}
                className="w-16 rounded-md border border-zinc-300 bg-white px-2 py-1 text-right dark:border-zinc-700 dark:bg-zinc-900" />명
            </label>
          ))}
        </div>
        {MISSED.map((f) => (
          <div key={f.key} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="text-sm">{f.label}</p><p className="text-xs text-zinc-500">{f.help}</p></div>
            <WonInput value={x[f.key] || null} onChange={(v) => set({ [f.key]: v ?? 0 })} />
          </div>
        ))}
      </section>

      {r && (
        <section className="space-y-3 rounded-xl border-2 border-emerald-300 p-5 dark:border-emerald-800">
          <p className="text-3xl font-bold text-emerald-600">
            {formatWon(r.refund + r.localRefund)} <span className="text-sm font-normal text-zinc-500">돌려받을 수 있음(예상) — 소득세 {formatWon(r.refund)} + 지방소득세 {formatWon(r.localRefund)}</span>
          </p>
          {r.parts.length > 0 && (
            <ul className="text-sm">{r.parts.map((p) => <li key={p.label}>{p.label}: {p.amount < 0 ? "−" : ""}{formatWon(Math.abs(p.amount))}</li>)}</ul>
          )}
          <div className="rounded-lg bg-zinc-50 p-4 text-sm dark:bg-zinc-900">
            <h3 className="mb-2 font-semibold">신청 방법</h3>
            <ol className="list-decimal space-y-1 pl-5">
              <li>홈택스 &gt; 신고/납부 &gt; 종합소득세 &gt; 경정청구 메뉴에서 &apos;근로소득자 경정청구&apos;를 고릅니다(메뉴 이름은 바뀔 수 있음, 검색창에 &apos;경정청구&apos;).</li>
              <li>빠뜨린 항목을 넣고 증빙을 올립니다: 월세는 임대차계약서·주민등록등본·이체 내역, 가족은 가족관계증명서, 기부금은 영수증.</li>
              <li>지방소득세는 위택스에서 따로 경정청구하거나, 홈택스 신청 뒤 안내에 따라 같이 진행합니다.</li>
              <li>마감: <b>{r.deadline}</b>. 보통 2개월 안에 결과가 나옵니다.</li>
            </ol>
          </div>
          <ul className="list-disc space-y-1 pl-5 text-xs text-zinc-500">{r.notes.map((n) => <li key={n}>{n}</li>)}</ul>
          <p className="text-xs text-zinc-500">근거: 국세기본법 제45조의2(경정 등의 청구), 소득세법·조세특례제한법 각 공제 조문. 참고용 계산이며 세무 상담이 아닙니다.</p>
        </section>
      )}
    </div>
  );
}
