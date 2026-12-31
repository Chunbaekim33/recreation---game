/**
 * ══════════════════════════════════════════════════════════════════════════
 *  🔐 비밀의 다락방 — 구글 Apps Script 백엔드 (구글 시트 + 구글 드라이브 · 무료)
 * ──────────────────────────────────────────────────────────────────────────
 *  사용법
 *   1) https://script.google.com → [새 프로젝트]
 *   2) 아래 코드 전체를 복사해 붙여넣기 → 저장
 *   3) 맨 아래 ADMIN_PIN 을 config.js 의 window.ADMIN_PIN 과 같은 값으로 맞추기
 *   4) [배포 → 새 배포 → 유형: 웹 앱]
 *        · 실행 계정: 나
 *        · 액세스 권한: 모든 사용자(Anyone)
 *      → 배포 URL(https://script.google.com/macros/s/.../exec) 을 복사해
 *        config.js 의 window.APPS_SCRIPT_URL 에 붙여넣기
 *
 *  하는 일
 *   · doPost action='event'    : 힌트·탈출·보물·성경퀴즈·수동점수 이벤트를 시트(Events)에 기록
 *                                · kind='treasure'(보물 QR)은 status='pending'(승인 대기)으로 저장
 *                                · kind='quiz'(성경 퀴즈 스팟)는 자동 채점 결과이므로 즉시 status='approved'
 *                                · 그 외(힌트·탈출·수동 점수)는 status='approved'
 *   · doPost action='gameControl' : 관리자(PIN 확인)가 팀별 30분 게임 타이머를 제어
 *                                · team='team1'|...|'team5'|'all' (기본 all) + command='start'|'reset'
 *                                · command='start' → Settings 시트 team1StartTs~team5StartTs=지금,
 *                                                    gameDurationSec=1800(30분) 저장
 *                                · command='reset' → 해당 팀 teamXStartTs=0 으로 초기화
 *                                → { ok:true, team, command, teamTimers:{ team1~team5 }, gameDurationSec, ... }
 *   · doPost action='resetAll'  : 관리자(PIN 확인)가 전체 초기화(점수·사진·메시지·팀 간 교신·타이머)
 *                                · Events·Media·Messages·ChatMedia 시트의 2행 이하 데이터 삭제 (1행 헤더·서식 유지)
 *                                · 드라이브 '레크레이션_인증미디어' 폴더의 모든 파일을 휴지통으로 이동
 *                                  (미션 인증 사진·동영상 + 팀 간 교신 사진·무전 파일 모두)
 *                                · Settings 시트 team1StartTs~team5StartTs·gameStartTs=0,
 *                                  lastResetTs=지금 으로 초기화
 *                                → { ok:true, cleared:{ events, media, messages, chatMedia, files }, resetTs }
 *   · doPost action='eventReview' : 관리자(PIN 확인)가 보물 이벤트를 승인/거절
 *                                (id + decision 'approved'|'rejected' → Events 시트의 status 갱신)
 *   · doPost action='media'    : 사진·동영상을 내 드라이브의 비공개 폴더
 *                                '레크레이션_인증미디어'에 저장하고 시트(Media)에 기록
 *   · doPost action='mediaAck' : 관리자(PIN 확인)가 인증 미디어에 점수 인정/확인됨 표시
 *                                (Media 시트의 ackStatus/ackPoints 만 갱신 — 총합 점수 이벤트에는 넣지 않음)
 *   · doPost action='mediaDelete' : 관리자(PIN 확인)가 인증 미디어 1건 삭제
 *                                (드라이브 파일은 휴지통으로 + Media 시트 행 삭제)
 *   · doPost action='msgSend'  : 메시지 기록 (Messages 시트 · 새 열은 자동 추가되어 구버전 시트와 호환)
 *                                · sender='participant' : team(team1~team5) + text(최대 500자)  [우리 팀 ↔ 관리자]
 *                                    → 관리자 문의권(adminQuota) 1회 차감. 0회면 { ok:false, error:'quota_exceeded', quota }
 *                                · sender='admin'       : PIN 필수! team(team1~team5|all) + text [진행자 답장·전체 공지] (차감 없음)
 *                                · sender='team'        : 팀 간 1:1 비밀 교신 (PIN 불필요)
 *                                    fromTeam → toTeam (team1~team5, 서로 다른 팀) + msgType('text'|'photo'|'video'|'voice')
 *                                    → 팀 간 소통권(teamQuota) 1회 차감. 0회면 { ok:false, error:'quota_exceeded', quota }
 *                                    · text  : text(최대 500자)
 *                                    · photo : data(base64 리사이즈 JPEG, 최대 5MB) + mime
 *                                    · video : data(base64 동영상, 최대 25MB · 약 10~15초 권장) + mime + durationSec(선택)
 *                                    · voice : data(base64 오디오, 최대 5MB) + mime + durationSec(최대 60초)
 *                                    사진·동영상·무전 파일은 드라이브 폴더에 저장하고 ChatMedia 시트에 기록하며,
 *                                    Messages 시트 행에는 mediaId·mime·durationSec·size·filename 만 남긴다.
 *   · doPost action='unlockHint' : 방탈출 힌트(#1 H7K2M4 · #2 P3R8N6 · #3 K5N8T3)를 처음 해금하면
 *                                    adminQuota +1 · teamQuota +1 (이미 해금한 힌트는 중복 충전 없음)
 *   · doPost action='bonusQr'   : 보충 QR M4A9Q1(🛡️ 관리자 문의권 +1) · T6C8P2(📡 팀 간 소통권 +1)
 *                                    팀당 1회만 충전 (이미 사용한 코드는 { ok:false, error:'already_used', quota })
 *   · doPost action='adjustQuota': 관리자(PIN)가 팀의 문의권/소통권을 수동 +1/-1 조절
 *                                    (team + kind:'admin'|'team' + delta)
 *   · Quotas 시트             : 팀별 adminQuota(기본 2) · teamQuota(기본 5) · unlockedHints · usedBonusQrs 저장
 *   · doGet  pin=...           : PIN 이 맞을 때만 이벤트·미디어·메시지 목록 반환
 *        · action=poll(기본)  → { events, media, messages, quotas }  (messages 에 팀 간 교신도 포함 — 관리자 모니터링용)
 *        · action=events      → { events }
 *        · action=media       → { media }
 *        · action=messages    → { messages }
 *        · action=mediaBlob&id=... → 해당 파일을 base64 로 반환 (관리자만)
 *   · doGet  action=chatMedia&id=...&team=team1|...|team5 : (팀 간 교신 사진·동영상·무전 파일 · PIN 불필요)
 *        → 그 파일이 오간 두 팀(fromTeam / toTeam) 중 하나이거나 관리자 PIN 이 맞을 때만 base64 로 반환.
 *          제3의 팀에게는 절대 반환하지 않습니다. (모바일 브라우저에서 바로 재생/표시되도록 data URL 용)
 *   · doGet  action=teamMessages&team=team1|...|team5 : (참가자용 · PIN 불필요)
 *        → 그 팀이 볼 수 있는 메시지 + 그 팀의 문의권/소통권(quota) 반환:
 *          ① 관리자↔우리 팀(team === team) · 전체 공지(team === 'all')
 *          ② 우리 팀 ↔ 다른 팀 1:1 교신(fromTeam === team 또는 toTeam === team)
 *          제3의 팀끼리 오간 교신·다른 팀 메시지·이벤트·미디어는 절대 반환하지 않습니다.
 *   · doGet  action=teamState&team=team1|...|team5 : (참가자용 · PIN 불필요)
 *        → 그 팀 이벤트의 최소 상태 [{ id, code, status, points, label, ts }]와
 *          그 팀의 게임 타이머 { gameStartTs(=teamXStartTs), gameDurationSec, resetTs },
 *          인증 미디어 인정 점수 합계 mediaAwardPoints 만 반환
 *          (보물 승인/거절 여부·우리 팀 점수·남은 시간 실시간 확인용 · 다른 팀 것은 절대 반환하지 않음)
 *        · action=poll(관리자) 응답에도 { teamTimers:{ team1~team5 }, gameStartTs, gameDurationSec, resetTs } 포함
 *   ※ PIN 이 틀리면 어떤 데이터도 반환하지 않습니다 (ok:false, error:'unauthorized').
 *   ※ 사진·동영상은 스크립트 소유자의 구글 드라이브에만 비공개로 저장되며,
 *     참가자 페이지(index.html)는 목록을 조회할 수 없습니다.
 * ══════════════════════════════════════════════════════════════════════════
 */

