"use client";

// 연말정산 따라가기: 공제 화면들을 순서대로 하나씩 보여 준다. 각 단계는 기존 화면을 그대로 쓴다.

import { useEffect, useRef, useState } from "react";
import { useMyData, type MyData } from "@/lib/store";
import { summarize } from "@/lib/summary";
import { formatWon } from "@/lib/format";
import { WonInput } from "../ui";
import { PdfImport } from "../pdf-import";
import { payslipYear, type Payslip } from "@/lib/payslip";
import RentPage from "../rent/page";
import CardPage from "../card/page";
import HousingPage from "../housing/page";
import MedicalPage from "../medical/page";
import FamilyPage from "../family/page";
import YearEndPage from "../yearend/page";

type YE = MyData["yearend"];

function IncomeStep() {
  const { data, update } = useMyData();
  const setYE = (k: keyof YE, v: number) => update((d) => ({ ...d, yearend: { ...d.yearend, [k]: v } }));
  const row = (label: string, help: string, input: React.ReactNode) => (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
      <div><p className="text-sm">{label}</p><p className="text-xs text-zinc-500">{help}</p></div>
      {input}
    </div>
  );
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">내 소득과 급여명세서</h1>
      <PdfImport />
      <PayslipEstimate />
      <section className="space-y-4 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        {row("연도", "연말정산할 해", (
          <select value={data.year} onChange={(e) => update((d) => ({ ...d, year: Number(e.target.value) }))}
            className="rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900">
            {[0, 1].map((i) => { const y = new Date().getFullYear() - i; return <option key={y} value={y}>{y}년</option>; })}
          </select>
        ))}
        {row("총급여", "연봉에서 식대 같은 비과세를 뺀 금액. 급여명세서 1년치 '과세 급여' 합계(12월 예상 포함)", <WonInput value={data.totalSalary} onChange={(v) => update((d) => ({ ...d, totalSalary: v }))} />)}
        {row("이미 낸 소득세", "급여명세서 '소득세' 1년 합계(지방소득세 빼고)", <WonInput value={data.yearend.prepaid || null} onChange={(v) => setYE("prepaid", v ?? 0)} />)}
        {row("국민연금·건강보험·고용보험", "급여명세서에서 내가 낸 금액 1년 합계", <WonInput value={data.yearend.socialInsurance || null} onChange={(v) => setYE("socialInsurance", v ?? 0)} />)}
        {row("그중 국민연금", "알면 넣으세요. 표준세액공제(13만원)와 비교할 때 씁니다", <WonInput value={data.yearend.nationalPension || null} onChange={(v) => setYE("nationalPension", v ?? 0)} />)}
        {row("근로 말고 다른 소득금액", "부업·프리랜서·이자 등. 없으면 비워 두기", <WonInput value={data.otherIncome} onChange={(v) => update((d) => ({ ...d, otherIncome: v }))} />)}
      </section>
    </div>
  );
}

// 급여명세서 한 달 치로 총급여·이미 낸 소득세·4대보험 1년 합계를 채운다.
function PayslipEstimate() {
  const { data, update } = useMyData();
  const thisYear = new Date().getFullYear() === data.year;
  const [p, setP] = useState<Payslip>({ monthlyTaxable: 0, monthlyIncomeTax: 0, monthlyInsurance: 0, months: 12, bonus: 0, bonusTax: 0 });
  const [done, setDone] = useState("");
  const set = (k: keyof Payslip, v: number | null) => setP((x) => ({ ...x, [k]: v ?? 0 }));
  const y = payslipYear(p);
  const fields: [keyof Payslip, string][] = [
    ["monthlyTaxable", "한 달 과세 급여 (식대 등 비과세 빼고)"],
    ["monthlyIncomeTax", "한 달 소득세 (지방소득세 빼고)"],
    ["monthlyInsurance", "한 달 국민연금+건강+고용보험"],
    ["bonus", "상여·성과급 1년 합계 (없으면 비움)"],
    ["bonusTax", "상여에서 뗀 소득세 합계"],
  ];
  function apply() {
    const keepIns = data.yearend.socialInsurance > 0 && !p.monthlyInsurance;
    update((d) => ({ ...d, totalSalary: y.totalSalary, yearend: { ...d.yearend, prepaid: y.prepaid, ...(keepIns ? {} : { socialInsurance: y.socialInsurance, nationalPension: 0 }) } }));
    setDone("채웠습니다. 아래 칸에서 확인하세요." + (keepIns ? " 4대보험은 간소화 PDF 값을 그대로 뒀습니다." : ""));
  }
  return (
    <details className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
      <summary className="cursor-pointer font-semibold">급여명세서 한 장으로 1년치 계산하기</summary>
      <div className="mt-4 space-y-3">
        <p className="text-sm text-zinc-500">매달 같은 금액이면 한 달 치만 넣으세요. {thisYear ? "아직 안 받은 달도 같은 금액으로 셉니다." : ""}</p>
        {fields.map(([k, label]) => (
          <div key={k} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-sm">{label}</span>
            <WonInput value={p[k] || null} onChange={(v) => set(k, v)} />
          </div>
        ))}
        <label className="flex items-center gap-2 text-sm">그해 일한 달
          <input type="number" min={1} max={12} value={p.months} onChange={(e) => set("months", Math.min(12, Math.max(1, Number(e.target.value) || 1)))}
            className="w-16 rounded-md border border-zinc-300 bg-white px-2 py-1 text-right dark:border-zinc-700 dark:bg-zinc-900" />개월
        </label>
        <p className="text-sm">→ 총급여 <b>{formatWon(y.totalSalary)}</b> · 이미 낸 소득세 <b>{formatWon(y.prepaid)}</b> · 4대보험 <b>{formatWon(y.socialInsurance)}</b></p>
        <button type="button" disabled={!p.monthlyTaxable} onClick={apply} className="rounded-md bg-zinc-900 px-4 py-2 text-sm text-white disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900">이 값으로 채우기</button>
        {done && <p className="text-sm text-emerald-700">{done}</p>}
      </div>
    </details>
  );
}

