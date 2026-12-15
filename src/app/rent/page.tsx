"use client";

import Link from "next/link";
import { emptyRent, useMyData, type RentData, type Tri } from "@/lib/store";
import { RENT_LAW, rentCredit } from "@/lib/tax/rent";
import { earnedIncomeAmount } from "@/lib/tax/earned";
import { formatWon } from "@/lib/format";
import { STATE_ICON, STATE_STYLE, TriPick, WonInput } from "../ui";

const QUESTIONS: { key: keyof RentData; q: string; help: string }[] = [
  { key: "homeless", q: "12월 31일에 우리 세대(주민등록등본에 같이 올라간 사람) 누구도 집이 없나요?", help: "분양권·입주권은 집으로 보지 않습니다." },
  { key: "householdHead", q: "주민등록등본에서 내가 세대주인가요?", help: "세대원이어도 세대주가 주택 관련 공제를 안 받으면 받을 수 있습니다." },
  { key: "smallHouse", q: "전용면적 85㎡ 이하이거나 기준시가 4억원 이하인 집인가요?", help: "원룸·투룸 대부분은 해당합니다. 오피스텔·고시원도 포함됩니다." },
  { key: "addressMatches", q: "주민등록 주소가 임대차계약서 주소와 같나요?", help: "전입신고를 해야 합니다." },
  { key: "contractInMyName", q: "계약서의 임차인이 나(또는 내가 기본공제 받는 가족)인가요?", help: "" },
];

