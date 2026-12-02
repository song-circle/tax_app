"use client";

import { useState } from "react";
import { useMyData } from "@/lib/store";
import { FIND_PLACES, due } from "@/lib/find";
import { STATUS_LABEL, formatWon } from "@/lib/format";
import type { TaxCategory, TaxItem, TaxStatus } from "@/lib/types";
import { WonInput } from "../ui";

const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });

const TAX_TYPES: Record<TaxCategory, string[]> = {
  national: ["국세환급금(미수령)", "종합소득세", "근로소득세(연말정산)", "양도소득세", "기타 국세"],
  local: ["지방세 환급금(미수령)", "자동차세", "재산세", "주민세", "지방소득세", "취득세", "기타 지방세"],
};

const blank = (): Omit<TaxItem, "id"> => ({
  scope: "personal",
  category: "local",
  taxType: "자동차세",
  period: `${new Date().getFullYear()}년`,
  amount: 0,
  status: "unpaid",
  dueDate: "",
  agency: "",
  note: "",
});

export default function ItemsPage() {
  const { data, loaded, update } = useMyData();
  const [form, setForm] = useState<Omit<TaxItem, "id">>(blank);
  const [editing, setEditing] = useState<string | null>(null);
  if (!loaded) return null;

  function save() {
    const item: TaxItem = { ...form, id: editing ?? crypto.randomUUID(), dueDate: form.dueDate || undefined, note: form.note || undefined };
    update((d) => ({ ...d, items: editing ? d.items.map((x) => (x.id === editing ? item : x)) : [...d.items, item] }));
    setForm(blank());
    setEditing(null);
  }

  return (
    <main className="mx-auto w-full max-w-5xl space-y-8 p-4 sm:p-6">
      <header>
        <h1 className="text-2xl font-bold">내 세금 찾기</h1>
        <p className="mt-1 text-sm text-zinc-500">
          홈택스·위택스에서 본인 인증으로 한 번씩 조회하고, 나온 금액을 아래 &apos;내 내역&apos;에 적어 두세요. 한눈에 화면에 모입니다.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">한 번씩 확인할 곳</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {FIND_PLACES.map((p) => {
            const at = data.checked[p.id];
            const todo = due(at);
            return (
              <li key={p.id} className={`rounded-xl border p-4 ${todo ? "border-amber-300 dark:border-amber-800" : "border-zinc-200 dark:border-zinc-800"}`}>
                <div className="flex items-start justify-between gap-2">
                  <b>{p.title}</b>
                  <span className={`whitespace-nowrap text-xs ${todo ? "text-amber-600" : "text-emerald-600"}`}>{at ? `${at} 확인` : "확인 전"}</span>
                </div>
                <p className="mt-1 text-sm text-zinc-500">{p.why}</p>
                <p className="mt-2 text-xs">{p.where} · {p.every}</p>
                <div className="mt-3 flex gap-2">
                  <a href={p.href} target="_blank" rel="noreferrer" className="rounded-md bg-zinc-900 px-3 py-1.5 text-xs text-white dark:bg-zinc-100 dark:text-zinc-900">사이트 열기</a>
                  <button onClick={() => update((d) => ({ ...d, checked: { ...d.checked, [p.id]: today() } }))} className="rounded-md border border-zinc-300 px-3 py-1.5 text-xs dark:border-zinc-700">
                    확인했어요
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-zinc-500">메뉴 이름은 사이트 개편으로 바뀔 수 있습니다. 사이트 검색창에 제목을 넣으면 찾기 쉽습니다.</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">내 내역</h2>
        {data.items.length === 0 ? (
          <p className="text-sm text-zinc-500">아직 없습니다. 조회해서 나온 환급금·고지·체납을 아래에서 추가하세요.</p>
        ) : (
          <ul className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {data.items.map((x) => (
              <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                <div>
                  <b>{x.taxType}</b> <span className="text-zinc-500">· {x.period}{x.agency ? ` · ${x.agency}` : ""}</span>
                  <div className="text-xs text-zinc-500">{STATUS_LABEL[x.status]}{x.dueDate ? ` · 기한 ${x.dueDate}` : ""}{x.note ? ` · ${x.note}` : ""}</div>
                </div>
                <div className="flex items-center gap-2">
                  <b>{formatWon(x.amount)}</b>
                  <button className="text-xs underline" onClick={() => { const { id, ...rest } = x; setForm({ ...blank(), ...rest, dueDate: rest.dueDate ?? "", note: rest.note ?? "" }); setEditing(id); }}>고치기</button>
                  <button className="text-xs text-red-600 underline" onClick={() => confirm("지울까요?") && update((d) => ({ ...d, items: d.items.filter((y) => y.id !== x.id) }))}>지우기</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        <h2 className="font-semibold">{editing ? "내역 고치기" : "내역 추가"}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">구분
            <select className="ml-2 rounded-md border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900" value={form.category}
              onChange={(e) => { const c = e.target.value as TaxCategory; setForm((f) => ({ ...f, category: c, taxType: TAX_TYPES[c][0] })); }}>
              <option value="national">국세(홈택스)</option>
              <option value="local">지방세(위택스)</option>
            </select>
          </label>
          <label className="text-sm">세목
            <select className="ml-2 rounded-md border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900" value={form.taxType} onChange={(e) => setForm((f) => ({ ...f, taxType: e.target.value }))}>
              {TAX_TYPES[form.category].map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
          <label className="text-sm">상태
            <select className="ml-2 rounded-md border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as TaxStatus }))}>
              {(Object.keys(STATUS_LABEL) as TaxStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </select>
          </label>
          <div className="flex items-center gap-2 text-sm">금액 <WonInput value={form.amount || null} onChange={(v) => setForm((f) => ({ ...f, amount: v ?? 0 }))} /></div>
          <label className="text-sm">기간
            <input className="ml-2 w-40 rounded-md border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900" value={form.period} onChange={(e) => setForm((f) => ({ ...f, period: e.target.value }))} placeholder="예: 2026년 2기" />
          </label>
          <label className="text-sm">납부기한
            <input type="date" className="ml-2 rounded-md border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900" value={form.dueDate ?? ""} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))} />
          </label>
          <label className="text-sm">기관
            <input className="ml-2 w-48 rounded-md border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900" value={form.agency} onChange={(e) => setForm((f) => ({ ...f, agency: e.target.value }))} placeholder="예: 마포구청" />
          </label>
          <label className="text-sm">메모
            <input className="ml-2 w-56 rounded-md border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900" value={form.note ?? ""} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} />
          </label>
        </div>
        <div className="flex gap-2">
          <button disabled={!form.amount} onClick={save} className="rounded-md bg-zinc-900 px-4 py-1.5 text-sm text-white disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900">{editing ? "고치기" : "추가"}</button>
          {editing && <button onClick={() => { setForm(blank()); setEditing(null); }} className="rounded-md border border-zinc-300 px-4 py-1.5 text-sm dark:border-zinc-700">취소</button>}
        </div>
      </section>
    </main>
  );
}
