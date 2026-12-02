"use client";

import Link from "next/link";
import { useMyData, type MyData } from "@/lib/store";
import { CARD_LAW, cardDeduction } from "@/lib/tax/card";
import { formatWon } from "@/lib/format";
import { WonInput } from "../ui";

type Card = MyData["card"];

const FIELDS: { key: Exclude<keyof Card, "children">; label: string; help: string }[] = [
  { key: "credit", label: "신용카드", help: "아래 칸(전통시장·대중교통·도서공연)에 넣은 금액은 빼고. 15%" },
  { key: "debit", label: "체크카드·현금영수증", help: "선불카드·지역화폐 포함. 30%" },
  { key: "culture", label: "도서·신문·공연·박물관·미술관·영화·체육시설", help: "총급여 7천만원 이하만 30%" },
  { key: "market", label: "전통시장", help: "40%" },
  { key: "transit", label: "대중교통", help: "버스·지하철·기차. 40%" },
];

export default function CardPage() {
  const { data, loaded, update } = useMyData();
  if (!loaded) return null;
  const set = (k: keyof Card, v: number) => update((d) => ({ ...d, card: { ...d.card, [k]: v } }));
  const r = data.totalSalary === null ? null : cardDeduction({ totalSalary: data.totalSalary, ...data.card });
  const month = new Date().getMonth() + 1;

  return (
    <main className="mx-auto w-full max-w-5xl space-y-8 p-4 sm:p-6">
      <header>
        <h1 className="text-2xl font-bold">신용카드 등 소득공제</h1>
        <p className="mt-1 text-sm text-zinc-500">
          {data.year}년에 쓴 카드·현금영수증으로 줄어드는 소득을 계산합니다. 금액은 홈택스 연말정산 간소화(1월 15일 이후)나 카드사 앱의 &apos;연말정산 예상&apos;에서 볼 수 있습니다.
          {data.totalSalary === null && <> 먼저 <Link className="underline" href="/settings/">설정</Link>에서 총급여를 넣으세요.</>}
        </p>
      </header>

      <section className="space-y-4 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        {FIELDS.map((f) => (
          <div key={f.key} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm">{f.label}</p>
              <p className="text-xs text-zinc-500">{f.help}</p>
            </div>
            <WonInput value={data.card[f.key] || null} onChange={(v) => set(f.key, v ?? 0)} />
          </div>
        ))}
        <label className="flex items-center gap-2 text-sm">
          기본공제 받는 자녀
          <input type="number" min={0} max={10} value={data.card.children} onChange={(e) => set("children", Math.max(0, Number(e.target.value) || 0))}
            className="w-16 rounded-md border border-zinc-300 bg-white px-2 py-1 text-right dark:border-zinc-700 dark:bg-zinc-900" />
          명 <span className="text-xs text-zinc-500">(공제 한도가 늘어납니다)</span>
        </label>
        {month < 12 && <p className="text-xs text-amber-600">아직 {month}월입니다. 12월까지 쓸 금액을 예상해서 넣으면 연말 결과에 가깝습니다.</p>}
      </section>

      {r && (
        <section className="space-y-3 rounded-xl border-2 border-emerald-300 p-5 dark:border-emerald-800">
          <p className="text-3xl font-bold text-emerald-600">{formatWon(r.deduction)} <span className="text-sm font-normal text-zinc-500">소득공제(세금이 아니라 소득에서 빠지는 금액)</span></p>
          <p className="text-sm text-zinc-500">
            쓴 돈 {formatWon(r.spent)} · 총급여 25% {formatWon(r.threshold)}{r.spent <= r.threshold && ` — 아직 ${formatWon(r.threshold - r.spent)} 더 써야 공제가 시작됩니다`}
          </p>
          <table className="w-full max-w-lg text-sm">
            <tbody>
              {r.parts.map((p) => (
                <tr key={p.label} className="border-t border-zinc-200 dark:border-zinc-800">
                  <td className="py-1">{p.label}</td>
                  <td className="py-1 text-right text-zinc-500">{Math.round(p.rate * 100)}%</td>
                  <td className="py-1 text-right">{formatWon(p.deduct)}</td>
                </tr>
              ))}
              <tr className="border-t border-zinc-200 dark:border-zinc-800"><td className="py-1">기본 한도</td><td></td><td className="py-1 text-right">{formatWon(r.limit)}</td></tr>
              {r.extra > 0 && <tr><td className="py-1">추가 한도(전통시장·대중교통 등)</td><td></td><td className="py-1 text-right">+{formatWon(r.extra)}</td></tr>}
            </tbody>
          </table>
          <ul className="list-disc space-y-1 pl-5 text-xs text-zinc-500">{r.notes.map((n) => <li key={n}>{n}</li>)}</ul>
          <p className="text-xs text-zinc-500">
            근거: <a className="underline" href={CARD_LAW.url} target="_blank" rel="noreferrer">{CARD_LAW.article}</a> ({CARD_LAW.checkedAt} 확인). <Link className="underline" href="/yearend/">연말정산 미리보기</Link>에 자동으로 들어갑니다.
          </p>
        </section>
      )}
    </main>
  );
}