// ───── 설정 ─────
var ADMIN_PIN = '0313';                       // 관리자 비밀번호 (config.js 의 ADMIN_PIN 과 동일하게!)
var SPREADSHEET_NAME = '레크레이션_진행현황';   // 처음 실행 때 자동 생성될 스프레드시트 이름
var EVENTS_SHEET_NAME = 'Events';
var MEDIA_SHEET_NAME = 'Media';
var MESSAGES_SHEET_NAME = 'Messages';
var CHAT_MEDIA_SHEET_NAME = 'ChatMedia';        // 팀 간 1:1 교신의 사진·무전 파일 기록
var QUOTAS_SHEET_NAME = 'Quotas';               // 팀별 관리자 문의권·팀 간 소통권·힌트 해금·보충 QR 사용 기록
var SETTINGS_SHEET_NAME = 'Settings';           // 게임 타이머 설정(gameStartTs·gameDurationSec) 저장
var MEDIA_FOLDER_NAME = '레크레이션_인증미디어'; // 사진·동영상이 저장될 내 드라이브 폴더(비공개)
var DEFAULT_GAME_DURATION_SEC = 1800;           // 30분 게임 타이머(초) — 방탈출 (최대 30분)에 맞춘 기본값
var MAX_MEDIA_BYTES = 30 * 1024 * 1024;        // 업로드 1건 최대 용량(원본 기준, 약 30MB)
var MAX_EVENT_ROWS = 3000;
var MAX_MESSAGE_LEN = 500;                     // 힌트 요청·메시지 1건 최대 글자 수
var MAX_CHAT_MEDIA_BYTES = 5 * 1024 * 1024;    // 팀 간 교신 사진·무전 1건 최대 용량 (약 5MB)
var MAX_CHAT_VIDEO_BYTES = 25 * 1024 * 1024;   // 팀 간 교신 동영상 1건 최대 용량 (약 25MB · 약 10~15초 권장)
var MAX_VOICE_SEC = 60;                        // 무전(보이스) 최대 길이(초) — 화면에서는 15초 권장
var MAX_CHAT_VIDEO_SEC = 300;                  // 팀 간 교신 동영상 길이 기록 상한(초)
var MESSAGE_TEAMS = ['team1', 'team2', 'team3', 'team4', 'team5']; // 팀 ID 검증 허용 목록(유효한 5개 지체 팀)
var VALID_TEAMS = MESSAGE_TEAMS; // 별칭 — team1~team5 외의 값은 모든 API에서 거부
var DEFAULT_ADMIN_QUOTA = 2;                    // 팀별 관리자 문의권 초기값 (그대로 2회)
var DEFAULT_TEAM_QUOTA = 5;                     // 팀별 팀 간 소통권 초기값 — 1 → 5회로 상향 (2026-12-31)
var HINT_CODES = ['H7K2M4', 'P3R8N6', 'K5N8T3']; // 힌트 #1~#3(팀당 3개 구조) 해금 시 문의권·소통권 +1 대상
var BONUS_QR_KINDS = { 'M4A9Q1': 'admin', 'T6C8P2': 'team' }; // 보충 QR 2종 (팀당 1회)

var EVENT_HEADERS = [
  'id', 'ts', 'iso', 'team', 'teamName', 'dept', 'deptName',
  'code', 'kind', 'label', 'points', 'device', 'source', 'status'
];
var MEDIA_HEADERS = [
  'id', 'ts', 'iso', 'team', 'teamName', 'dept', 'deptName',
  'mission', 'memo', 'kind', 'mime', 'filename', 'size',
  'fileId', 'driveUrl', 'ackStatus', 'ackPoints', 'ackTs'
];
// 구버전 6열(id·ts·iso·team·sender·text) 뒤에 팀 간 교신용 열을 덧붙인다 (시트 헤더는 자동 보강)
var MESSAGE_HEADERS = [
  'id', 'ts', 'iso', 'team', 'sender', 'text',
  'fromTeam', 'toTeam', 'msgType', 'mediaId', 'mime', 'durationSec', 'size', 'filename'
];
var CHAT_MEDIA_HEADERS = [
  'id', 'ts', 'iso', 'fromTeam', 'toTeam', 'kind', 'mime', 'filename', 'size',
  'durationSec', 'fileId', 'driveUrl'
];
var QUOTA_HEADERS = ['team', 'adminQuota', 'teamQuota', 'unlockedHints', 'usedBonusQrs', 'updatedAt'];
var SETTINGS_HEADERS = ['key', 'value', 'updatedAt'];

/* ══════════════════════════════════════════════════════════════════════════
   진입점
   ══════════════════════════════════════════════════════════════════════════ */
