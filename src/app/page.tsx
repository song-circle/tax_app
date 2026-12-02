"use client";

import Link from "next/link";
import { mockProfile } from "@/lib/mock-data";
import { useMyData } from "@/lib/store";
import { summarize } from "@/lib/summary";
import {
  STATUS_LABEL,
  STATUS_STYLE,
  actionLink,
  daysUntil,
  formatWon,
} from "@/lib/format";
import type { TaxItem, TaxProfile } from "@/lib/types";
import AnalysisPanel from "./analysis-panel";

function sum(items: TaxItem[]) {
  return items.reduce((acc, item) => acc + item.amount, 0);
}

export default function Home() {
  const { data, loaded } = useMyData();
  if (!loaded) return null;

  const calc = summarize(data);
  const rent = calc?.rent ?? null;
  const other = calc ? calc.medical + calc.donation : null;

  // 내가 등록한 내역이 있으면 그것을, 없으면 (켜 둔 경우) 샘플을 보여 준다.
  const mine: TaxProfile | null =
    data.items.length > 0
      ? { source: "mine", fetchedAt: "", taxpayer: { name: "", birthYear: 0, occupation: "" }, family: [], businesses: [], items: data.items, filings: [], extraFacts: [] }
      : null;
  const profile: TaxProfile | null = mine ?? (data.showSample ? mockProfile : null);

  if (!profile) {
    return (
      <main className="mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-6">
        <h1 className="text-2xl font-bold">내 세금 한눈에</h1>
        <Link href="/yearend/" className="block rounded-xl border-2 border-emerald-300 p-5 hover:bg-emerald-50/50 dark:border-emerald-800 dark:hover:bg-emerald-950/30">
          <p className="text-sm text-zinc-500">{data.year}년 연말정산 미리보기</p>
          {!calc ? (
            <p className="mt-1 text-sm">총급여와 급여명세서 금액을 넣으면 돌려받을지 더 낼지 계산합니다 →</p>
          ) : data.yearend.prepaid === 0 ? (
            <p className="mt-1 text-sm">이미 낸 소득세(급여명세서)를 넣으면 환급 예상액이 나옵니다 → 결정세액 {formatWon(calc.yearEnd.decidedTax)}</p>
          ) : (
            <p className={`mt-1 text-2xl font-bold ${calc.yearEnd.balance <= 0 ? "text-emerald-600" : "text-red-600"}`}>
              {calc.yearEnd.balance <= 0 ? `${formatWon(-calc.yearEnd.balance)} 돌려받음` : `${formatWon(calc.yearEnd.balance)} 더 냄`} <span className="text-sm font-normal text-zinc-500">예상</span>
            </p>
          )}
        </Link>
        <div className="grid gap-4 sm:grid-cols-2">
          <RentCard credit={rent?.credit ?? null} state={rent?.eligible ?? null} year={data.year} />
          <Link href="/medical/" className="block rounded-xl border border-emerald-200 p-5 hover:bg-emerald-50/50 dark:border-emerald-900 dark:hover:bg-emerald-950/30">
            <p className="text-sm text-zinc-500">{data.year}년 의료비·기부금 공제</p>
            {other ? <p className="mt-1 text-2xl font-bold text-emerald-600">{formatWon(other)} <span className="text-sm font-normal text-zinc-500">예상</span></p> : <p className="mt-1 text-sm">병원비·기부금이 있다면 넣어 보세요 →</p>}
          </Link>
        </div>
        <Link href="/items/" className="block rounded-xl border border-amber-300 p-5 hover:bg-amber-50/50 dark:border-amber-800 dark:hover:bg-amber-950/30">
          <p className="font-semibold">내 세금 찾기 →</p>
          <p className="mt-1 text-sm text-zinc-500">안 찾아간 환급금, 고지·체납을 홈택스·위택스에서 한 번씩 확인하고 적어 두면 여기에 모입니다.</p>
        </Link>
        <p className="text-xs text-zinc-500"><Link className="underline" href="/settings/">설정</Link>에서 샘플 데이터를 켜면 화면을 미리 볼 수 있습니다.</p>
      </main>
    );
  }

  const refundable = profile.items.filter((i) => i.status === "refundable");
  const toPay = profile.items.filter((i) => i.status === "unpaid" || i.status === "upcoming");
  const overdue = profile.items.filter((i) => i.status === "overdue");

  return (
    <main className="mx-auto w-full max-w-5xl space-y-8 p-4 sm:p-6">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">내 세금 한눈에</h1>
          {profile.source === "mock" && (
            <p className="text-sm text-zinc-500">
              {profile.taxpayer.name} · {profile.taxpayer.occupation}
            </p>
          )}
        </div>
        <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
          {profile.source === "mock" ? "샘플 데이터 (설정에서 끄기)" : <Link href="/items/" className="underline">내 내역 고치기</Link>}
        </span>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <SummaryCard label="돌려받을 돈" amount={sum(refundable)} count={refundable.length} tone="text-emerald-600" />
        <SummaryCard label="내야 할 돈" amount={sum(toPay)} count={toPay.length} tone="text-sky-600" />
        <SummaryCard label="체납" amount={sum(overdue)} count={overdue.length} tone="text-red-600" />
      </section>

      <Link href="/yearend/" className="block rounded-xl border-2 border-emerald-300 p-5 hover:bg-emerald-50/50 dark:border-emerald-800 dark:hover:bg-emerald-950/30">
          <p className="text-sm text-zinc-500">{data.year}년 연말정산 미리보기</p>
          {!calc ? (
            <p className="mt-1 text-sm">총급여와 급여명세서 금액을 넣으면 돌려받을지 더 낼지 계산합니다 →</p>
          ) : data.yearend.prepaid === 0 ? (
            <p className="mt-1 text-sm">이미 낸 소득세(급여명세서)를 넣으면 환급 예상액이 나옵니다 → 결정세액 {formatWon(calc.yearEnd.decidedTax)}</p>
          ) : (
            <p className={`mt-1 text-2xl font-bold ${calc.yearEnd.balance <= 0 ? "text-emerald-600" : "text-red-600"}`}>
              {calc.yearEnd.balance <= 0 ? `${formatWon(-calc.yearEnd.balance)} 돌려받음` : `${formatWon(calc.yearEnd.balance)} 더 냄`} <span className="text-sm font-normal text-zinc-500">예상</span>
            </p>
          )}
        </Link>
        <div className="grid gap-4 sm:grid-cols-2">
          <RentCard credit={rent?.credit ?? null} state={rent?.eligible ?? null} year={data.year} />
          <Link href="/medical/" className="block rounded-xl border border-emerald-200 p-5 hover:bg-emerald-50/50 dark:border-emerald-900 dark:hover:bg-emerald-950/30">
            <p className="text-sm text-zinc-500">{data.year}년 의료비·기부금 공제</p>
            {other ? <p className="mt-1 text-2xl font-bold text-emerald-600">{formatWon(other)} <span className="text-sm font-normal text-zinc-500">예상</span></p> : <p className="mt-1 text-sm">병원비·기부금이 있다면 넣어 보세요 →</p>}
          </Link>
        </div>

      <AnalysisPanel profile={profile} apiKey={data.claudeKey} consent={data.aiConsent} />

      <ItemTable title="국세 (홈택스)" items={profile.items.filter((i) => i.category === "national")} />
      <ItemTable title="지방세 (위택스)" items={profile.items.filter((i) => i.category === "local")} />

      {profile.filings.length > 0 && (
      <section>
        <h2 className="mb-3 text-lg font-semibold">신고 이력</h2>
        <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-zinc-50 text-left text-zinc-500 dark:bg-zinc-900">
              <tr>
                <th className="p-3">귀속연도</th>
                <th className="p-3">세목</th>
                <th className="p-3 text-right">총소득</th>
                <th className="p-3">반영된 공제</th>
                <th className="p-3 text-right">결정세액</th>
              </tr>
            </thead>
            <tbody>
              {profile.filings.map((f) => (
                <tr key={`${f.taxType}-${f.year}`} className="border-t border-zinc-200 dark:border-zinc-800">
                  <td className="p-3">{f.year}</td>
                  <td className="p-3">{f.taxType}</td>
                  <td className="p-3 text-right">{formatWon(f.totalIncome)}</td>
                  <td className="p-3 text-zinc-500">{f.deductions.map((d) => d.name).join(", ")}</td>
                  <td className="p-3 text-right">{formatWon(f.determinedTax)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      )}

      <footer className="pb-8 text-xs text-zinc-500">
        이 앱은 조회와 분석을 돕는 도구입니다. 환급 신청과 납부는 홈택스·위택스에서 직접 확인 후 진행하세요.
        복잡한 사안은 세무사 상담을 권장합니다.
      </footer>
    </main>
  );
}

function RentCard({ credit, state, year }: { credit: number | null; state: "ok" | "fail" | "unknown" | null; year: number }) {
  return (
    <Link href="/rent/" className="block rounded-xl border border-emerald-200 p-5 hover:bg-emerald-50/50 dark:border-emerald-900 dark:hover:bg-emerald-950/30">
      <p className="text-sm text-zinc-500">{year}년 월세 세액공제</p>
      {credit === null ? (
        <p className="mt-1 text-sm">월세를 내고 있다면 등록하고 돌려받을 금액을 확인하세요 →</p>
      ) : (
        <p className="mt-1 text-2xl font-bold text-emerald-600">
          {formatWon(credit)}{" "}
          <span className="text-sm font-normal text-zinc-500">{state === "ok" ? "예상" : state === "unknown" ? "확인할 것 남음" : "요건 안 맞음"}</span>
        </p>
      )}
    </Link>
  );
}

function SummaryCard({ label, amount, count, tone }: { label: string; amount: number; count: number; tone: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
      <p className="text-sm text-zinc-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${tone}`}>{formatWon(amount)}</p>
      <p className="mt-1 text-xs text-zinc-500">{count}건</p>
    </div>
  );
}

function ItemTable({ title, items }: { title: string; items: TaxItem[] }) {
  if (items.length === 0) return null;
  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-zinc-50 text-left text-zinc-500 dark:bg-zinc-900">
            <tr>
              <th className="p-3">구분</th>
              <th className="p-3">세목 / 기간</th>
              <th className="p-3 text-right">금액</th>
              <th className="p-3">상태</th>
              <th className="p-3">기한</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const action = actionLink(item);
              const days = item.dueDate ? daysUntil(item.dueDate) : null;
              return (
                <tr key={item.id} className="border-t border-zinc-200 align-top dark:border-zinc-800">
                  <td className="p-3 text-zinc-500">{item.scope === "personal" ? "개인" : "사업자"}</td>
                  <td className="p-3">
                    <div className="font-medium">{item.taxType}</div>
                    <div className="text-xs text-zinc-500">
                      {item.period} · {item.agency}
                    </div>
                    {item.note && <div className="mt-1 text-xs text-zinc-500">{item.note}</div>}
                  </td>
                  <td className="p-3 text-right font-medium">{formatWon(item.amount)}</td>
                  <td className="p-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs ${STATUS_STYLE[item.status]}`}>
                      {STATUS_LABEL[item.status]}
                    </span>
                  </td>
                  <td className="p-3 text-xs">
                    {item.dueDate ?? "-"}
                    {days !== null && item.status !== "paid" && (
                      <div className={days < 0 ? "text-red-600" : days <= 7 ? "text-amber-600" : "text-zinc-500"}>
                        {days < 0 ? `${-days}일 지남` : `D-${days}`}
                      </div>
                    )}
                  </td>
                  <td className="p-3 text-right">
                    {action && (
                      <a
                        href={action.href}
                        target="_blank"
                        rel="noreferrer"
                        className="whitespace-nowrap rounded-md bg-zinc-900 px-3 py-1.5 text-xs text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900"
                      >
                        {action.label}
                      </a>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
