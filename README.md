# 🔐 비밀의 다락방 — 실시간 QR 힌트·보물 (웹사이트)

청년부 · 중고등부 합동 레크레이션용 무료 웹사이트입니다.
GitHub Pages 로 배포되며, 참가자 폰에서 **실시간 카메라 QR 스캔** → **진행자 현황판에 실시간 집계**까지 무료로 동작합니다.

## 📍 주소 (GitHub Pages 활성화 후)

| 페이지 | 주소 |
| --- | --- |
| 참가자용 (모바일) | https://chunbaekim33.github.io/recreation---game/ |
| 관리자용 (현황판) | https://chunbaekim33.github.io/recreation---game/admin.html |
| 레포지토리 | https://github.com/Chunbaekim33/recreation---game |

> ※ 레포 이름이 생성 시 `recreation---game`(하이픈 3개)으로 만들어져 있어 주소도 `recreation---game` 기준입니다.
> 원한다면 GitHub 레포 **Settings → General → Repository name** 에서 `recreation-game` 으로 바꿔도 그대로 동작합니다(주소는 `https://chunbaekim33.github.io/recreation-game/` 로 바뀜).

## 📄 파일 구성

| 파일 | 설명 |
| --- | --- |
| `index.html` | 참가자용 모바일 페이지 — 팀/부서 선택, 실시간 카메라 QR 스캔(`BarcodeDetector` + `jsQR` 폴백), 사진 촬영 인식, 번호 직접 입력, 힌트·탈출·보물 카드 |
| `admin.html` | 진행자용 실시간 현황판 — 팀별 총점, 방탈출 진행 상태(힌트 1001/1002, 탈출 여부), 찾은 보물 목록, 타임라인 로그, 수동 점수 조정·데모·초기화 |
| `config.js` | 🔥 Firebase Realtime Database 주소 1줄 설정 (양쪽 페이지가 함께 사용) |
| `firebase-rules.json` | Firebase Realtime Database 규칙 예시 |

## 🎫 QR 코드 체계 (기존 시안과 동일)

| 코드 | 종류 | 내용 |
| --- | --- | --- |
| `1001` | 방탈출 힌트 #1 | 첫 번째 자물쇠 반쪽 열쇠 — 청년부 `◆4 · ●8` / 중고등부 `★1 · ▲9` |
| `1002` | 방탈출 힌트 #2 | 두 번째 자물쇠 세대 교차 힌트 — 청년부 `③3 · ④7` / 중고등부 `①8 · ②4` |
| `9000` | 탈출 인증 | 비밀번호 `5271` 입력 → 성공 시 **보물찾기 해금** |
| `2001` | 보물 | 💎 보석 보물 **+30점** |
| `2002` | 보물 | 🎁 황금 보물 **+50점** |
| `2003` | 보물 | ⚡ 합동 미션 보물 **+20점** (청년부 1명 + 중고등부 1명 함께 인증) |

### QR 만드는 법
- **QR 내용이 그냥 숫자**: `1001`, `1002`, `9000`, `2001`, `2002`, `2003` — 참가자 페이지의 카메라 스캐너·사진 인식·번호 입력 모두 인식
- **휴대폰 기본 카메라로 찍어 바로 열리게**: `https://chunbaekim33.github.io/recreation---game/?q=1001` 처럼 `?q=코드`를 붙인 주소
  (예: `?q=1001`, `?q=1002`, `?q=9000`, `?q=2001`, `?q=2002`, `?q=2003`)

## 🔥 Firebase 실시간 DB 연결 (1줄이면 완료 · 무료)

지금은 `config.js` 가 비어 있어 **로컬/시뮬레이션 모드**로 동작합니다.
(참가자 화면은 그 기기에만 저장, 관리자 화면은 데모 데이터/수동 조정으로 테스트 가능)

실시간 자동 집계를 켜려면:

1. https://console.firebase.google.com → **프로젝트 추가**
2. 왼쪽 **빌드 → Realtime Database → 데이터베이스 만들기** (위치는 아무 곳이나, 무료 Spark 플랜)
3. **규칙(Rules)** 탭에 `firebase-rules.json` 내용을 붙여넣고 **게시**
   ```json
   {
     "rules": {
       "events": { ".read": true, ".write": true, ".indexOn": ["ts"] }
     }
   }
   ```
4. **데이터(Data)** 탭 상단의 URL 복사 (예: `https://recreation-game-default-rtdb.firebaseio.com`)
5. `config.js` 의 한 줄을 채워 저장(커밋)합니다.
   ```js
   window.FIREBASE_DB_URL = 'https://recreation-game-default-rtdb.firebaseio.com';
   ```
6. GitHub Pages 가 자동 재배포된 뒤(1~2분) 완료!

### 연결되면 이렇게 동작합니다
- 참가자 페이지에서 힌트·탈출·보물을 얻으면 → `POST {FIREBASE_DB_URL}/events.json` 으로 기록 전송
  (오프라인이면 기기에 대기했다가 연결되면 자동 재전송)
- 관리자 페이지는 `GET {FIREBASE_DB_URL}/events.json` 을 **2.5초마다 자동 갱신** → 팀별 점수·힌트·보물·타임라인이 실시간 반영
- 같은 팀이 같은 코드를 여러 번 찍어도 관리자 화면에서는 **코드당 1회만 집계**(중복 표시)

### 기록 비우기 / 종료 후 정리
- Firebase 콘솔 → Realtime Database → 데이터에서 `events` 를 삭제
- 행사가 끝나면 규칙을 `{ "rules": { "events": { ".read": false, ".write": false } } }` 로 바꿔 닫아 두는 것을 권장합니다.

## 🖥️ 관리자 화면 사용법

- **로컬/데모 모드**: `✨ 데모 데이터 채우기` → 3팀 샘플 기록 표시.
  같은 기기·브라우저에서 참가자 페이지로 QR을 찍으면 관리자 화면에 바로 나타납니다.
  `🧹 모든 기록 초기화` 는 두 번 눌러야 실행됩니다.
- **수동 점수 조정**: 각 팀 카드에서 `+10`, `+20`, `+30`, `+50`, `힌트 1001 기록`, `힌트 1002 기록`, `탈출 인증 기록`
  (DB 모드에서도 기록이 Firebase로 전송됩니다)
- **DB 모드**: 상단 배지가 `● 실시간 연결됨 · 2.5초 자동 갱신` 으로 표시됩니다.

## ⚠️ 참고

- 실시간 카메라(`getUserMedia`)는 **HTTPS**에서만 동작합니다. GitHub Pages 는 기본 HTTPS 로 자동 제공됩니다.
- 카메라 권한을 거부했거나 인식이 어려우면 참가자 페이지에서 **🖼️ 사진 찍어서 QR 인식** 또는 **QR 번호 직접 입력**을 사용할 수 있습니다.
- 지원 브라우저: 안드로이드 Chrome(실시간 `BarcodeDetector`), iPhone Safari(`jsQR` 폴백). 둘 다 CDN `jsQR` 폴백이 준비되어 있습니다.
- Firebase 규칙이 `.write: true` 로 열려 있어 링크를 아는 사람은 누구나 기록을 보낼 수 있습니다. 행사 기간에만 열어 두고 끝나면 닫아 주세요.
