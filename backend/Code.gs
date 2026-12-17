// ============================================================================
// BACKEND CHMUROWY KGP v6
//  - konta użytkowników: login + hasło (hasła solone i wielokrotnie haszowane), sesje z terminem ważności
//  - KGP_TOKEN (Script Properties) = kod ekipy, potrzebny tylko do założenia konta
//  - każdy edytuje swój dziennik; administrator (pierwsze konto) – wszystko
//  - synchronizacja różnicowa (delta) po numerze rewizji serwera
//  - zdjęcia jako osobne pliki na Dysku (w bazie JSON tylko metadane)
//  - scalanie sekcjami rekordu (core / plan / workout) + tombstony
//  - codzienne kopie zapasowe z datą w nazwie + kopia przed każdym nadpisaniem
//  - uszkodzony plik bazy NIGDY nie jest traktowany jak pusta baza
// ============================================================================
const APP_ID = 'KoronaGorPolskich_Tracker_Atlas';
const DB_VERSION = 6;                         // v6: ślady GPX w osobnych plikach na Dysku
const API_VERSION = 7;
const TRACK_FOLDER = 'KGP_Tracker_Tracks';
const DB_FILENAME = 'KGP_Tracker_Cloud_Database.json';
const BACKUP_PREFIX = 'KGP_Tracker_Cloud_Database.backup-';
const PHOTO_FOLDER = 'KGP_Tracker_Photos';
const MAX_PHOTO_CHARS = 1500000;               // ~1,1 MB zdjęcia (base64)
const MAX_ITEM_CHARS = 400000;                 // limit pojedynczego rekordu / użytkownika
const TOMBSTONE_TTL_MS = 90 * 24 * 3600 * 1000; // tombstony starsze niż 90 dni są usuwane
const FUTURE_SKEW_MS = 5 * 60 * 1000;           // znaczniki czasu z przyszłości (>5 min) są ucinane do "teraz"
const KEEP_DAILY_BACKUPS = 14;
const KEEP_REPLACE_BACKUPS = 10;
const SESSION_TTL_MS = 60 * 24 * 3600 * 1000;  // sesja ważna 60 dni
const PW_ITER = 600;                            // liczba rund haszowania hasła
const MAX_FAILS = 5;                            // po 5 błędnych hasłach…
const LOCK_MS = 15 * 60 * 1000;                 // …blokada logowania na 15 minut

