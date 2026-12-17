// Podstawy: stan aplikacji, narzędzia, magazyn na urządzeniu, scalanie danych.
const APP_ID = 'KoronaGorPolskich_Tracker_Atlas';

const APP_VERSION = 4;

const PEAK_COUNT = KGP_PEAKS.length;

const PEAKS_SORTED_ASC = [...KGP_PEAKS].sort((a, b) => a.height - b.height);

const EPOCH = '1970-01-01T00:00:00.000Z';

const DB_NAME = 'KGP_Tracker_Atlas_DB';

const DB_VERSION = 2;

const PHOTO_MAX_CHARS = 1500000;

const DEFAULT_COLOR = '#10b981';

const CLOUD_URL_DEFAULT = 'https://script.google.com/macros/s/AKfycby542in8j0KBOmjUP4VlxHZ8DSy5RVt7AMFoH62NmC4uFwE8SYt7RSeizU-0GQuDK4A/exec';

let appState = {
  users: [], activeUserId: null, records: {}, photos: [], photoDataIds: new Set(),
  deletedIds: {}, dirty: {}, currentView: 'grid', currentFilter: 'all',
  activeModalPeakId: null, activeVariantIndex: 0,
  cloudUrl: '', session: '', account: null, claimed: new Set(), lastRev: 0, lastSyncAt: null
};

let leafletMap = null, leafletMarkersLayer = null;

const $ = (id) => document.getElementById(id);

const nowIso = () => new Date().toISOString();

const rand = (n = 5) => Math.random().toString(36).slice(2, 2 + n);

const clone = (o) => JSON.parse(JSON.stringify(o));

function escapeHtml(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function safeColor(c) {
  return (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)) ? c : DEFAULT_COLOR;
}

function inkOn(hex) {
  const h = safeColor(hex).slice(1);
  const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return L > 0.18 ? '#0f172a' : '#ffffff';
}

function localISODate(d = new Date()) {
  const x = new Date(d.getTime());
  x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
  return x.toISOString().slice(0, 10);
}

const todayLocalISO = () => localISODate(new Date());

function formatDatePL(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  return m ? `${m[3]}.${m[2]}.${m[1]}` : (iso || '');
}

const normSearch = (s) => String(s || '').toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const peakById = (id) => KGP_PEAKS.find(p => p.id === id);

const kgpUrl = (p) => `https://kgp.info.pl/wykaz-szczytow/${p.kgp}/`;

let toastTimer = null;

function showToast(msg) {
  const box = $('toastBox');
  box.textContent = msg;
  box.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.add('hidden'), 3600);
}

let db = null;

let memMode = false;

const STORES = ['users', 'records', 'photos', 'photoData', 'meta'];

const mem = Object.fromEntries(STORES.map(s => [s, new Map()]));

const KEYPATH = { users: 'id', records: 'key', photos: 'id', photoData: 'id', meta: 'key' };

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window) || !window.indexedDB) { reject(new Error('Brak obsługi IndexedDB')); return; }
    let req;
    try { req = indexedDB.open(DB_NAME, DB_VERSION); } catch (e) { reject(e); return; }
    req.onupgradeneeded = (e) => {
      const d = req.result, tx = req.transaction;
      if (!d.objectStoreNames.contains('users')) d.createObjectStore('users', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('records')) d.createObjectStore('records', { keyPath: 'key' });
      if (!d.objectStoreNames.contains('photos')) {
        const ps = d.createObjectStore('photos', { keyPath: 'id' });
        ps.createIndex('by_user_peak', ['userId', 'peakId'], { unique: false });
      }
      if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'key' });
      if (!d.objectStoreNames.contains('photoData')) d.createObjectStore('photoData', { keyPath: 'id' });
      if (e.oldVersion > 0 && e.oldVersion < 2) {

        const ps = tx.objectStore('photos'), pd = tx.objectStore('photoData');
        ps.openCursor().onsuccess = (ev) => {
          const c = ev.target.result;
          if (!c) return;
          const v = c.value;
          if (v.dataUrl) {
            pd.put({ id: v.id, dataUrl: v.dataUrl });
            const nv = { ...v, size: v.dataUrl.length, needsUpload: true, remote: false, kind: v.kind || 'gallery' };
            delete nv.dataUrl;
            c.update(nv);
          }
          c.continue();
        };
      }
    };
    req.onsuccess = () => { db = req.result; db.onversionchange = () => { try { db.close(); } catch (_) {  } const b = document.getElementById('storageBanner'); if (b) { b.textContent = 'Aplikacja została zaktualizowana w innej karcie – odśwież tę stronę.'; b.classList.remove('hidden'); } }; resolve(db); };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('Baza jest zablokowana przez inną kartę – zamknij pozostałe karty z aplikacją.'));
  });
}