function doGet(e) {
  try {
    var p = (e && e.parameter) || {};
    var action = String(p.action || 'poll');

    // 참가자용 — PIN 없이 '우리 팀이 볼 수 있는 메시지'(관리자 대화 + 전체 공지 + 우리 팀이 낀 팀 간 1:1 교신)만 반환
    if (action === 'teamMessages') {
      var team = String(p.team || '');
      if (MESSAGE_TEAMS.indexOf(team) < 0) {
        return jsonOut_({ ok: false, error: 'invalid team' });
      }
      return jsonOut_({ ok: true, ts: Date.now(), messages: getTeamMessages_(team), quota: getTeamQuota_(team) });
    }

    // 참가자용 — PIN 없이 해당 팀 이벤트의 최소 상태 + 게임 타이머만 반환 (보물 승인 여부·우리 팀 점수·남은 시간용)
    if (action === 'teamState') {
      var stTeam = String(p.team || '');
      if (MESSAGE_TEAMS.indexOf(stTeam) < 0) {
        return jsonOut_({ ok: false, error: 'invalid team' });
      }
      var stGame = getGameSettings_();
      return jsonOut_({
        ok: true,
        ts: Date.now(),
        team: stTeam,
        events: getTeamState_(stTeam),
        mediaAwardPoints: getTeamMediaAwardPoints_(stTeam),
        gameStartTs: stGame.teamTimers[stTeam] || 0,
        gameDurationSec: stGame.gameDurationSec,
        resetTs: stGame.resetTs,
        quota: getTeamQuota_(stTeam)
      });
    }

    // 팀 간 1:1 교신 사진·무전 파일 — 그 파일이 오간 두 팀(또는 관리자 PIN)만 받을 수 있다.
    // 모바일 Safari/Chrome 의 <audio>·<img> 에서 바로 재생·표시되도록 base64 로 내려준다.
    if (action === 'chatMedia') {
      var cmId = String(p.id || '');
      if (!cmId) return jsonOut_({ ok: false, error: 'missing id' });
      var cmItem = findChatMediaById_(cmId);
      if (!cmItem) return jsonOut_({ ok: false, error: 'not found' });
      var cmAdmin = String(p.pin || '') === ADMIN_PIN;
      var cmTeam = String(p.team || '');
      var cmAllowed = cmAdmin ||
        (MESSAGE_TEAMS.indexOf(cmTeam) >= 0 && (cmTeam === cmItem.fromTeam || cmTeam === cmItem.toTeam));
      if (!cmAllowed) return jsonOut_({ ok: false, error: 'unauthorized' });
      var cmFile = DriveApp.getFileById(cmItem.fileId);
      var cmBlob = cmFile.getBlob();
      var cmBytes = cmBlob.getBytes();
      return jsonOut_({
        ok: true,
        id: cmItem.id,
        mime: cmItem.mime || cmBlob.getContentType() || 'application/octet-stream',
        size: cmBytes.length,
        data: Utilities.base64Encode(cmBytes)
      });
    }

    if (String(p.pin || '') !== ADMIN_PIN) {
      return jsonOut_({ ok: false, error: 'unauthorized' });
    }

    if (action === 'events') {
      return jsonOut_({ ok: true, events: getEvents_() });
    }
    if (action === 'media') {
      return jsonOut_({ ok: true, media: getMedia_() });
    }
    if (action === 'messages') {
      return jsonOut_({ ok: true, messages: getMessages_() });
    }
    if (action === 'quotas') {
      return jsonOut_({ ok: true, quotas: getAllTeamQuotas_() });
    }
    if (action === 'mediaBlob') {
      var id = String(p.id || '');
      if (!id) return jsonOut_({ ok: false, error: 'missing id' });
      var item = findMediaById_(id);
      if (!item) return jsonOut_({ ok: false, error: 'not found' });
      var file = DriveApp.getFileById(item.fileId);
      var blob = file.getBlob();
      var bytes = blob.getBytes();
      return jsonOut_({
        ok: true,
        id: item.id,
        mime: item.mime || blob.getContentType() || 'application/octet-stream',
        name: item.filename || file.getName(),
        size: bytes.length,
        data: Utilities.base64Encode(bytes)
      });
    }
    if (action === 'poll' || action === 'all') {
      var pollGame = getGameSettings_();
      return jsonOut_({
        ok: true,
        ts: Date.now(),
        events: getEvents_(),
        media: getMedia_(),
        messages: getMessages_(),
        quotas: getAllTeamQuotas_(),
        teamTimers: pollGame.teamTimers,
        gameStartTs: Math.max.apply(null, VALID_TEAMS.map(function (t) { return pollGame.teamTimers[t] || 0; })),
        gameDurationSec: pollGame.gameDurationSec,
        resetTs: pollGame.resetTs
      });
    }
    return jsonOut_({ ok: false, error: 'unknown action: ' + action });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doPost(e) {
  try {
    var body = {};
    if (e && e.postData && e.postData.contents) {
      body = JSON.parse(e.postData.contents);
    } else if (e && e.parameter) {
      body = e.parameter;
    }
    var action = String(body.action || '');

    if (action === 'event') {
      return handleEvent_(body);
    }
    if (action === 'media') {
      return handleMedia_(body);
    }
    if (action === 'mediaAck') {
      if (String(body.pin || '') !== ADMIN_PIN) {
        return jsonOut_({ ok: false, error: 'unauthorized' });
      }
      return handleMediaAck_(body);
    }
    if (action === 'mediaDelete') {
      if (String(body.pin || '') !== ADMIN_PIN) {
        return jsonOut_({ ok: false, error: 'unauthorized' });
      }
      return handleMediaDelete_(body);
    }
    if (action === 'msgSend') {
      if (String(body.sender || '') === 'team') return handleTeamChatSend_(body);
      return handleMessageSend_(body);
    }
    if (action === 'unlockHint') {
      return handleUnlockHint_(body);
    }
    if (action === 'bonusQr') {
      return handleBonusQr_(body);
    }
    if (action === 'adjustQuota') {
      if (String(body.pin || '') !== ADMIN_PIN) {
        return jsonOut_({ ok: false, error: 'unauthorized' });
      }
      return handleAdjustQuota_(body);
    }
    if (action === 'eventReview') {
      if (String(body.pin || '') !== ADMIN_PIN) {
        return jsonOut_({ ok: false, error: 'unauthorized' });
      }
      return handleEventReview_(body);
    }
    if (action === 'gameControl') {
      if (String(body.pin || '') !== ADMIN_PIN) {
        return jsonOut_({ ok: false, error: 'unauthorized' });
      }
      return handleGameControl_(body);
    }
    if (action === 'resetAll') {
      if (String(body.pin || '') !== ADMIN_PIN) {
        return jsonOut_({ ok: false, error: 'unauthorized' });
      }
      return handleResetAll_();
    }
    return jsonOut_({ ok: false, error: 'unknown action: ' + action });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

/* ══════════════════════════════════════════════════════════════════════════
   action = event — 참가자/관리자 이벤트 기록
   ══════════════════════════════════════════════════════════════════════════ */
function handleEvent_(body) {
  var team = String(body.team || '').slice(0, 20);
  if (!team) return jsonOut_({ ok: false, error: 'missing team' });

  var ts = toNumber_(body.ts, Date.now());
  var id = String(body.id || ('e' + ts.toString(36) + '-' + Math.random().toString(36).slice(2, 8)));
  var sheet = getEventsSheet_();
  // ⏳ 보물 QR(kind='treasure')은 진행자 승인 대기(pending)
  // 📖 성경 퀴즈(kind='quiz')는 자동 채점 결과이므로 즉시 approved — 나머지(힌트·탈출·수동 점수)도 approved
  var kindStr = String(body.kind || '');
  var status = kindStr === 'treasure' ? 'pending' : 'approved';
  var rec = {
    id: id,
    ts: ts,
    iso: text_(body.iso || new Date(ts).toISOString()),
    team: text_(team),
    teamName: text_(body.teamName || ''),
    dept: text_(body.dept || ''),
    deptName: text_(body.deptName || ''),
    code: text_(body.code || ''),
    kind: text_(kindStr),
    label: text_(body.label || ''),
    points: toNumber_(body.points, 0),
    device: text_(body.device || ''),
    source: text_(body.source || 'participant'),
    status: status
  };

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    sheet.appendRow(EVENT_HEADERS.map(function (h) { return rec[h]; }));
  } finally {
    lock.releaseLock();
  }
  return jsonOut_({ ok: true, id: id, ts: ts, status: status });
}

/* ══════════════════════════════════════════════════════════════════════════
   action = eventReview — 관리자가 보물 이벤트를 승인/거절 (PIN 검증은 doPost 에서)
   ══════════════════════════════════════════════════════════════════════════ */
function handleEventReview_(body) {
  var id = String(body.id || '');
  var decision = String(body.decision || '');
  if (!id) return jsonOut_({ ok: false, error: 'missing id' });
  if (decision !== 'approved' && decision !== 'rejected') {
    return jsonOut_({ ok: false, error: 'invalid decision' });
  }
  var sheet = getEventsSheet_();
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var values = sheet.getDataRange().getValues();
    if (values.length < 2) return jsonOut_({ ok: false, error: 'not found' });
    var headers = values[0].map(function (h) { return String(h); });
    var colId = headers.indexOf('id');
    var colStatus = headers.indexOf('status');
    if (colId < 0 || colStatus < 0) return jsonOut_({ ok: false, error: 'sheet layout error' });
    for (var r = 1; r < values.length; r++) {
      if (String(values[r][colId]) === id) {
        sheet.getRange(r + 1, colStatus + 1).setValue(decision);
        return jsonOut_({
          ok: true, id: id, decision: decision, status: decision,
          team: String(values[r][headers.indexOf('team')] || ''),
          code: String(values[r][headers.indexOf('code')] || ''),
          points: toNumber_(values[r][headers.indexOf('points')], 0)
        });
      }
    }
  } finally {
    lock.releaseLock();
  }
  return jsonOut_({ ok: false, error: 'not found' });
}

/* ══════════════════════════════════════════════════════════════════════════
   action = gameControl — 관리자가 30분 게임 타이머를 시작/초기화 (PIN 검증은 doPost 에서)
   · command='start' : gameStartTs = 지금 시각, gameDurationSec = 1800(30분) 을 Settings 시트에 저장
   · command='reset' : gameStartTs = 0 으로 초기화
   ══════════════════════════════════════════════════════════════════════════ */
function handleGameControl_(body) {
  var command = String(body.command || '');
  var team = String(body.team || 'all');   // team 파라미터가 없으면 예전처럼 5팀 모두
  if (team !== 'all' && MESSAGE_TEAMS.indexOf(team) < 0) {
    return jsonOut_({ ok: false, error: 'invalid team' });
  }
  if (command !== 'start' && command !== 'reset') {
    return jsonOut_({ ok: false, error: 'unknown command: ' + command });
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var startTs = command === 'start' ? Date.now() : 0;
    var durationSec = DEFAULT_GAME_DURATION_SEC;
    var targets = team === 'all' ? MESSAGE_TEAMS : [team];
    for (var i = 0; i < targets.length; i++) {
      setSettingValue_(targets[i] + 'StartTs', startTs);
    }
    setSettingValue_('gameDurationSec', durationSec);
    // 구버전 공통 키(gameStartTs)는 0으로 정리해 팀별 값만 쓰도록 한다
    setSettingValue_('gameStartTs', 0);
    var timers = getGameSettings_().teamTimers;
    return jsonOut_({
      ok: true, command: command, team: team,
      teamTimers: timers, gameStartTs: startTs, gameDurationSec: durationSec, ts: Date.now()
    });
  } finally {
    lock.releaseLock();
  }
}

/* ══════════════════════════════════════════════════════════════════════════
   action = resetAll — 관리자가 점수·사진·메시지·타이머를 전부 초기화 (PIN 검증은 doPost 에서)
   · Events · Media · Messages 시트: 2행 이하 데이터만 deleteRows (1행 헤더·서식 유지)
   · 드라이브 '레크레이션_인증미디어' 폴더의 모든 파일을 휴지통(setTrashed)으로 이동
   · Settings 시트: gameStartTs=0, gameDurationSec=기본값, lastResetTs=지금
     → 참가자 화면은 teamState 응답의 resetTs 가 바뀐 것을 보고 기기 로컬 기록·퀴즈 상태를 비웁니다.
   ══════════════════════════════════════════════════════════════════════════ */
function handleResetAll_() {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var eventsCleared = clearSheetRows_(getEventsSheet_());
    var mediaCleared = clearSheetRows_(getSheet_(MEDIA_SHEET_NAME, MEDIA_HEADERS));
    var messagesCleared = clearSheetRows_(getMessagesSheet_());
    var chatMediaCleared = clearSheetRows_(getSheet_(CHAT_MEDIA_SHEET_NAME, CHAT_MEDIA_HEADERS));
    var quotasCleared = clearSheetRows_(getSheet_(QUOTAS_SHEET_NAME, QUOTA_HEADERS));

    var filesCleared = 0;
    var folder = findMediaFolder_();
    if (folder) {
      var files = folder.getFiles();
      while (files.hasNext()) {
        var file = files.next();
        try {
          if (typeof file.isTrashed === 'function' && file.isTrashed()) continue;
          file.setTrashed(true);
          filesCleared++;
        } catch (ignore) {}
      }
    }

    for (var t = 0; t < MESSAGE_TEAMS.length; t++) {
      setSettingValue_(MESSAGE_TEAMS[t] + 'StartTs', 0);
    }
    setSettingValue_('gameStartTs', 0);
    setSettingValue_('gameDurationSec', DEFAULT_GAME_DURATION_SEC);
    var resetTs = Date.now();
    setSettingValue_('lastResetTs', resetTs);
    if (typeof SpreadsheetApp.flush === 'function') SpreadsheetApp.flush();

    return jsonOut_({
      ok: true,
      cleared: { events: eventsCleared, media: mediaCleared, messages: messagesCleared, chatMedia: chatMediaCleared, files: filesCleared, quotas: quotasCleared },
      resetTs: resetTs,
      ts: resetTs
    });
  } finally {
    lock.releaseLock();
  }
}

// 시트의 2행 이하 데이터를 모두 삭제하고 삭제한 행 수를 반환 (1행 헤더·서식 유지)
function clearSheetRows_(sheet) {
  var lastRow = sheet.getLastRow();
  var count = Math.max(0, lastRow - 1);
  if (count > 0) sheet.deleteRows(2, count);
  return count;
}

/* ══════════════════════════════════════════════════════════════════════════
   action = media — 사진·동영상을 드라이브(비공개 폴더) + Media 시트에 저장
   ══════════════════════════════════════════════════════════════════════════ */
function handleMedia_(body) {
  var team = String(body.team || '').slice(0, 20);
  if (!team) return jsonOut_({ ok: false, error: 'missing team' });

  var data = String(body.data || '');
  if (!data) return jsonOut_({ ok: false, error: 'missing data' });
  var comma = data.indexOf(',');
  if (comma >= 0 && data.slice(0, comma).indexOf('base64') >= 0) {
    data = data.slice(comma + 1); // data URL 로 들어온 경우 접두사 제거
  }

  var kind = String(body.kind || 'image').toLowerCase() === 'video' ? 'video' : 'image';
  var mime = String(body.mime || (kind === 'video' ? 'video/mp4' : 'image/jpeg')).slice(0, 100);
  var ext = extFromMime_(mime, kind);
  var ts = toNumber_(body.ts, Date.now());
  var id = String(body.id || ('m' + ts.toString(36) + '-' + Math.random().toString(36).slice(2, 8)));

  var bytes;
  try {
    bytes = Utilities.base64Decode(data);
  } catch (err) {
    return jsonOut_({ ok: false, error: 'invalid base64 data' });
  }
  if (bytes.length > MAX_MEDIA_BYTES) {
    return jsonOut_({ ok: false, error: 'file too large' });
  }

  var origName = String(body.filename || (kind + '_' + id + '.' + ext));
  var safeBase = sanitizeName_(origName.replace(/\.[^.\/\\]+$/, '')).slice(0, 60) || kind;
  var fileName = Utilities.formatDate(new Date(ts), Session.getScriptTimeZone(), 'yyyyMMdd_HHmmss') +
    '_' + team + '_' + safeBase + '.' + ext;

  var folder = getMediaFolder_();
  var blob = Utilities.newBlob(bytes, mime, fileName);
  var file = folder.createFile(blob);
  try { file.setDescription('레크레이션 인증 미디어 · ' + team + ' · ' + String(body.mission || '')); } catch (ignore) {}

  var fileId = file.getId();
  var driveUrl = 'https://drive.google.com/file/d/' + fileId + '/view';
  var sheet = getSheet_(MEDIA_SHEET_NAME, MEDIA_HEADERS);
  var rec = {
    id: text_(id),
    ts: ts,
    iso: text_(body.iso || new Date(ts).toISOString()),
    team: text_(team),
    teamName: text_(body.teamName || ''),
    dept: text_(body.dept || ''),
    deptName: text_(body.deptName || ''),
    mission: text_(body.mission || '자유 인증'),
    memo: text_(body.memo || ''),
    kind: text_(kind),
    mime: text_(mime),
    filename: text_(origName),
    size: bytes.length,
    fileId: text_(fileId),
    driveUrl: text_(driveUrl),
    ackStatus: '',
    ackPoints: 0,
    ackTs: 0
  };

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    sheet.appendRow(MEDIA_HEADERS.map(function (h) { return rec[h]; }));
  } finally {
    lock.releaseLock();
  }

  return jsonOut_({ ok: true, id: rec.id, fileId: fileId, driveUrl: driveUrl, ts: ts, size: bytes.length });
}