// ----------------------------------------------------------------------------
// Pomocnicze
// ----------------------------------------------------------------------------
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function fail_(msg, code) {
  const e = new Error(msg);
  e.code = code || 'ERR';
  return e;
}
function ts_(v) {
  if (!v) return 0;
  const t = Date.parse(v);
  return isNaN(t) ? 0 : t;
}
function itemTs_(it) {
  return ts_(it && it.updatedAt) || ts_(it && it.createdAt);
}
function clampIso_(v, nowMs) {
  const t = ts_(v);
  if (!t) return v ? String(v) : '';
  return t > nowMs + FUTURE_SKEW_MS ? new Date(nowMs).toISOString() : String(v);
}
function maxIso_(a, b) {
  return ts_(a) >= ts_(b) ? (a || '') : (b || '');
}
function stable_(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v === undefined ? null : v);
  if (Array.isArray(v)) return '[' + v.map(stable_).join(',') + ']';
  return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + stable_(v[k]); }).join(',') + '}';
}
function strip_(it) {
  const c = {};
  Object.keys(it).forEach(function (k) { if (k !== 'srvRev') c[k] = it[k]; });
  return c;
}
function safeEq_(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
function checkTeamCode_(t) {
  const s = PropertiesService.getScriptProperties().getProperty('KGP_TOKEN');
  if (!s) throw fail_('Serwer nie jest skonfigurowany: ustaw właściwość KGP_TOKEN (kod ekipy) w Script Properties.', 'NOCONFIG');
  if (typeof t !== 'string' || !safeEq_(t.trim(), s)) throw fail_('Nieprawidłowy kod ekipy.', 'TEAMCODE');
}
function emptyDb_() {
  return { app: APP_ID, version: DB_VERSION, rev: 0, updatedAt: new Date().toISOString(), users: [], records: [], photos: [], deletedIds: {}, accounts: [] };
}

// ----------------------------------------------------------------------------
// Plik bazy
// ----------------------------------------------------------------------------
function getDbFile_() {
  const files = DriveApp.getFilesByName(DB_FILENAME);
  if (files.hasNext()) return files.next();
  return DriveApp.createFile(DB_FILENAME, JSON.stringify(emptyDb_()), MimeType.PLAIN_TEXT);
}
function readDb_(file) {
  const raw = file.getBlob().getDataAsString();
  if (!raw || !raw.trim()) {
    throw fail_('Plik bazy jest pusty – przerywam, aby niczego nie nadpisać. Przywróć kopię z Dysku (' + BACKUP_PREFIX + '...).', 'CORRUPT');
  }
  let p;
  try { p = JSON.parse(raw); } catch (e) {
    throw fail_('Plik bazy jest uszkodzony (nie da się odczytać JSON) – przerywam zapis. Przywróć kopię z Dysku (' + BACKUP_PREFIX + '...).', 'CORRUPT');
  }
  if (!p || typeof p !== 'object' || !Array.isArray(p.users) || !Array.isArray(p.records)) {
    throw fail_('Plik bazy ma nieprawidłową strukturę – przerywam zapis.', 'CORRUPT');
  }
  const db = {
    app: APP_ID,
    version: Number(p.version) || 3,
    rev: Number(p.rev) || 0,
    updatedAt: p.updatedAt || new Date().toISOString(),
    users: p.users,
    records: p.records,
    photos: Array.isArray(p.photos) ? p.photos : [],
    deletedIds: (p.deletedIds && typeof p.deletedIds === 'object') ? p.deletedIds : {},
    accounts: Array.isArray(p.accounts) ? p.accounts : []
  };
  if (db.version < 4) {
    migrateToV4_(db, raw);
    writeDb_(file, db);
  }
  if (db.version < 5) {                    // v4 -> v5: dochodzą tylko konta
    db.version = 5;
    writeDb_(file, db);
  }
  if (db.version < 6) {                    // v5 -> v6: ślady GPX przenoszone do osobnych plików
    createBackupIfMissing_(BACKUP_PREFIX + 'premigration-v5.json', raw);
    db.records.forEach(function (r) {
      const w = r && r.workout;
      if (!w || typeof w !== 'object') return;
      const pts = Array.isArray(w.trackPoints) ? w.trackPoints : [];
      delete w.trackPoints;
      if (pts.length >= 2) {
        w.trackHash = trackHashOf_(pts);
        w.trackFile = storeTrack_(r.key, w.trackHash, pts);
      }
    });
    db.version = 6;
    writeDb_(file, db);
  }
  return { db: db, raw: raw };
}
function writeDb_(file, db) {
  file.setContent(JSON.stringify(db));
}

// ----------------------------------------------------------------------------
// Migracja v3 -> v4 (zdjęcia inline -> pliki; zrzuty z Fitness -> zdjęcia)
// ----------------------------------------------------------------------------
function migrateToV4_(db, raw) {
  createBackupIfMissing_(BACKUP_PREFIX + 'premigration-v3.json', raw);
  const nowIso = new Date().toISOString();
  const photos = [];
  db.photos.forEach(function (p) {
    if (!p || !p.id) return;
    const meta = {};
    Object.keys(p).forEach(function (k) { if (k !== 'dataUrl' && k !== 'srvRev') meta[k] = p[k]; });
    meta.kind = meta.kind || 'gallery';
    meta.fileId = ''; meta.size = 0;
    if (p.dataUrl) {
      const r = storePhotoBlob_(p.id, String(p.dataUrl), '');
      meta.fileId = r.fileId; meta.size = r.size;
    }
    photos.push(meta);
  });
  db.records.forEach(function (r) {
    if (!r || !r.key) return;
    const base = r.updatedAt || nowIso;
    r.coreAt = r.coreAt || base; r.planAt = r.planAt || base; r.workoutAt = r.workoutAt || base;
    if (r.workout && r.workout.screenshotDataUrl) {
      const id = 'phfit_' + r.key;
      if (!photos.some(function (x) { return x.id === id; })) {
        const b = storePhotoBlob_(id, String(r.workout.screenshotDataUrl), '');
        photos.push({ id: id, userId: r.userId, peakId: r.peakId, kind: 'fitness', caption: 'Zrzut z Fitness', createdAt: base, updatedAt: base, fileId: b.fileId, size: b.size });
      }
      r.workout.screenshotPhotoId = id;
    }
    if (r.workout) delete r.workout.screenshotDataUrl;
  });
  db.photos = photos;
  db.version = 4;
  db.rev = Math.max(1, db.rev + 1);
  db.users.forEach(function (u) { u.srvRev = db.rev; });
  db.records.forEach(function (r) { r.srvRev = db.rev; });
  db.photos.forEach(function (p) { p.srvRev = db.rev; });
}

// ----------------------------------------------------------------------------
// Zdjęcia jako pliki
// ----------------------------------------------------------------------------
function getPhotoFolder_() {
  const it = DriveApp.getFoldersByName(PHOTO_FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(PHOTO_FOLDER);
}
function storePhotoBlob_(id, dataUrl, existingFileId) {
  if (existingFileId) {
    try {
      DriveApp.getFileById(existingFileId).setContent(dataUrl);
      return { fileId: existingFileId, size: dataUrl.length };
    } catch (e) { /* plik zniknął – utworzymy nowy */ }
  }
  const folder = getPhotoFolder_();
  const name = 'KGP_photo_' + id + '.txt';
  const same = folder.getFilesByName(name);          // idempotencja: ponowna migracja nie tworzy duplikatów
  if (same.hasNext()) {
    const ex = same.next();
    ex.setContent(dataUrl);
    return { fileId: ex.getId(), size: dataUrl.length };
  }
  const f = folder.createFile(name, dataUrl, MimeType.PLAIN_TEXT);
  return { fileId: f.getId(), size: dataUrl.length };
}
// ----------------------------------------------------------------------------
// Ślady GPX jako pliki (baza trzyma tylko odnośnik i skrót śladu)
// ----------------------------------------------------------------------------
function getTrackFolder_() {
  const it = DriveApp.getFoldersByName(TRACK_FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(TRACK_FOLDER);
}
function trackHashOf_(pts) { return sha_(JSON.stringify(pts)).slice(0, 24); }
function storeTrack_(key, hash, pts) {
  const folder = getTrackFolder_();
  const name = 'KGP_track_' + key + '_' + hash + '.json';
  const same = folder.getFilesByName(name);                // idempotencja (np. przerwana migracja)
  if (same.hasNext()) return same.next().getId();
  return folder.createFile(name, JSON.stringify(pts), MimeType.PLAIN_TEXT).getId();
}
function readTrack_(fileId) {
  try {
    const v = JSON.parse(DriveApp.getFileById(fileId).getBlob().getDataAsString());
    return Array.isArray(v) ? v : [];
  } catch (e) { return []; }
}
// Ślad z przychodzącego rekordu -> skrót + pamięć podręczna; plik dopisujemy po scaleniu
function detachTracks_(records, pending, db) {
  const known = {};
  db.records.forEach(function (r) {
    const w = r.workout;
    if (w && w.trackHash && w.trackFile) known[r.key + '|' + w.trackHash] = w.trackFile;
  });
  records.forEach(function (r) {
    const w = r.workout;
    if (!w || typeof w !== 'object') return;
    delete w.trackFile;                                    // odnośników do plików nie przyjmujemy od klienta
    delete w.trackHash;
    const pts = Array.isArray(w.trackPoints) ? w.trackPoints : [];
    delete w.trackPoints;
    if (pts.length < 2) return;
    w.trackHash = trackHashOf_(pts);
    if (known[r.key + '|' + w.trackHash]) w.trackFile = known[r.key + '|' + w.trackHash];
    else pending[r.key + '|' + w.trackHash] = pts;
  });
}
function persistTracks_(records, pending) {
  records.forEach(function (r) {
    const w = r.workout;
    if (!w || !w.trackHash || w.trackFile) return;
    const pts = pending[r.key + '|' + w.trackHash];
    if (pts) w.trackFile = storeTrack_(r.key, w.trackHash, pts);
  });
}
function trackFiles_(records) {
  const out = {};
  records.forEach(function (r) { if (r.workout && r.workout.trackFile) out[r.workout.trackFile] = true; });
  return out;
}
function trashUnusedTracks_(before, records) {
  const now = trackFiles_(records);
  Object.keys(before).forEach(function (id) { if (!now[id]) trashFile_(id); });
}
function hydrateRecord_(r) {
  const c = JSON.parse(JSON.stringify(r));
  const w = c.workout;
  if (w && typeof w === 'object') {
    w.trackPoints = w.trackFile ? readTrack_(w.trackFile) : (Array.isArray(w.trackPoints) ? w.trackPoints : []);
    delete w.trackFile;
    delete w.trackHash;
  }
  return c;
}

function trashFile_(fileId) {
  if (!fileId) return;
  try { DriveApp.getFileById(fileId).setTrashed(true); } catch (e) { /* ignoruj */ }
}

// ----------------------------------------------------------------------------
// Kopie zapasowe
// ----------------------------------------------------------------------------
function todayStr_() {
  let tz = 'Europe/Warsaw';
  try { tz = Session.getScriptTimeZone() || tz; } catch (e) { /* ignoruj */ }
  return Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
}
function createBackupIfMissing_(name, content) {
  if (!content || content.length < 50) return false;
  if (DriveApp.getFilesByName(name).hasNext()) return false;
  DriveApp.createFile(name, content, MimeType.PLAIN_TEXT);
  return true;
}
function pruneBackups_() {
  const it = DriveApp.searchFiles("title contains '" + BACKUP_PREFIX + "' and trashed = false");
  const daily = [], other = [];
  while (it.hasNext()) {
    const f = it.next();
    const n = f.getName();
    if (n.indexOf('premigration') >= 0) continue;
    if (/backup-\d{4}-\d{2}-\d{2}\.json$/.test(n)) daily.push(f); else other.push(f);
  }
  const byNameDesc = function (a, b) { return a.getName() < b.getName() ? 1 : -1; };
  daily.sort(byNameDesc).slice(KEEP_DAILY_BACKUPS).forEach(function (f) { f.setTrashed(true); });
  other.sort(byNameDesc).slice(KEEP_REPLACE_BACKUPS).forEach(function (f) { f.setTrashed(true); });
}
function ensureDailyBackup_(raw) {
  if (createBackupIfMissing_(BACKUP_PREFIX + todayStr_() + '.json', raw)) pruneBackups_();
}

// ----------------------------------------------------------------------------
// Scalanie
// ----------------------------------------------------------------------------
function secTs_(r, sec) {
  const v = r[sec + 'At'];
  return v ? ts_(v) : ts_(r.updatedAt); // "1970-01-01..." = sekcja nigdy nie edytowana (czas 0)
}
function normRecord_(r) {
  return {
    key: r.key, userId: r.userId, peakId: r.peakId,
    completed: !!r.completed,
    completedDate: r.completedDate || '',
    companions: r.companions || [],
    autoFrom: r.autoFrom || '',
    coreAt: r.coreAt || r.updatedAt || '',
    plan: r.plan || {},
    planAt: r.planAt || r.updatedAt || '',
    workout: r.workout || {},
    workoutAt: r.workoutAt || r.updatedAt || '',
    updatedAt: r.updatedAt || '',
    srvRev: r.srvRev
  };
}
// a = wersja na serwerze (lub null), b = przychodząca. Każda sekcja (core/plan/workout) wygrywa osobno.
function mergeRecord_(a, b) {
  if (!a) return normRecord_(b);
  if (!b) return a;
  a = normRecord_(a);
  b = normRecord_(b);
  const core = secTs_(b, 'core') >= secTs_(a, 'core') ? b : a;
  const plan = secTs_(b, 'plan') >= secTs_(a, 'plan') ? b : a;
  const wk = secTs_(b, 'workout') >= secTs_(a, 'workout') ? b : a;
  return {
    key: a.key, userId: a.userId || b.userId, peakId: a.peakId || b.peakId,
    completed: core.completed, completedDate: core.completedDate, companions: core.companions, autoFrom: core.autoFrom, coreAt: core.coreAt,
    plan: plan.plan, planAt: plan.planAt,
    workout: wk.workout, workoutAt: wk.workoutAt,
    updatedAt: maxIso_(a.updatedAt, b.updatedAt),
    srvRev: a.srvRev
  };
}
function newerWins_(a, b) {
  if (!a) return b;
  return itemTs_(b) >= itemTs_(a) ? b : a;
}
function mergePhoto_(a, b) {
  const out = {};
  const w = (!a || itemTs_(b) >= itemTs_(a)) ? b : a;
  Object.keys(w).forEach(function (k) { out[k] = w[k]; });
  out.fileId = a ? (a.fileId || '') : '';
  out.size = a ? (a.size || 0) : 0;
  return out;
}
// existing: tablica z serwera, incoming: tablica od klienta
function mergeColl_(existing, incoming, keyField, deleted, mergeFn, newRev) {
  const map = {};
  existing.forEach(function (it) { map[it[keyField]] = it; });
  incoming.forEach(function (inc) {
    const k = inc[keyField];
    const incT = itemTs_(inc);
    if (deleted[k]) {
      if (ts_(deleted[k]) >= incT) return;
      delete deleted[k]; // nowszy wpis "wskrzesza" element
    }
    const ex = map[k];
    if (!ex) {
      const first = mergeFn(null, inc);
      first.srvRev = newRev;
      map[k] = first;
      return;
    }
    const merged = mergeFn(ex, inc);
    merged.srvRev = ex.srvRev;
    if (stable_(strip_(merged)) !== stable_(strip_(ex))) merged.srvRev = newRev;
    map[k] = merged;
  });
  return Object.keys(map).map(function (k) { return map[k]; });
}

function cleanItem_(it, nowMs) {
  const c = {};
  Object.keys(it).forEach(function (k) { c[k] = it[k]; });
  delete c.srvRev;
  ['updatedAt', 'createdAt', 'coreAt', 'planAt', 'workoutAt'].forEach(function (f) {
    if (c[f]) c[f] = clampIso_(c[f], nowMs);
  });
  return c;
}
function sanitizeList_(arr, keyField, nowMs, extraCheck) {
  const out = [];
  (Array.isArray(arr) ? arr : []).forEach(function (it) {
    if (!it || typeof it !== 'object' || typeof it[keyField] !== 'string' || !it[keyField]) return;
    if (JSON.stringify(it).length > MAX_ITEM_CHARS) throw fail_('Element "' + it[keyField] + '" jest za duży.', 'TOOBIG');
    const c = cleanItem_(it, nowMs);
    if (extraCheck && !extraCheck(c)) return;
    out.push(c);
  });
  return out;
}
function sanitizeIncoming_(req, nowMs) {
  const users = sanitizeList_(req.users, 'id', nowMs);
  const records = sanitizeList_(req.records, 'key', nowMs, function (r) {
    if (r.workout) delete r.workout.screenshotDataUrl; // zrzuty żyją teraz w zdjęciach
    return typeof r.userId === 'string';
  });
  const photos = sanitizeList_(req.photos, 'id', nowMs, function (p) {
    delete p.dataUrl; delete p.fileId; delete p.size; // blob wysyła się osobno (putPhoto)
    return typeof p.userId === 'string';
  });
  const deletedIds = {};
  if (req.deletedIds && typeof req.deletedIds === 'object') {
    Object.keys(req.deletedIds).forEach(function (k) {
      const v = clampIso_(req.deletedIds[k], nowMs);
      if (v) deletedIds[k] = v;
    });
  }
  return { users: users, records: records, photos: photos, deletedIds: deletedIds };
}
function dbCore_(db) {
  return { users: db.users, records: db.records, photos: db.photos, deletedIds: db.deletedIds };
}
function sinceList_(arr, since) {
  return arr.filter(function (x) { return (x.srvRev || 0) > since; });
}
function buildResponse_(db, since, extra) {
  let s = Number(since) || 0;
  let reset = false;
  if (s > db.rev) { s = 0; reset = true; } // serwer cofnięty z kopii – wyślij wszystko
  const res = {
    ok: true,
    rev: db.rev,
    reset: reset,
    users: sinceList_(db.users, s),
    records: sinceList_(db.records, s).map(hydrateRecord_),
    photos: sinceList_(db.photos, s),
    deletedIds: db.deletedIds,
    needPhotos: db.photos.filter(function (p) { return !p.fileId; }).map(function (p) { return p.id; }),
    counts: { users: db.users.length, records: db.records.length, photos: db.photos.length },
    serverTime: new Date().toISOString(),
    api: API_VERSION
  };
  if (extra) Object.keys(extra).forEach(function (k) { res[k] = extra[k]; });
  return res;
}
function pruneTombstones_(deleted, nowMs) {
  Object.keys(deleted).forEach(function (k) {
    if (nowMs - ts_(deleted[k]) > TOMBSTONE_TTL_MS) delete deleted[k];
  });
}
function applyTombstones_(db) {
  const del = db.deletedIds;
  const keep = function (it, key) {
    const d = del[it[key]];
    return !(d && ts_(d) >= itemTs_(it));
  };
  db.users = db.users.filter(function (u) { return keep(u, 'id'); });
  db.records = db.records.filter(function (r) { return keep(r, 'key'); });
  db.photos = db.photos.filter(function (p) {
    const ok = keep(p, 'id');
    if (!ok) trashFile_(p.fileId);
    return ok;
  });
}
function dropOrphans_(db) {
  const valid = {};
  db.users.forEach(function (u) { valid[u.id] = true; });
  db.records = db.records.filter(function (r) { return valid[r.userId]; });
  db.photos = db.photos.filter(function (p) {
    if (valid[p.userId]) return true;
    trashFile_(p.fileId);
    return false;
  });
}

// ----------------------------------------------------------------------------
// Konta i sesje
// ----------------------------------------------------------------------------
function props_() { return PropertiesService.getScriptProperties(); }
function bytes_(str) { return Utilities.newBlob(String(str)).getBytes(); }
function sha_(str) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(str))); }
function hashPw_(password, salt, iter) {
  const key = bytes_(password);
  let h = Utilities.computeHmacSha256Signature(bytes_(salt), key);
  for (let i = 1; i < iter; i++) h = Utilities.computeHmacSha256Signature(h, key);
  return Utilities.base64Encode(h);
}
function normLogin_(l) { return String(l || '').trim().toLowerCase(); }
function validLogin_(l) {
  if (!/^[a-z0-9._-]{3,30}$/.test(l)) throw fail_('Login: 3–30 znaków, tylko małe litery bez polskich znaków, cyfry, kropka, myślnik lub podkreślenie.', 'BADLOGIN');
}
function validPassword_(p) {
  if (typeof p !== 'string' || p.length < 8 || p.length > 200) throw fail_('Hasło musi mieć co najmniej 8 znaków.', 'BADPASS');
}
function publicAccount_(a) { return { login: a.login, userId: a.userId, role: a.role }; }
function newSession_(acc) {
  const token = Utilities.getUuid() + '.' + Utilities.getUuid();
  props_().setProperty('S_' + sha_(token), JSON.stringify({ aid: acc.id, exp: Date.now() + SESSION_TTL_MS }));
  return token;
}
function pruneSessions_() {
  const all = props_().getProperties();
  const now = Date.now();
  Object.keys(all).forEach(function (k) {
    if (k.indexOf('S_') !== 0) return;
    try { if (JSON.parse(all[k]).exp < now) props_().deleteProperty(k); } catch (e) { props_().deleteProperty(k); }
  });
}
function dropSessionsOf_(aid) {
  const all = props_().getProperties();
  Object.keys(all).forEach(function (k) {
    if (k.indexOf('S_') !== 0) return;
    try { if (JSON.parse(all[k]).aid === aid) props_().deleteProperty(k); } catch (e) { /* ignoruj */ }
  });
}
// Zwraca kontekst zalogowanego użytkownika albo rzuca SESSION
function authCtx_(req, db) {
  const t = req && req.session;
  if (typeof t !== 'string' || t.length < 20) throw fail_('Zaloguj się, aby kontynuować.', 'SESSION');
  const raw = props_().getProperty('S_' + sha_(t));
  if (!raw) throw fail_('Sesja wygasła – zaloguj się ponownie.', 'SESSION');
  let s;
  try { s = JSON.parse(raw); } catch (e) { throw fail_('Sesja wygasła – zaloguj się ponownie.', 'SESSION'); }
  if (!s || s.exp < Date.now()) { props_().deleteProperty('S_' + sha_(t)); throw fail_('Sesja wygasła – zaloguj się ponownie.', 'SESSION'); }
  const acc = db.accounts.filter(function (a) { return a.id === s.aid; })[0];
  if (!acc) throw fail_('Konto nie istnieje – zaloguj się ponownie.', 'SESSION');
  const claimed = {};
  db.accounts.forEach(function (a) { claimed[a.userId] = a.id; });
  const admin = acc.role === 'admin';
  return {
    acc: acc, me: acc.userId, admin: admin, claimed: claimed,
    canEdit: function (uid) { return admin || uid === acc.userId || !claimed[uid]; }
  };
}
function failKey_(login) { return 'F_' + sha_(login); }
function checkLock_(login) {
  const raw = props_().getProperty(failKey_(login));
  if (!raw) return;
  const f = JSON.parse(raw);
  if (f.until && f.until > Date.now()) {
    const min = Math.ceil((f.until - Date.now()) / 60000);
    throw fail_('Zbyt wiele nieudanych prób. Spróbuj ponownie za ' + min + ' min.', 'LOCKED');
  }
}
function noteFail_(login) {
  const k = failKey_(login);
  let f = {};
  try { f = JSON.parse(props_().getProperty(k) || '{}'); } catch (e) { f = {}; }
  if (f.until && f.until <= Date.now()) f = {};
  f.n = (f.n || 0) + 1;
  if (f.n >= MAX_FAILS) { f.until = Date.now() + LOCK_MS; f.n = 0; }
  props_().setProperty(k, JSON.stringify(f));
}