const req2p = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

async function idbGetAll(s) {
  if (memMode) return [...mem[s].values()].map(v => ({ ...v }));
  return (await req2p(db.transaction(s, 'readonly').objectStore(s).getAll())) || [];
}

async function idbGet(s, k) {
  if (memMode) { const v = mem[s].get(k); return v ? { ...v } : undefined; }
  return req2p(db.transaction(s, 'readonly').objectStore(s).get(k));
}

async function idbGetAllKeys(s) {
  if (memMode) return [...mem[s].keys()];
  return req2p(db.transaction(s, 'readonly').objectStore(s).getAllKeys());
}

async function idbPut(s, v) {
  if (memMode) { mem[s].set(v[KEYPATH[s]], { ...v }); return v; }
  await req2p(db.transaction(s, 'readwrite').objectStore(s).put(v));
  return v;
}

async function idbDelete(s, k) {
  if (memMode) { mem[s].delete(k); return; }
  await req2p(db.transaction(s, 'readwrite').objectStore(s).delete(k));
}

async function idbClear(s) {
  if (memMode) { mem[s].clear(); return; }
  await req2p(db.transaction(s, 'readwrite').objectStore(s).clear());
}

async function idbBatch(stores, fn) {
  if (memMode) {
    const api = {
      get: async (s, k) => { const v = mem[s].get(k); return v ? { ...v } : undefined; },
      getAll: async (s) => [...mem[s].values()].map(v => ({ ...v })),
      put: async (s, v) => { mem[s].set(v[KEYPATH[s]], { ...v }); },
      del: async (s, k) => { mem[s].delete(k); },
      clear: async (s) => { mem[s].clear(); }
    };
    return fn(api);
  }
  const tx = db.transaction(stores, 'readwrite');
  const done = new Promise((res, rej) => {
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
    tx.onabort = () => rej(tx.error || new Error('Transakcja przerwana'));
  });
  const api = {
    get: (s, k) => req2p(tx.objectStore(s).get(k)),
    getAll: (s) => req2p(tx.objectStore(s).getAll()),
    put: (s, v) => req2p(tx.objectStore(s).put(v)),
    del: (s, k) => req2p(tx.objectStore(s).delete(k)),
    clear: (s) => req2p(tx.objectStore(s).clear())
  };
  let result;
  try { result = await fn(api); } catch (e) { try { tx.abort(); } catch (_) {  } await done.catch(() => { }); throw e; }
  await done;
  return result;
}

async function metaGet(key, dflt) {
  const row = await idbGet('meta', key);
  return row && row.value !== undefined ? row.value : dflt;
}

const metaSet = (key, value) => idbPut('meta', { key, value });

const tsOf = (v) => { if (!v) return 0; const t = Date.parse(v); return isNaN(t) ? 0 : t; };

const itemTs = (it) => tsOf(it && it.updatedAt) || tsOf(it && it.createdAt);

const secTs = (r, sec) => { const v = r[sec + 'At']; return v ? tsOf(v) : tsOf(r.updatedAt); };

const maxIso = (a, b) => (tsOf(a) >= tsOf(b) ? (a || '') : (b || ''));

function blankPlan() { return { date: '', start: '', url: '', dist: '', ascent: '', time: '', notes: '' }; }

function blankWorkout() { return { dist: '', elev: '', time: '', kcal: '', hr: '', trackPoints: [], screenshotPhotoId: '' }; }