/* ══════════════════════════════════════════════════════════════════════════
   action = mediaAck — 관리자가 인증 미디어에 +20/+30/+50점 인정 또는 확인됨 표시
   ══════════════════════════════════════════════════════════════════════════ */
function handleMediaAck_(body) {
  var id = String(body.id || '');
  if (!id) return jsonOut_({ ok: false, error: 'missing id' });
  var status = String(body.status || 'checked') === 'awarded' ? 'awarded' : 'checked';
  var points = status === 'awarded' ? toNumber_(body.points, 0) : 0;
  var ackTs = toNumber_(body.ackTs, Date.now());

  var sheet = getSheet_(MEDIA_SHEET_NAME, MEDIA_HEADERS);
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var values = sheet.getDataRange().getValues();
    var colId = MEDIA_HEADERS.indexOf('id');
    var colStatus = MEDIA_HEADERS.indexOf('ackStatus');
    var colPoints = MEDIA_HEADERS.indexOf('ackPoints');
    var colTs = MEDIA_HEADERS.indexOf('ackTs');
    for (var r = 1; r < values.length; r++) {
      if (String(values[r][colId]) === id) {
        sheet.getRange(r + 1, colStatus + 1).setValue(status);
        sheet.getRange(r + 1, colPoints + 1).setValue(points);
        sheet.getRange(r + 1, colTs + 1).setValue(ackTs);
        return jsonOut_({ ok: true, id: id, status: status, points: points, ackTs: ackTs });
      }
    }
  } finally {
    lock.releaseLock();
  }
  return jsonOut_({ ok: false, error: 'not found' });
}

/* ══════════════════════════════════════════════════════════════════════════
   action = mediaDelete — 관리자가 인증 미디어 1건을 삭제
   · Media 시트에서 id 행을 찾아 드라이브 파일을 휴지통(setTrashed)으로 보내고
     시트 행을 삭제합니다. (드라이브 파일 삭제가 실패해도 시트 행은 삭제)
   · 이미 부여된 점수 이벤트(Events 시트)는 그대로 유지됩니다.
   ══════════════════════════════════════════════════════════════════════════ */
function handleMediaDelete_(body) {
  var id = String(body.id || '');
  if (!id) return jsonOut_({ ok: false, error: 'missing id' });

  var sheet = getSheet_(MEDIA_SHEET_NAME, MEDIA_HEADERS);
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var values = sheet.getDataRange().getValues();
    var colId = MEDIA_HEADERS.indexOf('id');
    var colFileId = MEDIA_HEADERS.indexOf('fileId');
    for (var r = 1; r < values.length; r++) {
      if (String(values[r][colId]) === id) {
        var fileId = String(values[r][colFileId] || '');
        var fileTrashed = false;
        var fileError = '';
        if (fileId) {
          try {
            DriveApp.getFileById(fileId).setTrashed(true);
            fileTrashed = true;
          } catch (err) {
            fileError = String(err && err.message ? err.message : err);
          }
        }
        sheet.deleteRow(r + 1);
        return jsonOut_({ ok: true, id: id, fileTrashed: fileTrashed, fileError: fileError });
      }
    }
  } finally {
    lock.releaseLock();
  }
  return jsonOut_({ ok: false, error: 'not found' });
}