function actionListDiaries_(req) {
  checkTeamCode_(req.teamCode);
  const db = readDb_(getDbFile_()).db;
  const claimed = {};
  db.accounts.forEach(function (a) { claimed[a.userId] = true; });
  return { ok: true, diaries: db.users.map(function (u) { return { id: u.id, name: u.name, claimed: !!claimed[u.id] }; }) };
}

function actionRegister_(req) {
  checkTeamCode_(req.teamCode);
  const login = normLogin_(req.login);
  validLogin_(login);
  validPassword_(req.password);
  const file = getDbFile_();
  const rd = readDb_(file);
  const db = rd.db;
  if (db.accounts.some(function (a) { return a.login === login; })) throw fail_('Ten login jest już zajęty.', 'TAKEN');
  const nowIso = new Date().toISOString();
  let userId = '';
  if (req.claimUserId) {
    const u = db.users.filter(function (x) { return x.id === req.claimUserId; })[0];
    if (!u) throw fail_('Wybrany dziennik nie istnieje.', 'BADREQ');
    if (db.accounts.some(function (a) { return a.userId === u.id; })) throw fail_('Ten dziennik ma już właściciela.', 'TAKEN');
    userId = u.id;
  } else {
    const name = String(req.name || '').trim().slice(0, 40);
    if (!name) throw fail_('Podaj imię lub pseudonim.', 'BADREQ');
    const color = /^#[0-9a-f]{6}$/i.test(String(req.color || '')) ? req.color : '#10b981';
    userId = 'user_' + Utilities.getUuid().replace(/-/g, '').slice(0, 12);
    db.rev = db.rev + 1;
    db.users.push({ id: userId, name: name, color: color, createdAt: nowIso, updatedAt: nowIso, srvRev: db.rev });
  }
  const salt = Utilities.getUuid();
  const acc = { id: 'acc_' + Utilities.getUuid().replace(/-/g, '').slice(0, 12), login: login, userId: userId,
    role: db.accounts.length === 0 ? 'admin' : 'member', salt: salt, iter: PW_ITER, hash: hashPw_(req.password, salt, PW_ITER), createdAt: nowIso };
  ensureDailyBackup_(rd.raw);
  db.accounts.push(acc);
  db.updatedAt = nowIso;
  writeDb_(file, db);
  return { ok: true, session: newSession_(acc), account: publicAccount_(acc) };
}

