"use client";

// 내 자료는 이 기기의 브라우저 저장소에만 둔다. 서버로 보내지 않는다.

import { useCallback, useSyncExternalStore } from "react";
import type { RentPayment } from "./tax/rent";
import type { TaxItem } from "./types";
import type { Child } from "./tax/child";
import type { MissedInput } from "./tax/missed";
import type { MortgageTier } from "./tax/housing";

export type Tri = boolean | null; // 예 / 아니오 / 모름

export interface RentData {
  homeless: Tri;
  householdHead: Tri;
  headClaimsHousing: Tri;
  smallHouse: Tri;
  addressMatches: Tri;
  contractInMyName: Tri;
  monthly: number; // 계약서상 월세(관리비 제외)
  payments: RentPayment[];
  subsidy: number;
  address: string; // 사용자 메모용, 계산에 안 씀
}

export interface MyData {
  version: 1;
  year: number; // 귀속연도
  totalSalary: number | null; // 총급여
  otherIncome: number | null; // 근로소득 말고 다른 종합소득금액(없으면 비움)
  rent: RentData | null;
  items: TaxItem[]; // 내가 등록한 고지·환급·체납 내역
  medical: { general: number; special: number; premature: number; infertility: number };
  donation: { special: number; general: number; religious: number };
  insedu: { insurance: number; disabledInsurance: number; eduSelf: number; eduPreschool: number[]; eduSchool: number[]; eduCollege: number[]; eduDisabled: number };
  missed: Record<string, MissedInput>; // 귀속연도 -> 지난 연말정산 다시 계산
  children: Child[];
  pension: { savings: number; irp: number; isaTransfer: number };
  housing: { subscription: number; leaseRepay: number; mortgageInterest: number; tier: MortgageTier };
  card: { credit: number; debit: number; culture: number; market: number; transit: number; children: number };
  yearend: { people: number; elderly: number; disabled: number; socialInsurance: number; nationalPension?: number; otherDeduction: number; otherCredit: number; prepaid: number };
  checked: Record<string, string>; // 한 번씩 확인할 곳: id -> 확인한 날짜(YYYY-MM-DD)
  claudeKey: string; // 선택: AI 분석용 본인 키
  aiConsent: boolean; // AI로 보내는 것에 동의
  showSample: boolean; // 대시보드에 샘플 데이터 보기
  guideStep: number; // 연말정산 따라가기에서 마지막으로 본 단계
}

const KEY = "tax-app:v1";

export const emptyRent = (): RentData => ({
  homeless: null,
  householdHead: null,
  headClaimsHousing: null,
  smallHouse: null,
  addressMatches: null,
  contractInMyName: null,
  monthly: 0,
  payments: [],
  subsidy: 0,
  address: "",
});

export function defaultData(today = new Date()): MyData {
  return {
    version: 1,
    year: today.getFullYear(),
    totalSalary: null,
    otherIncome: null,
    rent: null,
    items: [],
    medical: { general: 0, special: 0, premature: 0, infertility: 0 },
    donation: { special: 0, general: 0, religious: 0 },
    insedu: { insurance: 0, disabledInsurance: 0, eduSelf: 0, eduPreschool: [], eduSchool: [], eduCollege: [], eduDisabled: 0 },
    missed: {},
    children: [],
    pension: { savings: 0, irp: 0, isaTransfer: 0 },
    housing: { subscription: 0, leaseRepay: 0, mortgageInterest: 0, tier: "none" },
    card: { credit: 0, debit: 0, culture: 0, market: 0, transit: 0, children: 0 },
    yearend: { people: 1, elderly: 0, disabled: 0, socialInsurance: 0, otherDeduction: 0, otherCredit: 0, prepaid: 0 },
    checked: {},
    claudeKey: "",
    aiConsent: false,
    showSample: false,
    guideStep: 0,
  };
}

export function loadData(): MyData {
  if (typeof window === "undefined") return defaultData();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return defaultData();
    return { ...defaultData(), ...JSON.parse(raw) };
  } catch {
    return defaultData();
  }
}

export function saveData(d: MyData) {
  window.localStorage.setItem(KEY, JSON.stringify(d));
}

export function clearData() {
  window.localStorage.removeItem(KEY);
}

// 내보내기 파일에는 AI 키를 넣지 않는다.
export function exportJSON(d: MyData): string {
  return JSON.stringify({ ...d, claudeKey: "" }, null, 2);
}

export function importJSON(text: string, current: MyData): MyData {
  const x = JSON.parse(text);
  if (!x || x.version !== 1) throw new Error("이 앱에서 내보낸 파일이 아닙니다");
  return { ...defaultData(), ...x, claudeKey: current.claudeKey };
}

// 화면에서 쓰는 훅. 서버(정적 생성) 때는 null이라 loaded=false, 브라우저에서 저장소 값을 읽는다.
let cache: MyData | null = null;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const snapshot = () => (cache ??= loadData());

function setCache(next: MyData, persist: boolean) {
  cache = next;
  if (persist) saveData(next);
  listeners.forEach((fn) => fn());
}

export function useMyData() {
  const current = useSyncExternalStore(subscribe, snapshot, () => null);
  const update = useCallback((fn: (d: MyData) => MyData) => setCache(fn(snapshot()), true), []);
  const setData = useCallback((d: MyData) => setCache(d, false), []);
  return { data: current ?? defaultData(), loaded: current !== null, update, setData };
}