/* ══════════════════════════════════════════════════════════════════════════
   action = msgSend — 참가자 힌트 요청 · 관리자 답장/전체 공지 기록
   · sender='participant' : team 은 team1~team5 만, PIN 불필요
   · sender='admin'       : PIN(ADMIN_PIN) 필수, team 은 team1~team5/all
   · text 는 공백만 있으면 거부, 500자 초과 거부
   ══════════════════════════════════════════════════════════════════════════ */
function handleMessageSend_(body) {
  var sender = String(body.sender || '');
  var team = String(body.team || '');
  if (sender !== 'participant' && sender !== 'admin') {
    return jsonOut_({ ok: false, error: 'invalid sender' });
  }
  if (sender === 'admin') {
    if (String(body.pin || '') !== ADMIN_PIN) {
      return jsonOut_({ ok: false, error: 'unauthorized' });
    }
    if (MESSAGE_TEAMS.indexOf(team) < 0 && team !== 'all') {
      return jsonOut_({ ok: false, error: 'invalid team' });
    }
  } else {
    if (MESSAGE_TEAMS.indexOf(team) < 0) {
      return jsonOut_({ ok: false, error: 'invalid team' });
    }
  }

  var rawText = String(body.text == null ? '' : body.text).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  var text = rawText.replace(/^\s+|\s+$/g, '');
  if (!text) return jsonOut_({ ok: false, error: 'missing text' });
  if (rawText.length > MAX_MESSAGE_LEN) return jsonOut_({ ok: false, error: 'text too long' });

  var ts = toNumber_(body.ts, Date.now());
  var id = String(body.id || ('g' + ts.toString(36) + '-' + Math.random().toString(36).slice(2, 8)))
    .replace(/[^A-Za-z0-9_-]/g, '').slice(0, 48);
  if (!id) id = 'g' + ts.toString(36) + '-' + Math.random().toString(36).slice(2, 8);

  var sheet = getMessagesSheet_();
  var rec = {
    id: text_(id),
    ts: ts,
    iso: text_(body.iso || new Date(ts).toISOString()),
    team: text_(team),
    sender: text_(sender),
    text: text_(text),
    fromTeam: '',
    toTeam: '',
    msgType: 'text',
    mediaId: '',
    mime: '',
    durationSec: 0,
    size: 0,
    filename: ''
  };

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  var outQuota = null;
  try {
    // 참가자가 관리자 채널로 보내는 메시지는 관리자 문의권(adminQuota) 1회 차감 — 0회면 기록하지 않고 거부
    // (관리자가 보내는 답장·전체 공지는 차감하지 않는다)
    if (sender === 'participant') {
      var q = getTeamQuota_(team);
      if (!(q.adminQuota > 0)) {
        return jsonOut_({ ok: false, error: 'quota_exceeded', quota: q });
      }
      appendMessageRow_(sheet, rec);
      q.adminQuota = Math.max(0, q.adminQuota - 1);
      saveTeamQuota_(q);
      outQuota = q;
    } else {
      appendMessageRow_(sheet, rec);
    }
  } finally {
    lock.releaseLock();
  }
  var outMsg = { ok: true, id: id, ts: ts, team: team, sender: sender };
  if (outQuota) outMsg.quota = outQuota;
  return jsonOut_(outMsg);
}

/* ══════════════════════════════════════════════════════════════════════════
   action = msgSend (sender='team') — 팀 간 1:1 비밀 교신 (텍스트 · 사진 · 동영상 · 무전)
   · fromTeam → toTeam (team1~team5, 서로 다른 팀) · PIN 불필요
   · msgType: 'text'(기본) | 'photo' | 'video' | 'voice'
   · photo/video/voice 는 data(base64) 를 드라이브 폴더에 저장하고 ChatMedia 시트에 기록한 뒤
     Messages 시트에는 mediaId·mime·durationSec·size·filename 만 남긴다.
   · 이 메시지는 fromTeam 과 toTeam 에게만 반환된다 (getTeamMessages_ · 제3팀 절대 불가).
   ══════════════════════════════════════════════════════════════════════════ */
