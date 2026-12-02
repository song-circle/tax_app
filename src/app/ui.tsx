"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Tri } from "@/lib/store";

export function Nav() {
  const path = usePathname();
  const links = [
    { href: "/", label: "한눈에" },
    { href: "/yearend/", label: "연말정산" },
    { href: "/items/", label: "세금 찾기" },
    { href: "/missed/", label: "놓친 공제" },
    { href: "/rent/", label: "월세 공제" },
    { href: "/card/", label: "카드" },
    { href: "/housing/", label: "주택자금" },
    { href: "/family/", label: "자녀·연금저축" },
    { href: "/medical/", label: "의료비·교육비 등" },
    { href: "/settings/", label: "내 정보·설정" },
  ];
  return (
    <nav className="sticky top-0 z-10 border-b border-zinc-200 bg-white/90 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90">
      <div className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 py-2 sm:px-6">
        {links.map((l) => {
          const on = l.href === "/" ? path === "/" : path.startsWith(l.href.replace(/\/$/, ""));
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-sm ${on ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900" : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"}`}
            >
              {l.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function TriPick({ value, onChange }: { value: Tri; onChange: (v: Tri) => void }) {
  const opts: { v: Tri; label: string }[] = [
    { v: true, label: "예" },
    { v: false, label: "아니오" },
    { v: null, label: "모름" },
  ];
  return (
    <div className="inline-flex overflow-hidden rounded-md border border-zinc-300 dark:border-zinc-700">
      {opts.map((o) => (
        <button
          key={String(o.v)}
          type="button"
          onClick={() => onChange(o.v)}
          className={`px-3 py-1 text-sm ${value === o.v ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900" : "bg-white text-zinc-600 hover:bg-zinc-50 dark:bg-zinc-900 dark:text-zinc-300"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// 원 단위 숫자 입력: 쉼표를 보여 주고 숫자만 받는다.
export function WonInput({ value, onChange, placeholder, id }: { value: number | null; onChange: (v: number | null) => void; placeholder?: string; id?: string }) {
  return (
    <div className="flex items-center gap-1">
      <input
        id={id}
        inputMode="numeric"
        placeholder={placeholder}
        value={value === null || Number.isNaN(value) ? "" : new Intl.NumberFormat("ko-KR").format(value)}
        onChange={(e) => {
          const digits = e.target.value.replace(/[^0-9]/g, "");
          onChange(digits === "" ? null : Number(digits));
        }}
        className="w-44 rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-right text-sm dark:border-zinc-700 dark:bg-zinc-900"
      />
      <span className="text-sm text-zinc-500">원</span>
    </div>
  );
}

export const STATE_STYLE = {
  ok: "text-emerald-600",
  fail: "text-red-600",
  unknown: "text-amber-600",
} as const;
export const STATE_ICON = { ok: "✔", fail: "✖", unknown: "?" } as const;