export default function RentPage() {
  const { data, loaded, update } = useMyData();
  const rent = data.rent ?? emptyRent();
  const setRent = (fn: (r: RentData) => RentData) => update((d) => ({ ...d, rent: fn(d.rent ?? emptyRent()) }));
  const monthKeys = Array.from({ length: 12 }, (_, i) => `${data.year}-${String(i + 1).padStart(2, "0")}`);
  const paidOf = (m: string) => rent.payments.find((p) => p.month === m)?.amount ?? null;
  const setPaid = (m: string, v: number | null) =>
    setRent((r) => ({ ...r, payments: [...r.payments.filter((p) => p.month !== m), ...(v ? [{ month: m, amount: v }] : [])].sort((a, b) => a.month.localeCompare(b.month)) }));
  const fillAll = (upTo: number) =>
    setRent((r) => ({ ...r, payments: [...r.payments.filter((p) => !p.month.startsWith(`${data.year}-`)), ...monthKeys.slice(0, upTo).map((m) => ({ month: m, amount: r.monthly }))] }));

  const thisMonth = new Date().getFullYear() === data.year ? new Date().getMonth() + 1 : 12;
  // 월세를 넣으면 1월~이번 달 칸을 같은 금액으로 채운다. 칸을 따로 고친 적이 있으면(금액이 다르면) 건드리지 않는다.
  const setMonthly = (v: number) =>
    setRent((r) => {
      const mine = r.payments.filter((p) => p.month.startsWith(`${data.year}-`));
      const auto = mine.every((p) => p.amount === r.monthly);
      if (!auto || !v) return { ...r, monthly: v };
      return { ...r, monthly: v, payments: [...r.payments.filter((p) => !p.month.startsWith(`${data.year}-`)), ...monthKeys.slice(0, thisMonth).map((m) => ({ month: m, amount: v }))] };
    });

  if (!loaded) return null;
  const result =
    data.totalSalary === null
      ? null
      : rentCredit({
          year: data.year,
          totalSalary: data.totalSalary,
          comprehensiveIncome: data.otherIncome ? earnedIncomeAmount(data.totalSalary) + data.otherIncome : undefined,
          ...rent,
        });

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold">월세 세액공제</h1>
        <p className="mt-1 text-sm text-zinc-500">
          {data.year}년에 낸 월세로 돌려받을 수 있는 세금을 계산합니다. 입력한 내용은 이 기기에만 저장됩니다.
        </p>
      </header>

      <section className="space-y-3 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        <h2 className="font-semibold">1. 내 소득</h2>
        <div className="flex flex-wrap items-center gap-4">
          <label className="text-sm">
            연도{" "}
            <select value={data.year} onChange={(e) => update((d) => ({ ...d, year: Number(e.target.value) }))} className="rounded-md border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900">
              {[0, 1, 2, 3, 4, 5].map((i) => {
                const y = new Date().getFullYear() - i;
                return <option key={y} value={y}>{y}년</option>;
              })}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm" htmlFor="salary">총급여</label>
          <WonInput id="salary" value={data.totalSalary} onChange={(v) => update((d) => ({ ...d, totalSalary: v }))} placeholder="예: 40,000,000" />
        </div>
        <p className="text-xs text-zinc-500">
          총급여 = 연봉에서 식대(월 20만원까지) 같은 비과세 금액을 뺀 것. 원천징수영수증의 &apos;총급여&apos;(16번 칸)나 급여명세서 합계로 확인하세요.
          지난해 것은 홈택스 &gt; 지급명세서에서 볼 수 있습니다.
        </p>
      </section>

      <section className="space-y-4 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        <h2 className="font-semibold">2. 받을 수 있는지 확인</h2>
        {QUESTIONS.map((x) => (
          <div key={x.key} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div>
              <p className="text-sm">{x.q}</p>
              {x.help && <p className="text-xs text-zinc-500">{x.help}</p>}
            </div>
            <TriPick value={rent[x.key] as Tri} onChange={(v) => setRent((r) => ({ ...r, [x.key]: v }))} />
          </div>
        ))}
        {rent.householdHead === false && (
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm">세대주가 올해 월세·주택자금 같은 주택 관련 공제를 받나요?</p>
            <TriPick value={rent.headClaimsHousing} onChange={(v) => setRent((r) => ({ ...r, headClaimsHousing: v }))} />
          </div>
        )}
      </section>

      <section className="space-y-4 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        <h2 className="font-semibold">3. 낸 월세</h2>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm">계약서상 월세(관리비 빼고)</span>
          <WonInput value={rent.monthly || null} onChange={(v) => setMonthly(v ?? 0)} />
          <button type="button" disabled={!rent.monthly} onClick={() => fillAll(thisMonth)} className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm disabled:opacity-40 dark:border-zinc-700">
            1~{thisMonth}월 모두 냈어요
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {monthKeys.map((m) => (
            <div key={m} className="flex items-center gap-2">
              <span className="w-8 text-xs text-zinc-500">{Number(m.slice(5))}월</span>
              <WonInput value={paidOf(m)} onChange={(v) => setPaid(m, v)} />
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm">나라·지자체에서 받은 월세 지원금(청년월세 지원 등)</span>
          <WonInput value={rent.subsidy || null} onChange={(v) => setRent((r) => ({ ...r, subsidy: v ?? 0 }))} />
        </div>
      </section>

      <section className="space-y-4 rounded-xl border-2 border-emerald-300 p-5 dark:border-emerald-800">
        <h2 className="font-semibold">결과</h2>
        {!result ? (
          <p className="text-sm text-zinc-500">총급여를 넣으면 계산합니다.</p>
        ) : (
          <>
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-bold text-emerald-600">{formatWon(result.credit)}</span>
              <span className="text-sm text-zinc-500">
                {result.eligible === "ok" ? "돌려받을 수 있는 세금(예상)" : result.eligible === "unknown" ? "확인할 것을 모두 '예'로 확인하면 받을 수 있는 금액(예상)" : "요건이 맞지 않아 받을 수 없습니다"}
              </span>
            </div>
            <p className="text-sm text-zinc-500">
              낸 월세 {formatWon(result.paid)} → 공제 대상 {formatWon(result.eligibleRent)} × {Math.round(result.rate * 100)}%
            </p>
            <ul className="space-y-1 text-sm">
              {result.checks.map((c) => (
                <li key={c.label}>
                  <span className={`mr-2 font-bold ${STATE_STYLE[c.state]}`}>{STATE_ICON[c.state]}</span>
                  <b>{c.label}</b> <span className="text-zinc-500">— {c.note}</span>
                </li>
              ))}
            </ul>
            <ul className="list-disc space-y-1 pl-5 text-xs text-zinc-500">
              {result.notes.map((n) => <li key={n}>{n}</li>)}
            </ul>
            <div className="rounded-lg bg-zinc-50 p-4 text-sm dark:bg-zinc-900">
              <h3 className="mb-2 font-semibold">어디서 받나요</h3>
              <ol className="list-decimal space-y-1 pl-5">
                <li><b>연말정산({data.year + 1}년 1~2월):</b> 회사에 임대차계약서 사본, 주민등록등본, 월세를 낸 기록(계좌이체 내역 등)을 냅니다. 홈택스 간소화 자료에는 월세가 자동으로 나오지 않는 경우가 많습니다.</li>
                <li><b>놓쳤다면 {data.year + 1}년 5월</b> 종합소득세 신고 때 넣거나, 5년 안에 홈택스에서 <b>경정청구</b>로 돌려받을 수 있습니다.</li>
              </ol>
            </div>
            <p className="text-xs text-zinc-500">
              근거: <a className="underline" href={RENT_LAW.url} target="_blank" rel="noreferrer">{RENT_LAW.article}</a> ({RENT_LAW.checkedAt} 확인). 이 계산은 참고용이며 세무 상담이 아닙니다. 최종 금액은 회사 연말정산 결과나 홈택스에서 확인하세요.
            </p>
          </>
        )}
      </section>
      <p className="text-xs text-zinc-500"><Link className="underline" href="/settings/">내 정보·설정</Link>에서 자료를 파일로 내보내거나 지울 수 있습니다.</p>
    </div>
  );
}
