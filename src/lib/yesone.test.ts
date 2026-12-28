import { deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { parseYesone, pdfToXml } from "./yesone";

// 2025년 귀속 간소화 PDF의 XML과 같은 모양의 가짜 자료(금액·이름 모두 지어냄).
const xml = `<?xml version="1.0" encoding="utf-8" ?>
<yesone>
<doc><doc_type>A</doc_type><att_year>2025</att_year><resid>9001011000000</resid><name>가나다</name></doc>
<form form_cd="O101M"><man resid="9001011000000" name="가나다"><data dat_cd="G0030">
  <sum hi_yrs="0" ltrm_yrs="0" hi_ntf="1000" ltrm_ntf="100" hi_pmt="0" ltrm_pmt="0">1100</sum>
  <amt mm="01" hi_ntf="1000" ltrm_ntf="100" hi_pmt="0" ltrm_pmt="0"/>
</data></man></form>
<form form_cd="S101M"><man resid="9001011000000" name="가나다"><data dat_cd="G0044"><sum>200</sum><amt mm="01">200</amt></data></man></form>
<form form_cd="P102M"><man resid="9001011000000" name="가나다"><data dat_cd="G0031"><sum sp_ntf="0" ntf="300" pmt="0">300</sum><amt mm="01" wrkp_ntf="300" rgn_pmt="0"></amt></data></man></form>
<form form_cd="A102Y"><man resid="9001011000000" name="가나다">
  <data dat_cd="G0001" busnid="1" trade_nm="x"><goods_nm>보험</goods_nm><sum>50000</sum></data>
  <data dat_cd="G0001" busnid="1" trade_nm="x"><goods_nm>보험2</goods_nm><sum>7000</sum></data>
</man></form>
<form form_cd="B101Y">
  <man resid="9001011000000" name="가나다">
    <data dat_cd="G0003" busnid="1" trade_nm="x"><sum>2000</sum></data>
    <data dat_cd="G0026" busnid="1" trade_nm="x"><sum>700000</sum></data>
  </man>
  <man resid="5001012000000" name="부모"><data dat_cd="G0003" busnid="1" trade_nm="x"><sum>30000</sum></data></man>
</form>
<form form_cd="C401Y"><man resid="9001011000000" name="가나다"><data dat_cd="G0033" busnid="1" trade_nm="x"><sum>400</sum></data></man></form>
<form form_cd="G113Y"><man resid="9001011000000" name="가나다">
  <sum_data><gnrl_sum>10</gnrl_sum><tdmr_sum>20</tdmr_sum><trp_sum>30</trp_sum><isld_sum>40</isld_sum><tot_sum>100</tot_sum></sum_data>
  <data dat_cd="G0012" busnid="1" trade_nm="x" use_place_cd="1"><sum>100</sum></data>
</man></form>
<form form_cd="G313Y"><man resid="9001011000000" name="가나다">
  <sum_data><gnrl_sum>1000</gnrl_sum><tdmr_sum>0</tdmr_sum><trp_sum>5</trp_sum><isld_sum>0</isld_sum><tot_sum>1005</tot_sum></sum_data>
</man></form>
<form form_cd="G213M"><man resid="9001011000000" name="가나다">
  <sum_data><gnrl_sum>300</gnrl_sum><tdmr_sum>0</tdmr_sum><trp_sum>0</trp_sum><isld_sum>0</isld_sum><hlet_sum>7</hlet_sum><tot_sum>307</tot_sum></sum_data>
</man></form>
</yesone>`;

describe("간소화 PDF", () => {
  it("XML을 항목별로 나눈다", () => {
    expect(parseYesone(xml)).toEqual({
      year: 2025,
      socialInsurance: 1100 + 200 + 300,
      nationalPension: 300,
      insurance: 57000,
      disabledInsurance: 0,
      eduSelf: 400,
      medical: { special: 2000 + 500_000, general: 30000 }, // 안경은 50만원까지, 본인 아닌 사람은 일반
      card: { credit: 10, debit: 1300, culture: 47, market: 20, transit: 35 },
      people: 2,
    });
  });

  it("PDF에 첨부된 XML을 꺼낸다", async () => {
    const body = deflateSync(Buffer.from(xml, "utf-8"));
    const pdf = Buffer.concat([
      Buffer.from(`%PDF-1.4\n60 0 obj\n<</Pages 8 0 R/CustomFiles[61 0 R]/Type/Catalog>>\nendobj\n61 0 obj\n<</Length ${body.length}/Filter/FlateDecode/Type/EmbeddedFile/Name/XML>>stream\n`, "latin1"),
      body,
      Buffer.from("\nendstream\nendobj\n%%EOF", "latin1"),
    ]);
    expect(await pdfToXml(new Uint8Array(pdf))).toBe(xml);
  });

  it("다른 PDF·암호 PDF는 알려 준다", async () => {
    await expect(pdfToXml(new TextEncoder().encode("%PDF-1.4\n%%EOF"))).rejects.toThrow("간소화 자료 PDF가 아닙니다");
    await expect(pdfToXml(new TextEncoder().encode("%PDF-1.4\n<</Encrypt 9 0 R>>"))).rejects.toThrow("암호");
  });
});
