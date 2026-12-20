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
 *   · doPost action='event'    : 힌트·탈출·보물·수동점수 이벤트를 시트(Events)에 기록
 *   · doPost action='media'    : 사진·동영상을 내 드라이브의 비공개 폴더
 *                                '레크레이션_인증미디어'에 저장하고 시트(Media)에 기록
 *   · doPost action='mediaAck' : 관리자(PIN 확인)가 인증 미디어에 점수 인정/확인됨 표시
 *                                (Media 시트의 ackStatus/ackPoints 만 갱신 — 총합 점수 이벤트에는 넣지 않음)
 *   · doPost action='mediaDelete' : 관리자(PIN 확인)가 인증 미디어 1건 삭제
 *                                (드라이브 파일은 휴지통으로 + Media 시트 행 삭제)
 *   · doGet  pin=...           : PIN 이 맞을 때만 이벤트·미디어 목록 반환
 *        · action=poll(기본)  → { events, media }
 *        · action=events      → { events }
 *        · action=media       → { media }
 *        · action=mediaBlob&id=... → 해당 파일을 base64 로 반환 (관리자만)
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
var MEDIA_FOLDER_NAME = '레크레이션_인증미디어'; // 사진·동영상이 저장될 내 드라이브 폴더(비공개)
var MAX_MEDIA_BYTES = 30 * 1024 * 1024;        // 업로드 1건 최대 용량(원본 기준, 약 30MB)
var MAX_EVENT_ROWS = 3000;

var EVENT_HEADERS = [
  'id', 'ts', 'iso', 'team', 'teamName', 'dept', 'deptName',
  'code', 'kind', 'label', 'points', 'device', 'source'
];
var MEDIA_HEADERS = [
  'id', 'ts', 'iso', 'team', 'teamName', 'dept', 'deptName',
  'mission', 'memo', 'kind', 'mime', 'filename', 'size',
  'fileId', 'driveUrl', 'ackStatus', 'ackPoints', 'ackTs'
];

/* ══════════════════════════════════════════════════════════════════════════
   진입점
   ══════════════════════════════════════════════════════════════════════════ */
function doGet(e) {
  try {
    var p = (e && e.parameter) || {};
    if (String(p.pin || '') !== ADMIN_PIN) {
      return jsonOut_({ ok: false, error: 'unauthorized' });
    }
    var action = String(p.action || 'poll');

    if (action === 'events') {
      return jsonOut_({ ok: true, events: getEvents_() });
    }
    if (action === 'media') {
      return jsonOut_({ ok: true, media: getMedia_() });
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
      return jsonOut_({
        ok: true,
        ts: Date.now(),
        events: getEvents_(),
        media: getMedia_()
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
  var sheet = getSheet_(EVENTS_SHEET_NAME, EVENT_HEADERS);
  var rec = {
    id: id,
    ts: ts,
    iso: text_(body.iso || new Date(ts).toISOString()),
    team: text_(team),
    teamName: text_(body.teamName || ''),
    dept: text_(body.dept || ''),
    deptName: text_(body.deptName || ''),
    code: text_(body.code || ''),
    kind: text_(body.kind || ''),
    label: text_(body.label || ''),
    points: toNumber_(body.points, 0),
    device: text_(body.device || ''),
    source: text_(body.source || 'participant')
  };

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    sheet.appendRow(EVENT_HEADERS.map(function (h) { return rec[h]; }));
  } finally {
    lock.releaseLock();
  }
  return jsonOut_({ ok: true, id: id, ts: ts });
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
   읽기 헬퍼
   ══════════════════════════════════════════════════════════════════════════ */
function getEvents_() {
  var sheet = getSheet_(EVENTS_SHEET_NAME, EVENT_HEADERS);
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
    out.push(obj);
  }
  out.sort(function (a, b) { return a.ts - b.ts; });
  return out;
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

function getMediaFolder_() {
  var it = DriveApp.getFoldersByName(MEDIA_FOLDER_NAME);
  while (it.hasNext()) {
    var f = it.next();
    if (!f.isTrashed()) return f;
  }
  return DriveApp.createFolder(MEDIA_FOLDER_NAME);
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
  if (m.indexOf('quicktime') >= 0) return 'mov';
  if (m.indexOf('webm') >= 0) return 'webm';
  if (m.indexOf('3gp') >= 0) return '3gp';
  if (m.indexOf('mp4') >= 0) return 'mp4';
  return kind === 'video' ? 'mp4' : 'jpg';
}