function actionLogin_(req) {
  const login = normLogin_(req.login);
  checkLock_(login);
  const db = readDb_(getDbFile_()).db;
  const acc = db.accounts.filter(function (a) { return a.login === login; })[0];
  const ok = acc && typeof req.password === 'string' && safeEq_(hashPw_(req.password, acc.salt, acc.iter || PW_ITER), acc.hash);
  if (!ok) { noteFail_(login); throw fail_('Nieprawidłowy login lub hasło.', 'BADCRED'); }
  props_().deleteProperty(failKey_(login));
  pruneSessions_();
  return { ok: true, session: newSession_(acc), account: publicAccount_(acc) };
}

function actionLogout_(req) {
  if (typeof req.session === 'string') props_().deleteProperty('S_' + sha_(req.session));
  return { ok: true };
}

function actionMe_(req) {
  const db = readDb_(getDbFile_()).db;
  const ctx = authCtx_(req, db);
  return { ok: true, account: publicAccount_(ctx.acc) };
}

function actionChangePassword_(req) {
  const file = getDbFile_();
  const db = readDb_(file).db;
  const ctx = authCtx_(req, db);
  const acc = ctx.acc;
  if (!safeEq_(hashPw_(String(req.oldPassword || ''), acc.salt, acc.iter || PW_ITER), acc.hash)) throw fail_('Obecne hasło jest nieprawidłowe.', 'BADCRED');
  validPassword_(req.newPassword);
  acc.salt = Utilities.getUuid(); acc.iter = PW_ITER; acc.hash = hashPw_(req.newPassword, acc.salt, PW_ITER);
  writeDb_(file, db);
  dropSessionsOf_(acc.id);
  return { ok: true, session: newSession_(acc) };
}