function handleTeamChatSend_(body) {
  var fromTeam = String(body.fromTeam || '');
  var toTeam = String(body.toTeam || '');
  if (MESSAGE_TEAMS.indexOf(fromTeam) < 0 || MESSAGE_TEAMS.indexOf(toTeam) < 0) {
    return jsonOut_({ ok: false, error: 'invalid team' });
  }
  if (fromTeam === toTeam) {
    return jsonOut_({ ok: false, error: 'same team' });
  }

  var msgType = String(body.msgType || 'text').toLowerCase();
  if (msgType !== 'text' && msgType !== 'photo' && msgType !== 'video' && msgType !== 'voice') {
    return jsonOut_({ ok: false, error: 'invalid msgType' });
  }

  // 빠른 실패: 팀 간 소통권이 0회면 본문 검증·파일 저장 전에 거부
  var preQuota = getTeamQuota_(fromTeam);
  if (!(preQuota.teamQuota > 0)) {
    return jsonOut_({ ok: false, error: 'quota_exceeded', quota: preQuota });
  }

  var ts = toNumber_(body.ts, Date.now());
  var iso = text_(body.iso || new Date(ts).toISOString());
  var msgId = String(body.id || ('g' + ts.toString(36) + '-' + Math.random().toString(36).slice(2, 8)))
    .replace(/[^A-Za-z0-9_-]/g, '').slice(0, 48);
  if (!msgId) msgId = 'g' + ts.toString(36) + '-' + Math.random().toString(36).slice(2, 8);

  var textVal = '';
  if (msgType === 'text') {
    var rawText = String(body.text == null ? '' : body.text).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    textVal = rawText.replace(/^\s+|\s+$/g, '');
    if (!textVal) return jsonOut_({ ok: false, error: 'missing text' });
    if (rawText.length > MAX_MESSAGE_LEN) return jsonOut_({ ok: false, error: 'text too long' });
  }

  var media = null;
  if (msgType === 'photo' || msgType === 'video' || msgType === 'voice') {
    var data = String(body.data || '');
    if (!data) return jsonOut_({ ok: false, error: 'missing data' });
    var comma = data.indexOf(',');
    if (comma >= 0 && data.slice(0, comma).indexOf('base64') >= 0) data = data.slice(comma + 1);

    var wantMime = String(body.mime || (msgType === 'photo' ? 'image/jpeg' : (msgType === 'video' ? 'video/mp4' : 'audio/webm'))).slice(0, 100);
    if (msgType === 'photo' && wantMime.toLowerCase().indexOf('image/') !== 0) {
      return jsonOut_({ ok: false, error: 'invalid image mime' });
    }
    if (msgType === 'video' && wantMime.toLowerCase().indexOf('video/') !== 0) {
      return jsonOut_({ ok: false, error: 'invalid video mime' });
    }
    if (msgType === 'voice' && wantMime.toLowerCase().indexOf('audio/') !== 0) {
      return jsonOut_({ ok: false, error: 'invalid audio mime' });
    }

    var bytes;
    try {
      bytes = Utilities.base64Decode(data);
    } catch (err) {
      return jsonOut_({ ok: false, error: 'invalid base64 data' });
    }
    var maxBytes = (msgType === 'video') ? MAX_CHAT_VIDEO_BYTES : MAX_CHAT_MEDIA_BYTES;
    if (bytes.length > maxBytes) return jsonOut_({ ok: false, error: 'file too large' });

    var durationSec = 0;
    if (msgType === 'voice') {
      durationSec = Math.round(toNumber_(body.durationSec, 0) * 10) / 10;
      if (!(durationSec > 0)) durationSec = 1;
      if (durationSec > MAX_VOICE_SEC) durationSec = MAX_VOICE_SEC;
    } else if (msgType === 'video') {
      durationSec = Math.round(toNumber_(body.durationSec, 0) * 10) / 10;
      if (!(durationSec > 0)) durationSec = 0;
      if (durationSec > MAX_CHAT_VIDEO_SEC) durationSec = MAX_CHAT_VIDEO_SEC;
    }

    var ext = extFromMime_(wantMime, msgType);
    var origName = sanitizeName_(String(body.filename || '').replace(/\.[^.\/\\]+$/, '')).slice(0, 40) ||
      (msgType === 'photo' ? 'chat_photo' : (msgType === 'video' ? 'chat_video' : 'chat_voice'));
    var mediaId = 'cm' + ts.toString(36) + '-' + Math.random().toString(36).slice(2, 8);
    var fileName = Utilities.formatDate(new Date(ts), Session.getScriptTimeZone(), 'yyyyMMdd_HHmmss') +
      '_chat_' + fromTeam + '_to_' + toTeam + '_' + origName + '.' + ext;

    var folder = getMediaFolder_();
    var blob = Utilities.newBlob(bytes, wantMime, fileName);
    var file = folder.createFile(blob);
    try { file.setDescription('레크레이션 팀 간 교신 ' + msgType + ' · ' + fromTeam + ' → ' + toTeam); } catch (ignore) {}
    var fileId = file.getId();
    media = {
      id: mediaId,
      ts: ts,
      iso: iso,
      fromTeam: fromTeam,
      toTeam: toTeam,
      kind: msgType,
      mime: wantMime,
      filename: origName + '.' + ext,
      size: bytes.length,
      durationSec: durationSec,
      fileId: fileId,
      driveUrl: 'https://drive.google.com/file/d/' + fileId + '/view'
    };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  var outQuota = null;
  try {
    // 잠금 안에서 잔여 횟수를 다시 확인 — 0회면 저장하지 않고 거부(방금 만든 사진·무전 파일은 휴지통으로)
    var q = getTeamQuota_(fromTeam);
    if (!(q.teamQuota > 0)) {
      if (media && media.fileId) {
        try { DriveApp.getFileById(media.fileId).setTrashed(true); } catch (ignore) {}
      }
      return jsonOut_({ ok: false, error: 'quota_exceeded', quota: q });
    }
    if (media) {
      var cmSheet = getSheet_(CHAT_MEDIA_SHEET_NAME, CHAT_MEDIA_HEADERS);
      cmSheet.appendRow(CHAT_MEDIA_HEADERS.map(function (h) { return media[h]; }));
    }
    var sheet = getMessagesSheet_();
    var rec = {
      id: text_(msgId),
      ts: ts,
      iso: iso,
      team: text_(fromTeam),
      sender: 'team',
      text: text_(textVal || ''),
      fromTeam: text_(fromTeam),
      toTeam: text_(toTeam),
      msgType: text_(msgType),
      mediaId: text_(media ? media.id : ''),
      mime: text_(media ? media.mime : ''),
      durationSec: media ? media.durationSec : 0,
      size: media ? media.size : 0,
      filename: text_(media ? media.filename : '')
    };
    appendMessageRow_(sheet, rec);
    q.teamQuota = Math.max(0, q.teamQuota - 1);
    saveTeamQuota_(q);
    outQuota = q;
  } finally {
    lock.releaseLock();
  }

  var out = { ok: true, id: msgId, ts: ts, sender: 'team', fromTeam: fromTeam, toTeam: toTeam, msgType: msgType };
  if (outQuota) out.quota = outQuota;
  if (media) {
    out.mediaId = media.id;
    out.mime = media.mime;
    out.durationSec = media.durationSec;
    out.size = media.size;
    out.filename = media.filename;
  }
  return jsonOut_(out);
}

/* ══════════════════════════════════════════════════════════════════════════
   action = unlockHint — 방탈출 힌트(QR #1/#2/#3) 첫 해금 성공 시
   · 관리자 문의권 +1 · 팀 간 소통권 +1 (같은 힌트를 다시 보내도 중복 충전 없음)
   ══════════════════════════════════════════════════════════════════════════ */
function handleUnlockHint_(body) {
  var team = String(body.team || '');
  var code = String(body.code || '').toUpperCase();
  if (MESSAGE_TEAMS.indexOf(team) < 0) return jsonOut_({ ok: false, error: 'invalid team' });
  if (HINT_CODES.indexOf(code) < 0) return jsonOut_({ ok: false, error: 'invalid code' });
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var q = getTeamQuota_(team);
    if (q.unlockedHints.indexOf(code) >= 0) {
      return jsonOut_({ ok: true, alreadyUnlocked: true, team: team, code: code, quota: q });
    }
    q.unlockedHints.push(code);
    q.adminQuota += 1;
    q.teamQuota += 1;
    saveTeamQuota_(q);
    return jsonOut_({
      ok: true, alreadyUnlocked: false, team: team, code: code, quota: q,
      granted: { adminQuota: 1, teamQuota: 1 }
    });
  } finally {
    lock.releaseLock();
  }
}

/* ══════════════════════════════════════════════════════════════════════════
   action = bonusQr — 보충 QR 2종 (팀당 1회)
   · M4A9Q1 → 관리자 문의권 +1 · T6C8P2 → 팀 간 소통권 +1
   ══════════════════════════════════════════════════════════════════════════ */
function handleBonusQr_(body) {
  var team = String(body.team || '');
  var code = String(body.code || '').toUpperCase();
  if (MESSAGE_TEAMS.indexOf(team) < 0) return jsonOut_({ ok: false, error: 'invalid team' });
  if (!Object.prototype.hasOwnProperty.call(BONUS_QR_KINDS, code)) {
    return jsonOut_({ ok: false, error: 'invalid code' });
  }
  var kind = BONUS_QR_KINDS[code];
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var q = getTeamQuota_(team);
    if (q.usedBonusQrs.indexOf(code) >= 0) {
      return jsonOut_({ ok: false, error: 'already_used', team: team, code: code, kind: kind, quota: q });
    }
    q.usedBonusQrs.push(code);
    if (kind === 'admin') q.adminQuota += 1;
    else q.teamQuota += 1;
    saveTeamQuota_(q);
    return jsonOut_({
      ok: true, team: team, code: code, kind: kind, quota: q,
      granted: kind === 'admin' ? { adminQuota: 1 } : { teamQuota: 1 }
    });
  } finally {
    lock.releaseLock();
  }
}

/* ══════════════════════════════════════════════════════════════════════════
   action = adjustQuota — 관리자가 팀별 문의권/소통권을 수동 +1 / -1 (PIN 검증은 doPost 에서)
   ══════════════════════════════════════════════════════════════════════════ */
function handleAdjustQuota_(body) {
  var team = String(body.team || '');
  var kind = String(body.kind || '');
  var delta = Math.round(toNumber_(body.delta, 0));
  if (MESSAGE_TEAMS.indexOf(team) < 0) return jsonOut_({ ok: false, error: 'invalid team' });
  if (kind !== 'admin' && kind !== 'team') return jsonOut_({ ok: false, error: 'invalid kind' });
  if (!delta) return jsonOut_({ ok: false, error: 'invalid delta' });
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var q = getTeamQuota_(team);
    if (kind === 'admin') q.adminQuota = Math.max(0, Math.min(99, q.adminQuota + delta));
    else q.teamQuota = Math.max(0, Math.min(99, q.teamQuota + delta));
    saveTeamQuota_(q);
    return jsonOut_({ ok: true, team: team, kind: kind, delta: delta, quota: q });
  } finally {
    lock.releaseLock();
  }
}

/* ══════════════════════════════════════════════════════════════════════════
   읽기 헬퍼
   ══════════════════════════════════════════════════════════════════════════ */
function getEvents_() {
  var sheet = getEventsSheet_();
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  var headers = values[0].map(function (h) { return String(h); });
  var start = Math.max(1, values.length - MAX_EVENT_ROWS);
  var out = [];
  for (var r = start; r < values.length; r++) {
    var row = values[r];
    if (!row[0] && !row[3]) continue;
    var obj = {};
    for (var c = 0; c < headers.length; c++) obj[headers[c]] = row[c];
    obj.id = String(obj.id || '');
    obj.ts = toNumber_(obj.ts, 0);
    obj.points = toNumber_(obj.points, 0);
    // 구버전 호환: status 가 없거나 빈 값이면 'approved' 로 간주
    var st = String(obj.status == null ? '' : obj.status).trim().toLowerCase();
    obj.status = (st === 'pending' || st === 'rejected') ? st : 'approved';
    out.push(obj);
  }
  out.sort(function (a, b) { return a.ts - b.ts; });
  return out;
}

