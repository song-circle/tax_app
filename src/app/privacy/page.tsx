// 개인정보처리방침. 플레이스토어 등록에 필요한 공개 주소이기도 하다(…/privacy/).

export const metadata = { title: "개인정보처리방침 · 내 세금 한눈에" };

const H = ({ children }: { children: React.ReactNode }) => <h2 className="mt-6 font-semibold">{children}</h2>;

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-2 text-sm leading-relaxed">
      <h1 className="text-2xl font-bold">개인정보처리방침</h1>
      <p className="text-zinc-500">내 세금 한눈에 (웹·Android 앱) · 시행일 2026-12-02</p>

      <H>1. 수집하는 개인정보: 없음</H>
      <p>이 앱에는 서버가 없습니다. 운영자는 이용자의 소득·공제·세금 자료, 이름, 연락처, 기기 정보, 사용 기록을 수집하거나 받지 않습니다. 회원가입·로그인·광고·분석 도구도 없습니다.</p>

      <H>2. 이용자 기기에만 저장되는 정보</H>
      <p>입력한 자료는 이용자 기기의 브라우저(앱) 저장소에만 저장됩니다. 운영자는 이 자료에 접근할 수 없습니다. &apos;설정 &gt; 모두 지우기&apos;로 언제든 지울 수 있고, 앱을 지우거나 브라우저 사이트 데이터를 지워도 삭제됩니다.</p>

      <H>3. AI 분석을 켰을 때 (선택)</H>
      <p>이용자가 설정에서 본인의 Claude API 키를 넣고 동의한 경우에만, 분석 버튼을 누를 때 소득·공제·고지 내역이 이용자 기기에서 Anthropic(미국)으로 직접 전송됩니다. 이름은 보내지 않습니다. 이 전송은 이용자와 Anthropic 사이의 계약(Anthropic 이용약관·개인정보처리방침)에 따르며, 운영자 서버를 거치지 않습니다. 키를 지우거나 동의를 끄면 전송하지 않습니다.</p>

      <H>4. 외부 사이트 링크</H>
      <p>홈택스·위택스·법령 사이트로 가는 링크가 있습니다. 링크를 누른 뒤에는 해당 사이트의 방침이 적용됩니다.</p>

      <H>5. 앱 권한</H>
      <p>Android 앱은 인터넷 권한만 씁니다(외부 링크 열기, AI 분석 선택 시 전송). 연락처·위치·사진·저장소 권한은 쓰지 않습니다. 파일 가져오기는 이용자가 직접 고른 파일만 읽습니다.</p>

      <H>6. 제3자 제공·위탁</H>
      <p>운영자가 보유한 개인정보가 없으므로 제3자 제공·처리 위탁도 없습니다.</p>

      <H>7. 만 14세 미만</H>
      <p>만 14세 미만을 대상으로 하지 않으며, 그 나이를 확인하거나 정보를 받지 않습니다.</p>

      <H>8. 문의</H>
      <p>
        GitHub 이슈: <a className="underline" href="https://github.com/song-circle/tax_app/issues" target="_blank" rel="noreferrer">github.com/song-circle/tax_app/issues</a>.
        소스 코드가 공개되어 있어 위 내용을 직접 확인할 수 있습니다.
      </p>

      <H>9. 변경</H>
      <p>이 방침을 바꾸면 이 페이지에 시행일과 함께 올립니다. 변경 이력은 저장소 커밋 기록에 남습니다.</p>
    </article>
  );
}