function actionResetPassword_(req) {
  const file = getDbFile_();
  const db = readDb_(file).db;
  const ctx = authCtx_(req, db);
  if (!ctx.admin) throw fail_('Tylko administrator może resetować hasła.', 'FORBIDDEN');
  const acc = db.accounts.filter(function (a) { return a.userId === req.userId; })[0];
  if (!acc) throw fail_('Ten dziennik nie ma konta.', 'BADREQ');
  validPassword_(req.newPassword);
  acc.salt = Utilities.getUuid(); acc.iter = PW_ITER; acc.hash = hashPw_(req.newPassword, acc.salt, PW_ITER);
  writeDb_(file, db);
  dropSessionsOf_(acc.id);
  props_().deleteProperty(failKey_(acc.login));
  return { ok: true, login: acc.login };
}

// Obiekt bez pustych pól ('' / null / [] ) – żeby pusty plan z aplikacji był równy brakowi planu
function compact_(o) {
  const out = {};
  Object.keys(o || {}).forEach(function (k) {
    const v = o[k];
    if (v === '' || v === null || v === undefined || (Array.isArray(v) && v.length === 0)) return;
    out[k] = v;
  });
  return out;
}
// Czy zmiana cudzego rekordu to wyłącznie „wspólne zdobycie” (towarzysz zaznaczył mnie lub odznaczył)?
function companionOnly_(ex, merged, me) {
  const base = ex ? normRecord_(ex) : normRecord_({ key: merged.key, userId: merged.userId, peakId: merged.peakId });
  if (stable_(compact_(base.plan)) !== stable_(compact_(merged.plan)) || stable_(compact_(base.workout)) !== stable_(compact_(merged.workout))) return false;
  const a = {}, b = {};
  base.companions.forEach(function (x) { a[x] = true; });
  merged.companions.forEach(function (x) { b[x] = true; });
  const diff = Object.keys(a).filter(function (x) { return !b[x]; }).concat(Object.keys(b).filter(function (x) { return !a[x]; }));
  if (diff.some(function (x) { return x !== me; })) return false;
  if (base.autoFrom !== merged.autoFrom && [base.autoFrom, merged.autoFrom].some(function (x) { return x && x !== me; })) return false;
  const doneChanged = base.completed !== merged.completed || base.completedDate !== merged.completedDate;
  if (doneChanged && merged.autoFrom !== me && base.autoFrom !== me) return false;
  return true;
}
// Odfiltrowuje to, czego zalogowany użytkownik nie może zmienić; zwraca listę odrzuconych kluczy
function authorizeIncoming_(inc, db, ctx) {
  const rejected = [];
  const users = {}, recs = {}, photos = {};
  db.users.forEach(function (u) { users[u.id] = u; });
  db.records.forEach(function (r) { recs[r.key] = r; });
  db.photos.forEach(function (p) { photos[p.id] = p; });
  inc.users = inc.users.filter(function (u) { const ok = ctx.canEdit(u.id); if (!ok) rejected.push({ kind: 'u', key: u.id }); return ok; });
  inc.records = inc.records.filter(function (r) {
    if (r.key !== r.userId + '__' + r.peakId) { rejected.push({ kind: 'r', key: r.key }); return false; }
    if (ctx.canEdit(r.userId)) return true;
    const ex = recs[r.key];
    const ok = companionOnly_(ex, mergeRecord_(ex ? JSON.parse(JSON.stringify(ex)) : null, JSON.parse(JSON.stringify(r))), ctx.me);
    if (!ok) rejected.push({ kind: 'r', key: r.key });
    return ok;
  });
  inc.photos = inc.photos.filter(function (p) {
    const owner = photos[p.id] ? photos[p.id].userId : p.userId;
    const ok = ctx.canEdit(owner) && ctx.canEdit(p.userId);
    if (!ok) rejected.push({ kind: 'p', key: p.id });
    return ok;
  });
  Object.keys(inc.deletedIds).forEach(function (k) {
    let ok = true, kind = '';
    if (users[k]) { kind = 'u'; ok = ctx.canEdit(k) && k !== ctx.me && (!ctx.claimed[k] || ctx.admin); }
    else if (recs[k]) { kind = 'r'; ok = ctx.canEdit(recs[k].userId); }
    else if (photos[k]) { kind = 'p'; ok = ctx.canEdit(photos[k].userId); }
    if (!ok) { delete inc.deletedIds[k]; rejected.push({ kind: kind, key: k }); }
  });
  return rejected;
}
function rejectedPayload_(db, rejected) {
  const find = { u: function (k) { return db.users.filter(function (x) { return x.id === k; })[0]; },
    r: function (k) { return db.records.filter(function (x) { return x.key === k; })[0]; },
    p: function (k) { return db.photos.filter(function (x) { return x.id === k; })[0]; } };
  return rejected.map(function (x) {
    const it = (find[x.kind] && find[x.kind](x.key)) || null;
    return { kind: x.kind, key: x.key, item: it && x.kind === 'r' ? hydrateRecord_(it) : it };
  });
}

