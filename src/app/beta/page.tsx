// 플레이스토어 출시 테스터 모집. 신청은 구글 그룹 가입으로 받는다(운영자가 이메일을 따로 모으지 않도록).

import Link from "next/link";

export const metadata = { title: "테스터 모집 · 내 세금 한눈에" };

// 구글 그룹 주소가 정해지면 넣는다. 비어 있으면 '준비 중'으로 보인다.
const JOIN_URL = "https://groups.google.com/g/taxapp-testers";
const OPT_IN_URL = "https://play.google.com/apps/testing/kr.songcircle.taxapp";

export default function BetaPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-6 text-sm leading-relaxed">
      <header>
        <h1 className="text-2xl font-bold">플레이스토어 출시 테스터 모집</h1>
        <p className="mt-1 text-zinc-500">웹 버전은 지금도 무료로 쓸 수 있습니다. 테스터는 플레이스토어 출시를 위해서만 필요합니다.</p>
      </header>

      <section className="space-y-2 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        <h2 className="font-semibold">왜 테스터가 필요한가요</h2>
        <p>개인 개발자가 새 앱을 플레이스토어에 올리려면, 먼저 <b>12명 이상이 14일 동안 계속</b> 비공개 테스트에 참여해야 합니다. 중간에 빠지는 분이 있어도 되도록 20명을 모읍니다.</p>
      </section>

      <section className="space-y-2 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        <h2 className="font-semibold">참여 방법</h2>
        <ol className="list-decimal space-y-1 pl-5">
          <li>Android 폰과 구글 계정이 필요합니다(아이폰은 아직 안 됩니다).</li>
          <li>
            테스터 그룹에 가입합니다:{" "}
            {JOIN_URL ? <a className="underline" href={JOIN_URL} target="_blank" rel="noreferrer">테스터 그룹 가입</a> : <span className="text-amber-600">준비 중(영상 댓글로 먼저 알려 주세요)</span>}
          </li>
          <li>
            테스트 참여 링크에서 &apos;테스터 되기&apos;를 누르고 플레이스토어에서 설치합니다:{" "}
            {OPT_IN_URL ? <a className="underline" href={OPT_IN_URL} target="_blank" rel="noreferrer">테스트 참여</a> : <span className="text-amber-600">비공개 테스트가 열리면 공개</span>}
          </li>
          <li><b>14일 동안 앱을 지우지 말고</b> 가끔 열어 주세요. 이상한 점은 GitHub 이슈나 영상 댓글로 알려 주시면 됩니다.</li>
        </ol>
      </section>

      <section className="space-y-2 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
        <h2 className="font-semibold">알아 둘 것</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>보상은 없습니다. 출시 뒤에도 앱은 무료이고 광고가 없습니다.</li>
          <li>그룹 가입에 쓴 구글 계정 주소는 구글 그룹과 플레이 콘솔에만 남습니다. 운영자가 따로 모으거나 연락하지 않습니다.</li>
          <li>세금 자료를 넣지 않고 샘플만 봐도 테스트가 됩니다. 넣은 자료는 폰에만 저장됩니다(<Link className="underline" href="/privacy/">개인정보처리방침</Link>).</li>
          <li>참고용 계산 도구이며 세무 상담이 아닙니다.</li>
        </ul>
      </section>
    </article>
  );
}
