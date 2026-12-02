"use client";

import Link from "next/link";
import { useMyData, type MyData } from "@/lib/store";
import { MEDICAL_LAW, medicalCredit } from "@/lib/tax/medical";
import { DONATION_LAW, donationCredit } from "@/lib/tax/donation";
import { INSEDU_LAW, insEduCredit } from "@/lib/tax/insedu";
import { earnedIncomeAmount } from "@/lib/tax/earned";
import { formatWon } from "@/lib/format";
import { WonInput } from "../ui";

type Med = MyData["medical"];
type Don = MyData["donation"];
type IE = MyData["insedu"];
type EduList = "eduPreschool" | "eduSchool" | "eduCollege";

const EDU_LISTS: { key: EduList; label: string; cap: string }[] = [
  { key: "eduPreschool", label: "취학 전 아동", cap: "1명당 300만원" },
  { key: "eduSchool", label: "초·중·고등학생", cap: "1명당 300만원" },
  { key: "eduCollege", label: "대학생", cap: "1명당 900만원" },
];

const MED_FIELDS: { key: keyof Med; label: string; help: string }[] = [
  { key: "special", label: "나·6세 이하·65세 이상·장애인 가족 의료비", help: "한도 없음. 15%" },
  { key: "general", label: "그 밖의 가족(기본공제 받는 부양가족) 의료비", help: "공제 대상 700만원까지. 15%" },
  { key: "premature", label: "미숙아·선천성이상아 의료비", help: "20%" },
  { key: "infertility", label: "난임시술비", help: "30%" },
];

const DON_FIELDS: { key: keyof Don; label: string; help: string }[] = [
  { key: "special", label: "특례기부금", help: "국가·지자체, 재난 구호(사랑의열매 재난성금 등), 국립대학 등" },
  { key: "general", label: "일반기부금 (종교단체 아님)", help: "사회복지법인, 공익법인, 유니세프 같은 단체" },
  { key: "religious", label: "일반기부금 (종교단체)", help: "교회·절·성당 헌금" },
];