// Akcje
// ----------------------------------------------------------------------------
function actionSync_(req) {
  const file = getDbFile_();
  const rd = readDb_(file);
  const db = rd.db;
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const ctx = authCtx_(req, db);
  const inc = sanitizeIncoming_(req, nowMs);
  const pending = {};
  detachTracks_(inc.records, pending, db);
  const rejected = authorizeIncoming_(inc, db, ctx);
  const newRev = db.rev + 1;
  const before = stable_(dbCore_(db));
  const tracksBefore = trackFiles_(db.records);

  // 1) tombstony
  Object.keys(inc.deletedIds).forEach(function (k) {
    if (ts_(inc.deletedIds[k]) >= ts_(db.deletedIds[k])) db.deletedIds[k] = inc.deletedIds[k];
  });
  pruneTombstones_(db.deletedIds, nowMs);
  applyTombstones_(db);

  // 2) scalanie kolekcji
  db.users = mergeColl_(db.users, inc.users, 'id', db.deletedIds, newerWins_, newRev);
  db.records = mergeColl_(db.records, inc.records, 'key', db.deletedIds, mergeRecord_, newRev);
  db.photos = mergeColl_(db.photos, inc.photos, 'id', db.deletedIds, mergePhoto_, newRev);
  if (db.users.length === 0 && inc.users.length > 0) db.users = [inc.users[0]];
  dropOrphans_(db);
  // usunięty dziennik z kontem (tylko administrator) – usuń też konto
  const live = {};
  db.users.forEach(function (u) { live[u.id] = true; });
  db.accounts = db.accounts.filter(function (a) {
    if (live[a.userId]) return true;
    dropSessionsOf_(a.id);
    return false;
  });

  // 3) zapis tylko gdy coś się zmieniło
  if (stable_(dbCore_(db)) !== before) {
    persistTracks_(db.records, pending);
    trashUnusedTracks_(tracksBefore, db.records);
    ensureDailyBackup_(rd.raw);
    db.rev = newRev;
    db.updatedAt = nowIso;
    writeDb_(file, db);
  }
  return buildResponse_(db, req.sinceRev, { rejected: rejectedPayload_(db, rejected), me: publicAccount_(ctx.acc), claimed: db.accounts.map(function (a) { return a.userId; }) });
}

