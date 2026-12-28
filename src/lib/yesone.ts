// 홈택스 연말정산 간소화 PDF 읽기. PDF 안에 국세청 XML(yesone)이 첨부돼 있어 그것만 읽는다.
// 양식 코드는 2025년 귀속 PDF로 확인: O101M 건강·장기요양, S101M 고용보험, P102M 국민연금,
// A102Y 보장성보험, B101Y 의료비(G0026 안경), C401Y 학자금대출 상환,
// G113Y 신용카드, G313Y 직불카드 등, G213M 현금영수증.

export interface YesoneFill {
  year: number;
  socialInsurance: number;
  nationalPension: number; // socialInsurance 중 국민연금
  insurance: number;
  disabledInsurance: number;
  eduSelf: number;
  medical: { general: number; special: number };
  card: { credit: number; debit: number; culture: number; market: number; transit: number };
  people: number; // 자료에 나온 사람 수(본인 포함)
}

const GLASSES_CAP = 500_000; // 안경·콘택트렌즈 1명당

// PDF 바이트에서 첨부 XML을 꺼낸다.
export async function pdfToXml(pdf: Uint8Array): Promise<string> {
  const text = new TextDecoder("latin1").decode(pdf);
  if (text.includes("/Encrypt")) throw new Error("암호가 걸린 PDF입니다. 홈택스에서 암호 없이 다시 내려받아 주세요.");
  const m = /\/Type\s*\/EmbeddedFile\s*\/Name\s*\/XML[^]*?stream\r?\n/.exec(text);
  if (!m) throw new Error("간소화 자료 PDF가 아닙니다(홈택스 '일괄 내려받기' PDF를 올려 주세요).");
  const dict = text.slice(text.lastIndexOf("<<", m.index), m.index + m[0].length);
  const len = Number(/\/Length\s+(\d+)/.exec(dict)?.[1]);
  const start = m.index + m[0].length;
  const raw = pdf.slice(start, len ? start + len : text.indexOf("endstream", start));
  const plain = /\/FlateDecode/.test(dict) ? new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate")) : new Blob([raw]).stream();
  return new Response(plain).text();
}

// shortcut: 정규식으로 읽음(국세청이 만든 고정 형식 XML이라 충분), 형식이 바뀌면 DOMParser로.
export function parseYesone(xml: string): YesoneFill {
  const num = (s?: string) => Number(s ?? 0) || 0;
  const me = /<doc>[^]*?<resid>([^<]*)<\/resid>/.exec(xml)?.[1];
  const f: YesoneFill = {
    year: num(/<att_year>(\d+)<\/att_year>/.exec(xml)?.[1]),
    socialInsurance: 0,
    nationalPension: 0,
    insurance: 0,
    disabledInsurance: 0,
    eduSelf: 0,
    medical: { general: 0, special: 0 },
    card: { credit: 0, debit: 0, culture: 0, market: 0, transit: 0 },
    people: 0,
  };
  const people = new Set<string>();
  for (const [, form, body] of xml.matchAll(/<form form_cd="(\w+)">([^]*?)<\/form>/g)) {
    for (const [, manTag, man] of body.matchAll(/(<man\b[^>]*>)([^]*?)<\/man>/g)) {
      const resid = /resid="([^"]*)"/.exec(manTag)?.[1] ?? "";
      people.add(resid);
      const datas = [...man.matchAll(/<data\b([^>]*)>([^]*?)<\/data>/g)].map(([, a, b]) => ({ code: /dat_cd="(\w+)"/.exec(a)?.[1], sum: /<sum\b([^>]*)>(-?\d*)<\/sum>/.exec(b) }));
      const total = (pick: (code?: string) => boolean = () => true) => datas.filter((d) => pick(d.code)).reduce((a, d) => a + num(d.sum?.[2]), 0);
      const sd = (t: string) => num(new RegExp(`<${t}>(-?\\d+)</${t}>`).exec(man)?.[1]);
      if (form === "O101M" || form === "S101M" || form === "P102M") {
        f.socialInsurance += total();
        if (form === "P102M") f.nationalPension += total();
      }
      else if (form === "A102Y") {
        f.insurance += total((c) => c === "G0001");
        f.disabledInsurance += total((c) => c !== "G0001");
      } else if (form === "B101Y") {
        const amt = total((c) => c !== "G0026") + Math.min(total((c) => c === "G0026"), GLASSES_CAP);
        if (resid === me) f.medical.special += amt;
        else f.medical.general += amt;
      } else if (form === "C401Y") f.eduSelf += total();
      else if (/^G[123]/.test(form) && /<sum_data>/.test(man)) {
        const general = sd("gnrl_sum");
        if (form.startsWith("G1")) f.card.credit += general;
        else f.card.debit += general;
        f.card.market += sd("tdmr_sum");
        f.card.transit += sd("trp_sum");
        f.card.culture += sd("isld_sum") + sd("hlet_sum");
      }
    }
  }
  f.people = people.size;
  return f;
}