// 참가자용 — 해당 팀 이벤트 상태만 최소 필드로 반환 (다른 팀·미디어·메시지 없음)
function getTeamState_(team) {
  var all = getEvents_();
  var out = [];
  for (var i = 0; i < all.length; i++) {
    var e = all[i];
    if (e.team !== team) continue;
    out.push({
      id: String(e.id || ''),
      code: String(e.code || ''),
      status: String(e.status || 'approved'),
      points: toNumber_(e.points, 0),
      label: String(e.label || ''),
      ts: toNumber_(e.ts, 0)
    });
  }
  return out;
}

// 참가자용 — 해당 팀 인증 미디어 중 '인정(awarded)'된 점수 합계 (팀 총합 점수에 합산)
function getTeamMediaAwardPoints_(team) {
  var sheet = getSheet_(MEDIA_SHEET_NAME, MEDIA_HEADERS);
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return 0;
  var headers = values[0].map(function (h) { return String(h); });
  var cTeam = headers.indexOf('team');
  var cStatus = headers.indexOf('ackStatus');
  var cPoints = headers.indexOf('ackPoints');
  if (cTeam < 0 || cStatus < 0 || cPoints < 0) return 0;
  var total = 0;
  for (var r = 1; r < values.length; r++) {
    if (String(values[r][cTeam] || '') !== team) continue;
    if (String(values[r][cStatus] || '').trim().toLowerCase() !== 'awarded') continue;
    total += toNumber_(values[r][cPoints], 0);
  }
  return total;
}

function getMedia_() {
  var sheet = getSheet_(MEDIA_SHEET_NAME, MEDIA_HEADERS);
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  var headers = values[0].map(function (h) { return String(h); });
  var out = [];
  for (var r = 1; r < values.length; r++) {
    var row = values[r];
    if (!row[0]) continue;
    var obj = {};
    for (var c = 0; c < headers.length; c++) obj[headers[c]] = row[c];
    obj.id = String(obj.id || '');
    obj.ts = toNumber_(obj.ts, 0);
    obj.size = toNumber_(obj.size, 0);
    obj.ackPoints = toNumber_(obj.ackPoints, 0);
    obj.ackTs = toNumber_(obj.ackTs, 0);
    obj.ackStatus = String(obj.ackStatus || '');
    out.push(obj);
  }
  out.sort(function (a, b) { return b.ts - a.ts; });
  return out;
}

function getMessages_() {
  var sheet = getMessagesSheet_();
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  var headers = values[0].map(function (h) { return String(h); });
  var out = [];
  for (var r = 1; r < values.length; r++) {
    var row = values[r];
    if (!row[0] && !row[5]) continue;
    var obj = {};
    for (var c = 0; c < headers.length; c++) obj[headers[c]] = row[c];
    var text = String(obj.text == null ? '' : obj.text);
    // text_() 가 붙인 앞의 ' (수식 방지용)는 꺼내 올 때 제거
    if (/^'[=+\-@]/.test(text)) text = text.slice(1);
    var senderRaw = String(obj.sender || '');
    var sender = senderRaw === 'admin' ? 'admin' : (senderRaw === 'team' ? 'team' : 'participant');
    var fromTeam = String(obj.fromTeam || '');
    var toTeam = String(obj.toTeam || '');
    if (sender !== 'team' && fromTeam && toTeam) sender = 'team';   // 새 열만 있고 sender 가 비어 있는 경우 보정
    var msgType = String(obj.msgType || '').toLowerCase();
    if (msgType !== 'photo' && msgType !== 'video' && msgType !== 'voice') msgType = 'text';
    out.push({
      id: String(obj.id || ''),
      ts: toNumber_(obj.ts, 0),
      iso: String(obj.iso || ''),
      team: String(obj.team || ''),
      sender: sender,
      text: text,
      fromTeam: fromTeam,
      toTeam: toTeam,
      msgType: msgType,
      mediaId: String(obj.mediaId || ''),
      mime: String(obj.mime || ''),
      durationSec: toNumber_(obj.durationSec, 0),
      size: toNumber_(obj.size, 0),
      filename: String(obj.filename || '')
    });
  }
  out.sort(function (a, b) { return a.ts - b.ts; });
  return out;
}

// 참가자용 — 해당 팀이 볼 수 있는 메시지만:
//  ① 관리자↔우리 팀(team === team) · 전체 공지(team === 'all')
//  ② 우리 팀 ↔ 다른 팀 1:1 교신 (fromTeam === team 또는 toTeam === team)
//  제3의 팀끼리 오간 교신은 절대 포함하지 않는다.
function getTeamMessages_(team) {
  var all = getMessages_();
  var out = [];
  for (var i = 0; i < all.length; i++) {
    var m = all[i];
    if (m.sender === 'team') {
      if (m.fromTeam === team || m.toTeam === team) out.push(m);
    } else if (m.team === team || m.team === 'all') {
      out.push(m);
    }
  }
  return out;
}

// 팀 간 교신 파일(ChatMedia 시트)에서 id 로 1건 찾기
function findChatMediaById_(id) {
  if (!id) return null;
  var sheet = getSheet_(CHAT_MEDIA_SHEET_NAME, CHAT_MEDIA_HEADERS);
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return null;
  var headers = values[0].map(function (h) { return String(h); });
  var colId = headers.indexOf('id');
  if (colId < 0) return null;
  for (var r = 1; r < values.length; r++) {
    if (String(values[r][colId]) === id) {
      var obj = {};
      for (var c = 0; c < headers.length; c++) obj[headers[c]] = values[r][c];
      obj.id = String(obj.id || '');
      obj.ts = toNumber_(obj.ts, 0);
      obj.size = toNumber_(obj.size, 0);
      obj.durationSec = toNumber_(obj.durationSec, 0);
      return obj;
    }
  }
  return null;
}

function findMediaById_(id) {
  var list = getMedia_();
  for (var i = 0; i < list.length; i++) {
    if (list[i].id === id) return list[i];
  }
  return null;
}

/* ══════════════════════════════════════════════════════════════════════════
   시트 · 드라이브 헬퍼
   ══════════════════════════════════════════════════════════════════════════ */
function getSpreadsheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SPREADSHEET_ID');
  if (id) {
    try { return SpreadsheetApp.openById(id); } catch (err) { /* 다시 만들기 */ }
  }
  var ss = SpreadsheetApp.getActiveSpreadsheet(); // 스크립트가 시트에 바인딩된 경우
  if (!ss) {
    ss = SpreadsheetApp.create(SPREADSHEET_NAME);
  }
  props.setProperty('SPREADSHEET_ID', ss.getId());
  return ss;
}

function getSheet_(name, headers) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  var firstRow = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
  var empty = true;
  for (var i = 0; i < headers.length; i++) {
    if (String(firstRow[i] || '') !== '') { empty = false; break; }
  }
  if (empty) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function getEventsSheet_() {
  var sheet = getSheet_(EVENTS_SHEET_NAME, EVENT_HEADERS);
  // 기존 Events 시트에 status 열이 없으면 마지막 열에 자동 추가
  // (그 전에 쌓인 행의 빈 status 는 getEvents_ 에서 'approved' 로 간주)
  var lastCol = Math.max(1, sheet.getLastColumn());
  var headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  var hasStatus = false;
  for (var i = 0; i < headerRow.length; i++) {
    if (String(headerRow[i]) === 'status') { hasStatus = true; break; }
  }
  if (!hasStatus) {
    sheet.getRange(1, lastCol + 1).setValue('status').setFontWeight('bold');
  }
  return sheet;
}

// 메시지 시트 — 구버전 6열 시트(id·ts·iso·team·sender·text)에도 새 열을 뒤에 자동으로 붙여 호환 유지
function getMessagesSheet_() {
  var sheet = getSheet_(MESSAGES_SHEET_NAME, MESSAGE_HEADERS);
  ensureSheetHeaders_(sheet, MESSAGE_HEADERS);
  return sheet;
}

// 시트 1행 헤더에 headers 목록 중 없는 열 이름을 뒤에 추가
function ensureSheetHeaders_(sheet, headers) {
  var lastCol = Math.max(1, sheet.getLastColumn());
  var headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) { return String(h || '').trim(); });
  for (var i = 0; i < headers.length; i++) {
    if (headerRow.indexOf(headers[i]) < 0) {
      lastCol++;
      sheet.getRange(1, lastCol).setValue(headers[i]).setFontWeight('bold');
      headerRow.push(headers[i]);
    }
  }
  return true;
}