function actionReplaceAll_(req) {
  const file = getDbFile_();
  const rd = readDb_(file);
  const db = rd.db;
  const ctx = authCtx_(req, db);
  if (!ctx.admin) throw fail_('Tylko administrator może wczytać kopię dla całej ekipy.', 'FORBIDDEN');
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const inc = sanitizeIncoming_(req, nowMs);
  const pending = {};
  detachTracks_(inc.records, pending, db);
  if (inc.users.length === 0) throw fail_('Kopia musi zawierać co najmniej jednego użytkownika.', 'BADREQ');
  // dzienniki z kontami, których nie ma w kopii, zostają (inaczej konta straciłyby dziennik)
  const incIds = {};
  inc.users.forEach(function (u) { incIds[u.id] = true; });
  db.accounts.forEach(function (a) {
    if (incIds[a.userId]) return;
    const old = db.users.filter(function (u) { return u.id === a.userId; })[0];
    if (old) { const c = cleanItem_(old, nowMs); inc.users.push(c); incIds[c.id] = true; }
  });
  if (inc.users.length === 0) throw fail_('Kopia musi zawierać co najmniej jednego użytkownika.', 'BADREQ');
  createBackupIfMissing_(BACKUP_PREFIX + 'before-replace-' + nowIso.replace(/[:.]/g, '-') + '.json', rd.raw);
  pruneBackups_();
  const newRev = db.rev + 1;

  const oldPhotos = {};
  db.photos.forEach(function (p) { oldPhotos[p.id] = p; });
  const newPhotos = inc.photos.map(function (p) {
    const old = oldPhotos[p.id];
    p.fileId = old ? (old.fileId || '') : '';
    p.size = old ? (old.size || 0) : 0;
    p.srvRev = newRev;
    return p;
  });
  const keepIds = {};
  newPhotos.forEach(function (p) { keepIds[p.id] = true; });
  db.photos.forEach(function (p) { if (!keepIds[p.id]) trashFile_(p.fileId); });

  // elementy, które znikają, dostają tombstony (żeby inne urządzenia też je usunęły)
  const del = inc.deletedIds;
  const newKeys = {};
  inc.users.forEach(function (u) { newKeys[u.id] = true; });
  inc.records.forEach(function (r) { newKeys[r.key] = true; });
  newPhotos.forEach(function (p) { newKeys[p.id] = true; });
  db.users.forEach(function (u) { if (!newKeys[u.id]) del[u.id] = nowIso; });
  db.records.forEach(function (r) { if (!newKeys[r.key]) del[r.key] = nowIso; });
  db.photos.forEach(function (p) { if (!newKeys[p.id]) del[p.id] = nowIso; });
  Object.keys(newKeys).forEach(function (k) { delete del[k]; });
  pruneTombstones_(del, nowMs);

  inc.users.forEach(function (u) { u.srvRev = newRev; });
  inc.records.forEach(function (r) { r.srvRev = newRev; });
  const next = { app: APP_ID, version: DB_VERSION, rev: newRev, updatedAt: nowIso, users: inc.users, records: inc.records, photos: newPhotos, deletedIds: del, accounts: db.accounts };
  dropOrphans_(next);
  persistTracks_(next.records, pending);
  trashUnusedTracks_(trackFiles_(db.records), next.records);
  writeDb_(file, next);
  return buildResponse_(next, 0, { rejected: [], me: publicAccount_(ctx.acc), claimed: db.accounts.map(function (a) { return a.userId; }) });
}

