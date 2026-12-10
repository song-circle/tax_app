"use client";

import { useState } from "react";
import { clearData, defaultData, exportJSON, importJSON, useMyData } from "@/lib/store";
import { parseYesone, pdfToXml } from "@/lib/yesone";
import { WonInput } from "../ui";

export default function SettingsPage() {
  const { data, loaded, update, setData } = useMyData();
  const [msg, setMsg] = useState("");
  const [pdfMsg, setPdfMsg] = useState("");
  if (!loaded) return null;

  function download() {
    const blob = new Blob([exportJSON(data)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `내세금-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMsg("내보냈습니다. 이 파일에는 내 소득 정보가 들어 있으니 안전한 곳에 두세요.");
  }

  async function upload(file: File) {
    try {
      const next = importJSON(await file.text(), data);
      update(() => next);
      setMsg("가져왔습니다.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  async function uploadPdf(file: File) {
    try {
      const f = parseYesone(await pdfToXml(new Uint8Array(await file.arrayBuffer())));
      const ask = `${f.year}년 간소화 자료로 보험료·의료비·교육비·카드·4대보험 칸을 덮어씁니다.` + (f.year !== data.year ? ` 귀속연도도 ${data.year}년에서 ${f.year}년으로 바꿉니다.` : "");
      if (!confirm(ask)) return;
      update((d) => ({
        ...d,
        year: f.year,
        medical: { ...d.medical, ...f.medical },
        insedu: { ...d.insedu, insurance: f.insurance, disabledInsurance: f.disabledInsurance, eduSelf: f.eduSelf },
        card: { ...d.card, ...f.card },
        yearend: { ...d.yearend, socialInsurance: f.socialInsurance },
      }));
      setPdfMsg(
        "채웠습니다. 실손보험금으로 돌려받은 의료비는 직접 빼 주세요." +
          (f.people > 1 ? " 가족 의료비는 '일반'에 넣었습니다. 6세 이하·65세 이상·장애인이면 의료비 화면에서 옮겨 주세요." : ""),
      );
    } catch (e) {
      setPdfMsg(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <h1 className="text-2xl font-bold">내 정보·설정</h1>

      <section className="space-y-3 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        <h2 className="font-semibold">간소화 자료로 채우기</h2>
        <p className="text-sm text-zinc-500">홈택스 연말정산간소화에서 &apos;PDF 일괄 내려받기&apos;로 받은 파일(암호 없이)을 고르세요. 파일은 이 기기에서만 읽고 어디로도 보내지 않습니다.</p>
        <label className="inline-block cursor-pointer rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700">
          간소화 PDF 고르기
          <input type="file" accept="application/pdf" className="hidden" onChange={(e) => e.target.files?.[0] && uploadPdf(e.target.files[0])} />
        </label>
        {pdfMsg && <p className="text-sm text-emerald-700">{pdfMsg}</p>}
      </section>

      <section className="space-y-3 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        <h2 className="font-semibold">소득</h2>
        <div className="flex flex-wrap items-center gap-3">
          <span className="w-40 text-sm">{data.year}년 총급여</span>
          <WonInput value={data.totalSalary} onChange={(v) => update((d) => ({ ...d, totalSalary: v }))} />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="w-40 text-sm">근로 말고 다른 소득금액</span>
          <WonInput value={data.otherIncome} onChange={(v) => update((d) => ({ ...d, otherIncome: v }))} placeholder="없으면 비워 두기" />
        </div>
        <p className="text-xs text-zinc-500">사업·프리랜서·이자 등 다른 소득이 있으면 &apos;소득금액&apos;(수입에서 경비를 뺀 것)을 적습니다. 공제 요건의 종합소득금액 계산에 씁니다.</p>
      </section>

      <section className="space-y-3 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        <h2 className="font-semibold">AI 분석 (선택)</h2>
        <p className="text-sm text-zinc-500">
          본인 Claude API 키를 넣으면 놓친 공제 후보를 AI가 찾아 줍니다. 키와 자료는 이 기기에서 Anthropic으로 바로 갑니다(이 앱의 서버는 없습니다).
          이름은 보내지 않습니다.
        </p>
        <input
          type="password"
          placeholder="sk-ant-..."
          value={data.claudeKey}
          onChange={(e) => update((d) => ({ ...d, claudeKey: e.target.value.trim() }))}
          className="w-full rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={data.aiConsent} onChange={(e) => update((d) => ({ ...d, aiConsent: e.target.checked }))} />
          분석할 때 내 세금 자료(소득·공제·고지 내역)를 Anthropic으로 보내는 데 동의합니다
        </label>
      </section>

      <section className="space-y-3 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        <h2 className="font-semibold">자료</h2>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={data.showSample} onChange={(e) => update((d) => ({ ...d, showSample: e.target.checked }))} />
          &apos;한눈에&apos; 화면에 샘플 데이터 보기 (실제 자료를 올리기 전까지)
        </label>
        <div className="flex flex-wrap gap-2">
          <button onClick={download} className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700">파일로 내보내기</button>
          <label className="cursor-pointer rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700">
            파일에서 가져오기
            <input type="file" accept="application/json" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          </label>
          <button
            onClick={() => {
              if (!confirm("이 기기에 저장된 내 세금 자료를 모두 지울까요? 되돌릴 수 없습니다.")) return;
              clearData();
              setData(defaultData());
              setMsg("모두 지웠습니다.");
            }}
            className="rounded-md border border-red-300 px-3 py-1.5 text-sm text-red-600 dark:border-red-900"
          >
            모두 지우기
          </button>
        </div>
        <p className="text-xs text-zinc-500">자료는 이 기기의 브라우저(앱) 저장소에만 있습니다. 폰과 컴퓨터 사이에 옮기려면 파일로 내보내고 가져오세요. 내보낸 파일에는 AI 키가 들어가지 않습니다.</p>
        {msg && <p className="text-sm text-emerald-700">{msg}</p>}
      </section>
    </div>
  );
}