// 시트의 실제 헤더 이름 순서에 맞춰 한 행을 추가 (열 순서가 달라도 안전)
function appendMessageRow_(sheet, rec) {
  var lastCol = Math.max(1, sheet.getLastColumn());
  var headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  var row = headerRow.map(function (h) {
    var key = String(h || '').trim();
    if (Object.prototype.hasOwnProperty.call(rec, key)) return rec[key];
    return '';
  });
  sheet.appendRow(row);
}

/* ───── Settings 시트 (게임 타이머 설정) ───── */
function getSettingsSheet_() {
  return getSheet_(SETTINGS_SHEET_NAME, SETTINGS_HEADERS);
}

function getSettingsMap_() {
  var sheet = getSettingsSheet_();
  var values = sheet.getDataRange().getValues();
  var map = {};
  for (var r = 1; r < values.length; r++) {
    var k = String(values[r][0] == null ? '' : values[r][0]).trim();
    if (k) map[k] = values[r][1];
  }
  return map;
}

function getGameSettings_() {
  var map = getSettingsMap_();
  var timers = {};
  for (var i = 0; i < MESSAGE_TEAMS.length; i++) {
    var t = MESSAGE_TEAMS[i];
    var v = toNumber_(map[t + 'StartTs'], 0);
    timers[t] = (v > 0) ? v : 0;
  }
  // 구버전 호환: 팀별 값이 하나도 없고 예전 공통 gameStartTs 만 있으면 5팀 공통 타이머로 간주
  var legacy = toNumber_(map.gameStartTs, 0);
  if (!(legacy > 0)) legacy = 0;
  var anyTeamTimer = MESSAGE_TEAMS.some(function (t) { return !!timers[t]; });
  if (legacy > 0 && !anyTeamTimer) {
    for (var ti = 0; ti < MESSAGE_TEAMS.length; ti++) timers[MESSAGE_TEAMS[ti]] = legacy;
  }
  var dur = toNumber_(map.gameDurationSec, DEFAULT_GAME_DURATION_SEC);
  if (!(dur > 0)) dur = DEFAULT_GAME_DURATION_SEC;
  var resetTs = toNumber_(map.lastResetTs, 0);
  if (!(resetTs > 0)) resetTs = 0;
  return { teamTimers: timers, gameStartTs: legacy, gameDurationSec: dur, resetTs: resetTs };
}

function setSettingValue_(key, value) {
  var sheet = getSettingsSheet_();
  var values = sheet.getDataRange().getValues();
  var now = Date.now();
  for (var r = 1; r < values.length; r++) {
    if (String(values[r][0] == null ? '' : values[r][0]).trim() === key) {
      sheet.getRange(r + 1, 2).setValue(value);
      sheet.getRange(r + 1, 3).setValue(now);
      return;
    }
  }
  sheet.appendRow([key, value, now]);
}

/* ───── Quotas 시트 (팀별 관리자 문의권 · 팀 간 소통권) ───── */
function getQuotasSheet_() {
  return getSheet_(QUOTAS_SHEET_NAME, QUOTA_HEADERS);
}

function parseQuotaList_(v) {
  var s = String(v == null ? '' : v).trim();
  if (!s) return [];
  var out = [];
  var parts = s.split(',');
  for (var i = 0; i < parts.length; i++) {
    var x = String(parts[i] || '').trim().toUpperCase();
    if (x && out.indexOf(x) < 0) out.push(x);
  }
  return out;
}

function defaultTeamQuota_(team) {
  return {
    team: team,
    adminQuota: DEFAULT_ADMIN_QUOTA,
    teamQuota: DEFAULT_TEAM_QUOTA,
    unlockedHints: [],
    usedBonusQrs: []
  };
}

function getTeamQuota_(team) {
  var out = defaultTeamQuota_(team);
  var sheet = getQuotasSheet_();
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return out;
  var headers = values[0].map(function (h) { return String(h || '').trim(); });
  var cTeam = headers.indexOf('team');
  if (cTeam < 0) return out;
  var cAdmin = headers.indexOf('adminQuota');
  var cTeamQ = headers.indexOf('teamQuota');
  var cHints = headers.indexOf('unlockedHints');
  var cBonus = headers.indexOf('usedBonusQrs');
  for (var r = 1; r < values.length; r++) {
    if (String(values[r][cTeam] || '') !== team) continue;
    var aq = toNumber_(values[r][cAdmin], DEFAULT_ADMIN_QUOTA);
    var tq = toNumber_(values[r][cTeamQ], DEFAULT_TEAM_QUOTA);
    out.adminQuota = Math.max(0, Math.floor(aq));
    out.teamQuota = Math.max(0, Math.floor(tq));
    out.unlockedHints = cHints >= 0 ? parseQuotaList_(values[r][cHints]) : [];
    out.usedBonusQrs = cBonus >= 0 ? parseQuotaList_(values[r][cBonus]) : [];
    return out;
  }
  return out;
}

function saveTeamQuota_(q) {
  var sheet = getQuotasSheet_();
  var values = sheet.getDataRange().getValues();
  var headers = values[0].map(function (h) { return String(h || '').trim(); });
  var rec = {
    team: String(q.team || ''),
    adminQuota: Math.max(0, Math.floor(toNumber_(q.adminQuota, 0))),
    teamQuota: Math.max(0, Math.floor(toNumber_(q.teamQuota, 0))),
    unlockedHints: (q.unlockedHints || []).join(','),
    usedBonusQrs: (q.usedBonusQrs || []).join(','),
    updatedAt: Date.now()
  };
  var row = headers.map(function (h) {
    if (Object.prototype.hasOwnProperty.call(rec, h)) return rec[h];
    return '';
  });
  var cTeam = headers.indexOf('team');
  if (cTeam >= 0) {
    for (var r = 1; r < values.length; r++) {
      if (String(values[r][cTeam] || '') === rec.team) {
        sheet.getRange(r + 1, 1, 1, row.length).setValues([row]);
        return q;
      }
    }
  }
  sheet.appendRow(row);
  return q;
}

function getAllTeamQuotas_() {
  var out = {};
  for (var i = 0; i < MESSAGE_TEAMS.length; i++) {
    out[MESSAGE_TEAMS[i]] = getTeamQuota_(MESSAGE_TEAMS[i]);
  }
  return out;
}

function findMediaFolder_() {
  var it = DriveApp.getFoldersByName(MEDIA_FOLDER_NAME);
  while (it.hasNext()) {
    var f = it.next();
    if (!f.isTrashed()) return f;
  }
  return null;
}

function getMediaFolder_() {
  return findMediaFolder_() || DriveApp.createFolder(MEDIA_FOLDER_NAME);
}

/* ══════════════════════════════════════════════════════════════════════════
   유틸
   ══════════════════════════════════════════════════════════════════════════ */
function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function toNumber_(v, fallback) {
  var n = Number(v);
  return isFinite(n) ? n : fallback;
}

// 시트에서 수식으로 해석될 수 있는 문자열은 앞에 ' 를 붙여 텍스트로 저장
function text_(v) {
  var s = String(v == null ? '' : v);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function sanitizeName_(s) {
  return String(s || '').replace(/[\\\/:*?"<>|#%\s]+/g, '_').replace(/_+/g, '_').replace(/^_+|_+$/g, '');
}

function extFromMime_(mime, kind) {
  var m = String(mime || '').toLowerCase();
  if (m.indexOf('jpeg') >= 0 || m.indexOf('jpg') >= 0) return 'jpg';
  if (m.indexOf('png') >= 0) return 'png';
  if (m.indexOf('webp') >= 0) return 'webp';
  if (m.indexOf('gif') >= 0) return 'gif';
  if (m.indexOf('wav') >= 0) return 'wav';
  if (m.indexOf('webm') >= 0) return 'webm';
  if (m.indexOf('ogg') >= 0) return 'ogg';
  if (m.indexOf('mpeg') >= 0 || m.indexOf('mp3') >= 0) return 'mp3';
  if (m.indexOf('quicktime') >= 0) return 'mov';
  if (m.indexOf('3gp') >= 0) return '3gp';
  if (m.indexOf('mp4') >= 0 || m.indexOf('m4a') >= 0 || m.indexOf('aac') >= 0) {
    return kind === 'voice' ? 'm4a' : 'mp4';
  }
  if (kind === 'voice') return 'webm';
  return kind === 'video' ? 'mp4' : 'jpg';
}