function actionPutPhoto_(req) {
  const id = String(req.id || '');
  const du = String(req.dataUrl || '');
  if (!id) throw fail_('Brak id zdjęcia.', 'BADREQ');
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(du.slice(0, 40))) throw fail_('Nieprawidłowy format zdjęcia.', 'BADREQ');
  if (du.length > MAX_PHOTO_CHARS) throw fail_('Zdjęcie jest za duże (limit ok. 1 MB po kompresji).', 'TOOBIG');
  const file = getDbFile_();
  const rd = readDb_(file);
  const db = rd.db;
  const ctx = authCtx_(req, db);
  const p = db.photos.filter(function (x) { return x.id === id; })[0];
  if (!p) throw fail_('Nieznane zdjęcie – najpierw zsynchronizuj metadane.', 'NOPHOTO');
  if (!ctx.canEdit(p.userId)) throw fail_('Nie możesz zmieniać zdjęć w cudzym dzienniku.', 'FORBIDDEN');
  const r = storePhotoBlob_(id, du, p.fileId);
  p.fileId = r.fileId;
  p.size = r.size;
  db.rev = db.rev + 1;
  p.srvRev = db.rev;
  db.updatedAt = new Date().toISOString();
  writeDb_(file, db);
  return { ok: true, rev: db.rev };
}

function actionGetPhoto_(req) {
  const id = String(req.id || '');
  const rd = readDb_(getDbFile_());
  authCtx_(req, rd.db);
  const p = rd.db.photos.filter(function (x) { return x.id === id; })[0];
  if (!p || !p.fileId) throw fail_('Brak pliku zdjęcia na serwerze.', 'NOFILE');
  const data = DriveApp.getFileById(p.fileId).getBlob().getDataAsString();
  return { ok: true, id: id, dataUrl: data };
}

// ----------------------------------------------------------------------------
// Punkty wejścia
// ----------------------------------------------------------------------------
function doGet(e) {
  // Celowo nie zwraca żadnych danych – cała komunikacja idzie przez POST z sesją.
  return json_({ ok: true, app: APP_ID, version: DB_VERSION });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  let locked = false;
  try {
    const body = e && e.postData ? e.postData.contents : '';
    if (!body) throw fail_('Puste żądanie POST.', 'BADREQ');
    let req;
    try { req = JSON.parse(body); } catch (x) { throw fail_('Nieprawidłowy JSON żądania.', 'BADREQ'); }
    if (req.action === 'ping') return json_({ ok: true, app: APP_ID, version: DB_VERSION, api: API_VERSION });
    if (req.action === 'logout') return json_(actionLogout_(req));
    lock.waitLock(25000);
    locked = true;
    switch (req.action) {
      case 'listDiaries': return json_(actionListDiaries_(req));
      case 'register': return json_(actionRegister_(req));
      case 'login': return json_(actionLogin_(req));
      case 'me': return json_(actionMe_(req));
      case 'changePassword': return json_(actionChangePassword_(req));
      case 'resetPassword': return json_(actionResetPassword_(req));
      case 'sync': return json_(actionSync_(req));
      case 'replaceAll': return json_(actionReplaceAll_(req));
      case 'putPhoto': return json_(actionPutPhoto_(req));
      case 'getPhoto': return json_(actionGetPhoto_(req));
      default: throw fail_('Nieznana akcja – zaktualizuj aplikację (index.html) do wersji v5.', 'BADREQ');
    }
  } catch (err) {
    return json_({ ok: false, code: err.code || 'ERR', error: String(err && err.message ? err.message : err) });
  } finally {
    if (locked) { try { lock.releaseLock(); } catch (_) { /* ignoruj */ } }
  }
}