export default function MedicalPage() {
  const { data, loaded, update } = useMyData();
  if (!loaded) return null;
  const salary = data.totalSalary;
  const income = salary === null ? null : earnedIncomeAmount(salary) + (data.otherIncome ?? 0);
  const med = salary === null ? null : medicalCredit({ totalSalary: salary, ...data.medical });
  const don = income === null ? null : donationCredit({ incomeAmount: income, ...data.donation });
  const ie = insEduCredit(data.insedu);
  const setIE = (patch: Partial<IE>) => update((d) => ({ ...d, insedu: { ...d.insedu, ...patch } }));

  return (
    <main className="mx-auto w-full max-w-5xl space-y-8 p-4 sm:p-6">
      <header>
        <h1 className="text-2xl font-bold">의료비·기부금·보험료·교육비 공제</h1>
        <p className="mt-1 text-sm text-zinc-500">
          {data.year}년에 쓴 의료비·교육비·보험료와 낸 기부금으로 줄어드는 세금을 계산합니다.
          {salary === null && <> 먼저 <Link className="underline" href="/rent/">월세 공제</Link>나 <Link className="underline" href="/settings/">설정</Link>에서 총급여를 넣으세요.</>}
        </p>
      </header>

      <section className="space-y-3 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        <h2 className="font-semibold">의료비</h2>
        <p className="text-xs text-zinc-500">실손보험으로 돌려받은 금액은 빼고 적으세요. 홈택스 연말정산 간소화 &gt; 의료비에서 사람별 합계를 볼 수 있습니다.</p>
        {MED_FIELDS.map((f) => (
          <div key={f.key} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm">{f.label}</p>
              <p className="text-xs text-zinc-500">{f.help}</p>
            </div>
            <WonInput value={data.medical[f.key] || null} onChange={(v) => update((d) => ({ ...d, medical: { ...d.medical, [f.key]: v ?? 0 } }))} />
          </div>
        ))}
        {med && (
          <div className="rounded-lg bg-emerald-50 p-4 dark:bg-emerald-950/30">
            <p className="text-2xl font-bold text-emerald-600">{formatWon(med.credit)}</p>
            <p className="text-sm text-zinc-500">
              총급여 3% {formatWon(med.threshold)}를 넘은 금액: 본인 등 {formatWon(med.bases.special)} · 그 밖의 가족 {formatWon(med.bases.general)}
              {med.bases.premature > 0 && ` · 미숙아 ${formatWon(med.bases.premature)}`}
              {med.bases.infertility > 0 && ` · 난임 ${formatWon(med.bases.infertility)}`}
            </p>
            <ul className="mt-2 list-disc pl-5 text-xs text-zinc-500">{med.notes.map((n) => <li key={n}>{n}</li>)}</ul>
            <p className="mt-2 text-xs text-zinc-500">근거: <a className="underline" href={MEDICAL_LAW.url} target="_blank" rel="noreferrer">{MEDICAL_LAW.article}</a> ({MEDICAL_LAW.checkedAt} 확인)</p>
          </div>
        )}
      </section>

      <section className="space-y-3 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        <h2 className="font-semibold">기부금</h2>
        {DON_FIELDS.map((f) => (
          <div key={f.key} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm">{f.label}</p>
              <p className="text-xs text-zinc-500">{f.help}</p>
            </div>
            <WonInput value={data.donation[f.key] || null} onChange={(v) => update((d) => ({ ...d, donation: { ...d.donation, [f.key]: v ?? 0 } }))} />
          </div>
        ))}
        {don && (
          <div className="rounded-lg bg-emerald-50 p-4 dark:bg-emerald-950/30">
            <p className="text-2xl font-bold text-emerald-600">{formatWon(don.credit)}</p>
            <p className="text-sm text-zinc-500">공제 대상 {formatWon(don.base)}{don.overLimit > 0 && ` · 한도 초과 ${formatWon(don.overLimit)}(이월 가능)`}</p>
            <ul className="mt-2 list-disc pl-5 text-xs text-zinc-500">{don.notes.map((n) => <li key={n}>{n}</li>)}</ul>
            <p className="mt-2 text-xs text-zinc-500">근거: <a className="underline" href={DONATION_LAW.url} target="_blank" rel="noreferrer">{DONATION_LAW.article}</a> ({DONATION_LAW.checkedAt} 확인)</p>
          </div>
        )}
      </section>

      <section className="space-y-3 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        <h2 className="font-semibold">보험료</h2>
        {([
          ["insurance", "보장성 보험료", "실손·암·자동차보험 등. 100만원까지 12%"],
          ["disabledInsurance", "장애인 전용 보장성 보험료", "100만원까지 15%"],
        ] as const).map(([k, label, help]) => (
          <div key={k} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="text-sm">{label}</p><p className="text-xs text-zinc-500">{help}</p></div>
            <WonInput value={data.insedu[k] || null} onChange={(v) => setIE({ [k]: v ?? 0 })} />
          </div>
        ))}
        <p className="text-lg font-bold text-emerald-600">{formatWon(ie.insurance)}</p>
      </section>

      <section className="space-y-3 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        <h2 className="font-semibold">교육비</h2>
        {([
          ["eduSelf", "내 교육비", "대학원·학자금 대출 상환 등. 한도 없음"],
          ["eduDisabled", "장애인 특수교육비", "한도 없음"],
        ] as const).map(([k, label, help]) => (
          <div key={k} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="text-sm">{label}</p><p className="text-xs text-zinc-500">{help}</p></div>
            <WonInput value={data.insedu[k] || null} onChange={(v) => setIE({ [k]: v ?? 0 })} />
          </div>
        ))}
        {EDU_LISTS.map((l) => (
          <div key={l.key} className="space-y-2">
            <p className="text-sm">{l.label} <span className="text-xs text-zinc-500">({l.cap})</span></p>
            {data.insedu[l.key].map((v, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="w-10 text-xs text-zinc-500">{i + 1}명</span>
                <WonInput value={v || null} onChange={(nv) => setIE({ [l.key]: data.insedu[l.key].map((x, j) => (j === i ? nv ?? 0 : x)) })} />
                <button className="text-xs text-red-600 underline" onClick={() => setIE({ [l.key]: data.insedu[l.key].filter((_, j) => j !== i) })}>빼기</button>
              </div>
            ))}
            <button onClick={() => setIE({ [l.key]: [...data.insedu[l.key], 0] })} className="rounded-md border border-zinc-300 px-3 py-1 text-xs dark:border-zinc-700">{l.label} 추가</button>
          </div>
        ))}
        <p className="text-lg font-bold text-emerald-600">{formatWon(ie.education)} <span className="text-sm font-normal text-zinc-500">공제 대상 {formatWon(ie.eduBase)} × 15%</span></p>
        <ul className="list-disc space-y-1 pl-5 text-xs text-zinc-500">{ie.notes.map((n) => <li key={n}>{n}</li>)}</ul>
        <p className="text-xs text-zinc-500">근거: <a className="underline" href={INSEDU_LAW.url} target="_blank" rel="noreferrer">{INSEDU_LAW.article}</a> (원문 미확인)</p>
      </section>

      <p className="text-xs text-zinc-500">
        세액공제 합계는 낼 세금(산출세액)보다 클 수 없고, 표준세액공제(13만원)와 함께 받을 수 없어서 실제 환급액은 다를 수 있습니다. 참고용 계산이며 세무 상담이 아닙니다.
      </p>
    </main>
  );
}
