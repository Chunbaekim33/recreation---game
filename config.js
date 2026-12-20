/* ══════════════════════════════════════════════════════════════════════════
   ⚙️ 레크레이션 사이트 설정 (참가자 index.html · 관리자 admin.html 공용)
   ──────────────────────────────────────────────────────────────────────────

   ① APPS_SCRIPT_URL — 구글 Apps Script(구글 시트 + 구글 드라이브) 연동 [권장 · 무료]
      1) https://script.google.com 에서 [새 프로젝트]를 만들고
         같은 폴더의 apps-script/Code.gs 내용을 그대로 붙여넣습니다.
      2) 맨 위의 ADMIN_PIN 을 원하는 관리자 비밀번호로 맞춥니다 (아래 ADMIN_PIN 과 같게!).
      3) [배포 → 새 배포 → 유형: 웹 앱]
         · 실행 계정: 나
         · 액세스 권한: 모든 사용자(Anyone)
         → 배포 후 나오는 웹 앱 URL(https://script.google.com/macros/s/.../exec)을 복사해
         아래 window.APPS_SCRIPT_URL 따옴표 안에 붙여넣습니다.
      4) 이 값을 채우면 힌트·보물 이벤트와 📸 사진·동영상이
         내 구글 드라이브(비공개 폴더 '레크레이션_인증미디어')와 구글 시트에 자동 저장되고,
         관리자 페이지의 '인증 사진·동영상함'에만 나타납니다.
      ※ 비워 두면 '로컬 테스트 모드' — 같은 기기의 브라우저(IndexedDB)에 저장되어
         admin.html 에서 바로 확인·테스트할 수 있습니다.

   ② ADMIN_PIN — 관리자 페이지(admin.html) 잠금 비밀번호 (기본 0313)
      · admin.html 을 열면 이 비밀번호를 입력해야만 현황판과 인증함이 보입니다.
      · Apps Script(Code.gs)의 ADMIN_PIN 도 반드시 같은 값으로 맞춰 주세요.

   ③ FIREBASE_DB_URL — (선택) 기존 Firebase Realtime Database 주소
      · APPS_SCRIPT_URL 이 비어 있을 때만 사용됩니다 (APPS_SCRIPT_URL 우선).
      · https://console.firebase.google.com → Realtime Database → 데이터 탭 주소
        예) window.FIREBASE_DB_URL = 'https://recreation-game-default-rtdb.firebaseio.com';

   ※ 이 파일 내용을 바꾸면 GitHub Pages 가 자동으로 다시 배포되며,
     참가자 페이지(index.html)와 관리자 페이지(admin.html)에 함께 적용됩니다.
   ══════════════════════════════════════════════════════════════════════════ */

window.APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbx6EYv2v4cY_Aj_msQuV0EiiWTBqqpwcmqzbxRrORNKyCiwhLUARz3HnxiFcn5YBBy0rw/exec';
window.ADMIN_PIN = '0313';
window.FIREBASE_DB_URL = '';