function normRecord(r) {
  return {
    key: r.key, userId: r.userId, peakId: r.peakId,
    completed: !!r.completed, completedDate: r.completedDate || '', companions: Array.isArray(r.companions) ? r.companions : [], autoFrom: r.autoFrom || '',
    coreAt: r.coreAt || r.updatedAt || EPOCH,
    plan: { ...blankPlan(), ...(r.plan || {}) }, planAt: r.planAt || r.updatedAt || EPOCH,
    workout: { ...blankWorkout(), ...(r.workout || {}) }, workoutAt: r.workoutAt || r.updatedAt || EPOCH,
    updatedAt: r.updatedAt || ''
  };
}

function mergeRecordClient(local, remote) {
  if (!local) return normRecord(remote);
  if (!remote) return local;
  const a = normRecord(local), b = normRecord(remote);
  const core = secTs(b, 'core') >= secTs(a, 'core') ? b : a;
  const plan = secTs(b, 'plan') >= secTs(a, 'plan') ? b : a;
  const wk = secTs(b, 'workout') >= secTs(a, 'workout') ? b : a;
  return {
    key: a.key, userId: a.userId, peakId: a.peakId,
    completed: core.completed, completedDate: core.completedDate, companions: core.companions, autoFrom: core.autoFrom, coreAt: core.coreAt,
    plan: plan.plan, planAt: plan.planAt, workout: wk.workout, workoutAt: wk.workoutAt,
    updatedAt: maxIso(a.updatedAt, b.updatedAt)
  };
}

function mergePhotoClient(local, remote, preferRemote) {
  const base = (!local || preferRemote || itemTs(remote) >= itemTs(local)) ? remote : local;
  const out = {
    id: base.id, userId: base.userId, peakId: base.peakId, kind: base.kind || 'gallery', caption: base.caption || '', cover: !!base.cover, proof: !!base.proof,
    createdAt: base.createdAt || '', updatedAt: base.updatedAt || '',
    size: remote.size || (local && local.size) || 0,
    remote: !!(remote.fileId) || !!(local && local.remote),
    needsUpload: !!(local && local.needsUpload)
  };
  return out;
}

const sameJson = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function persistDirty() { return metaSet('dirty', appState.dirty).catch(() => { }); }

function markDirty(kind, key, ts) {
  appState.dirty[kind + ':' + key] = ts || nowIso();
  persistDirty();
  updateCloudIndicator();
}

const hasDirty = () => Object.keys(appState.dirty).length > 0;

function blankRecord(userId, peakId) {
  return {
    key: `${userId}__${peakId}`, userId, peakId, completed: false, completedDate: '', companions: [], autoFrom: '',
    coreAt: EPOCH, plan: blankPlan(), planAt: EPOCH, workout: blankWorkout(), workoutAt: EPOCH, updatedAt: ''
  };
}

function getRecord(userId, peakId) {
  return appState.records[`${userId}__${peakId}`] || blankRecord(userId, peakId);
}

async function ensureUserReal() {  }

function canEditUser(uid) {
  const a = appState.account;
  if (!a) return true;
  return a.role === 'admin' || uid === a.userId || !appState.claimed.has(uid);
}

const isAdmin = () => !!(appState.account && appState.account.role === 'admin');

async function markDeleted(id) {
  const ts = nowIso();
  appState.deletedIds[id] = ts;
  await metaSet('deletedIds', appState.deletedIds);
  markDirty('d', id, ts);
}

function getPeakStatus(record) {
  if (record.completed) return 'completed';
  if (record.plan && (record.plan.date || record.plan.url)) return 'planned';
  return 'todo';
}

function getActiveUser() { return appState.users.find(u => u.id === appState.activeUserId) || appState.users[0]; }

function userPhotos(uid, peakId, kind) {
  return appState.photos.filter(p => p.userId === uid && p.peakId === peakId && (kind ? p.kind === kind : p.kind !== 'fitness'));
}

function coverPhotoFor(uid, peakId) {
  const list = userPhotos(uid, peakId, 'gallery');
  if (!list.length) return null;
  return list.find(p => p.cover) || [...list].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))[0];
}

async function reloadAllRecords() {
  const list = await idbGetAll('records');
  appState.records = {};
  list.forEach(r => { appState.records[r.key] = normRecord(r); });
  appState.photos = await idbGetAll('photos');
  appState.photoDataIds = new Set(await idbGetAllKeys('photoData'));
  appState.users = (await idbGetAll('users')).sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
}
