"use client";

// 홈택스 간소화 PDF로 칸 채우기. 설정 화면과 연말정산 따라가기 첫 단계에서 같이 쓴다.

import { useState } from "react";
import { useMyData } from "@/lib/store";
import { parseYesone, pdfToXml } from "@/lib/yesone";
import { formatWon } from "@/lib/format";

export function PdfImport() {
  const { data, update } = useMyData();
  const [msg, setMsg] = useState<{ ok: boolean; lines: string[] } | null>(null);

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
        yearend: { ...d.yearend, socialInsurance: f.socialInsurance, nationalPension: f.nationalPension },
      }));
      const c = f.card;
      setMsg({
        ok: true,
        lines: [
          `${f.year}년 자료로 채웠습니다.`,
          `4대보험 ${formatWon(f.socialInsurance)} · 보장성보험 ${formatWon(f.insurance + f.disabledInsurance)} · 의료비 ${formatWon(f.medical.general + f.medical.special)} · 교육비(본인) ${formatWon(f.eduSelf)}`,
          `카드 등 ${formatWon(c.credit + c.debit + c.culture + c.market + c.transit)}`,
          "실손보험금으로 돌려받은 의료비는 의료비 단계에서 직접 빼 주세요." +
            (f.people > 1 ? " 가족 의료비는 '일반'에 넣었습니다. 6세 이하·65세 이상·장애인이면 의료비 단계에서 옮겨 주세요." : ""),
          "총급여와 이미 낸 소득세는 간소화 자료에 없어서 아래에 직접 넣어야 합니다.",
        ],
      });
    } catch (e) {
      setMsg({ ok: false, lines: [e instanceof Error ? e.message : String(e)] });
    }
  }

  return (
    <section className="space-y-3 rounded-xl border border-emerald-300 bg-emerald-50/50 p-5 dark:border-emerald-900 dark:bg-emerald-950/20">
      <h2 className="font-semibold">간소화 PDF로 한 번에 채우기</h2>
      <p className="text-sm text-zinc-500">홈택스 연말정산간소화에서 &apos;PDF 일괄 내려받기&apos;로 받은 파일(암호 없이)을 고르세요. 보험료·의료비·교육비·카드·4대보험이 채워집니다. 파일은 이 기기에서만 읽고 어디로도 보내지 않습니다.</p>
      <label className="inline-block cursor-pointer rounded-md bg-zinc-900 px-4 py-2 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900">
        간소화 PDF 고르기
        <input type="file" accept="application/pdf" className="hidden" onChange={(e) => e.target.files?.[0] && uploadPdf(e.target.files[0])} />
      </label>
      {msg && <ul className={`space-y-1 text-sm ${msg.ok ? "text-emerald-700" : "text-red-600"}`}>{msg.lines.map((l) => <li key={l}>{l}</li>)}</ul>}
    </section>
  );
}