function PeopleStep() {
  const { data, update } = useMyData();
  const set = (k: "people" | "elderly" | "disabled", v: number) => update((d) => ({ ...d, yearend: { ...d.yearend, [k]: v } }));
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">가족</h1>
      <section className="space-y-4 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        <div className="flex flex-wrap gap-6 text-sm">
          {([["people", "기본공제 받는 사람(나 포함)", 1], ["elderly", "그중 70세 이상", 0], ["disabled", "그중 장애인", 0]] as const).map(([k, label, min]) => (
            <label key={k} className="flex items-center gap-2">{label}
              <input type="number" min={min} max={20} value={data.yearend[k]} onChange={(e) => set(k, Math.max(min, Number(e.target.value) || 0))}
                className="w-16 rounded-md border border-zinc-300 bg-white px-2 py-1 text-right dark:border-zinc-700 dark:bg-zinc-900" />명
            </label>
          ))}
        </div>
        <ul className="list-disc space-y-1 pl-5 text-xs text-zinc-500">
          <li>기본공제 대상: 소득금액 100만원 이하(근로소득만 있으면 총급여 500만원 이하)인 가족.</li>
          <li>부모님은 만 60세 이상(같이 안 살아도 실제로 부양하면 됨), 자녀는 20세 이하, 형제자매는 20세 이하 또는 60세 이상.</li>
          <li>형제끼리 같은 부모님을 둘 다 공제받으면 안 됩니다. 누가 받을지 정하세요.</li>
        </ul>
      </section>
    </div>
  );
}

const STEPS: { title: string; skip: string; render: () => React.ReactNode }[] = [
  { title: "소득", skip: "", render: () => <IncomeStep /> },
  { title: "가족", skip: "", render: () => <PeopleStep /> },
  { title: "월세", skip: "월세를 안 내면 건너뛰세요", render: () => <RentPage /> },
  { title: "카드", skip: "", render: () => <CardPage /> },
  { title: "주택자금", skip: "청약통장·전세대출·주택담보대출이 없으면 건너뛰세요", render: () => <HousingPage /> },
  { title: "의료비·교육비 등", skip: "해당 없으면 건너뛰세요", render: () => <MedicalPage /> },
  { title: "자녀·연금저축", skip: "해당 없으면 건너뛰세요", render: () => <FamilyPage /> },
  { title: "결과", skip: "", render: () => <YearEndPage /> },
];

export default function GuidePage() {
  const { data, loaded, update } = useMyData();
  const top = useRef<HTMLDivElement>(null);
  const step = Math.min(Math.max(0, data.guideStep), STEPS.length - 1);
  useEffect(() => {
    top.current?.scrollIntoView({ block: "start" });
  }, [step]);
  if (!loaded) return null;
  const go = (n: number) => update((d) => ({ ...d, guideStep: n }));
  const s = summarize(data);
  const cur = STEPS[step];

  return (
    <div className="space-y-6 scroll-mt-16" ref={top}>
      <div className="flex flex-wrap items-center gap-1 text-xs">
        {STEPS.map((x, i) => (
          <button key={x.title} onClick={() => go(i)}
            className={`rounded-full px-3 py-1 ${i === step ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900" : i < step ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300" : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800"}`}>
            {i + 1}. {x.title}
          </button>
        ))}
      </div>
      {s && step < STEPS.length - 1 && data.yearend.prepaid > 0 && (
        <p className="text-sm text-zinc-500">
          지금까지: {s.yearEnd.balance <= 0 ? <b className="text-emerald-600">{formatWon(-s.yearEnd.balance)} 돌려받음</b> : <b className="text-red-600">{formatWon(s.yearEnd.balance)} 더 냄</b>} (예상)
        </p>
      )}
      {cur.skip && <p className="text-xs text-zinc-500">{cur.skip}.</p>}

      {cur.render()}

      <div className="sticky bottom-0 flex justify-between gap-2 border-t border-zinc-200 bg-white/95 py-3 dark:border-zinc-800 dark:bg-zinc-950/95">
        <button disabled={step === 0} onClick={() => go(step - 1)} className="rounded-md border border-zinc-300 px-4 py-2 text-sm disabled:opacity-40 dark:border-zinc-700">이전</button>
        {step < STEPS.length - 1 ? (
          <button onClick={() => go(step + 1)} className="rounded-md bg-zinc-900 px-5 py-2 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900">
            {cur.skip ? "다음 (없으면 그냥 다음)" : "다음"}
          </button>
        ) : (
          <button onClick={() => go(0)} className="rounded-md border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-700">처음부터 다시 보기</button>
        )}
      </div>
    </div>
  );
}
