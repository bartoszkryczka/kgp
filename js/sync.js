// Synchronizacja z serwerem (Google Apps Script) i pobieranie zdjęć.
const syncCtl = { running: null, again: false, timer: null, retryMs: 0, lastError: '', lastErrorCode: '', state: 'none' };

const cloudReady = () => !!(appState.cloudUrl && appState.session);

async function gas(payload, timeoutMs = 60000) {
  const ctrl = new AbortController();
  const to = setTimeout(() => ctrl.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(appState.cloudUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...payload, session: appState.session }),
      signal: ctrl.signal
    });
  } catch (e) {
    const err = new Error(e && e.name === 'AbortError' ? 'Serwer nie odpowiada – spróbuj ponownie za chwilę.' : 'Brak połączenia z serwerem.');
    err.code = e && e.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK';
    throw err;
  } finally { clearTimeout(to); }
  let json;
  try { json = await res.json(); } catch (_) {
    const err = new Error('Nieprawidłowa odpowiedź serwera – sprawdź adres w „Ustawieniach serwera”.');
    err.code = 'BADRESP';
    throw err;
  }
  if (!json || json.ok !== true) {
    const err = new Error((json && json.error) || 'Błąd serwera.');
    err.code = (json && json.code) || 'ERR';
    if (err.code === 'SESSION' && payload.action !== 'login') setTimeout(() => handleSessionExpired(err.message), 0);
    throw err;
  }
  return json;
}

function pendingCount() { return Object.keys(appState.dirty).length + appState.photos.filter(p => p.needsUpload).length; }

function updateCloudIndicator(forceState, message) {
  const dot = $('syncDot'), btn = $('quickSyncBtn');
  if (!dot) return;
  if (forceState) syncCtl.state = forceState;
  let state = syncCtl.state;
  if (!cloudReady()) state = 'none';
  else if (state === 'none') state = pendingCount() > 0 ? 'pending' : 'ok';
  else if (state === 'ok' && pendingCount() > 0) state = 'pending';
  const map = {
    none: ['bg-slate-500', 'Odśwież dane'],
    syncing: ['bg-amber-400 animate-pulse', 'Odświeżanie…'],
    pending: ['bg-amber-400', 'Masz zmiany, które jeszcze nie zostały zapisane na serwerze'],
    ok: ['bg-emerald-400', 'Dane aktualne'],
    error: ['bg-rose-500', message || syncCtl.lastError || 'Nie udało się połączyć']
  };
  const [cls, title] = map[state] || map.none;
  dot.className = 'absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full ' + cls;
  btn.title = title;
  btn.setAttribute('aria-label', 'Odśwież dane. ' + title);
}

function scheduleSync(delay = 900) {
  if (!cloudReady()) { updateCloudIndicator(); return; }
  updateCloudIndicator();
  clearTimeout(syncCtl.timer);
  syncCtl.timer = setTimeout(() => { syncNow(); }, delay);
}

function toWire(it) {
  const o = { ...it };
  ['srvRev', 'fileId', 'size', 'remote', 'needsUpload', 'dataUrl', 'placeholder'].forEach(k => delete o[k]);
  return o;
}

async function collectDirty(snap) {
  const out = { users: [], records: [], photos: [] };
  for (const k of Object.keys(snap)) {
    const kind = k[0], key = k.slice(2);
    if (kind === 'u') { const v = await idbGet('users', key); if (v) out.users.push(toWire(v)); }
    else if (kind === 'r') { const v = await idbGet('records', key); if (v) out.records.push(toWire(normRecord(v))); }
    else if (kind === 'p') { const v = await idbGet('photos', key); if (v) out.photos.push(toWire(v)); }
  }
  return out;
}

async function applyServerDelta(r, forced) {
  const del = { ...appState.deletedIds };
  forced = forced || [];
  Object.keys(r.deletedIds || {}).forEach(k => { if (tsOf(r.deletedIds[k]) >= tsOf(del[k])) del[k] = r.deletedIds[k]; });
  const cutoff = Date.now() - 90 * 86400e3;
  Object.keys(del).forEach(k => { if (tsOf(del[k]) < cutoff) delete del[k]; });
  const isDeleted = (id, item) => !!del[id] && tsOf(del[id]) >= itemTs(item);

  await idbBatch(['users', 'records', 'photos', 'photoData', 'meta'], async (tx) => {
    const [lu, lr, lp] = [await tx.getAll('users'), await tx.getAll('records'), await tx.getAll('photos')];
    const mu = new Map(lu.map(x => [x.id, x])), mr = new Map(lr.map(x => [x.key, x])), mp = new Map(lp.map(x => [x.id, x]));

    for (const ru of (r.users || [])) {
      if (isDeleted(ru.id, ru)) continue;
      const loc = mu.get(ru.id);
      const next = (!loc || !appState.dirty['u:' + ru.id] || itemTs(ru) >= itemTs(loc)) ? { id: ru.id, name: ru.name, color: safeColor(ru.color), goals: sanitizeGoals(ru.goals), createdAt: ru.createdAt || ru.updatedAt || '', updatedAt: ru.updatedAt || '' } : loc;
      if (!loc || !sameJson(next, loc)) { await tx.put('users', next); mu.set(next.id, next); }
    }
    for (const rr of (r.records || [])) {
      if (isDeleted(rr.key, rr)) continue;
      const loc = mr.get(rr.key);

      const merged = (loc && appState.dirty['r:' + rr.key]) ? mergeRecordClient(loc, rr) : normRecord(rr);
      if (!loc || !sameJson(merged, loc)) { await tx.put('records', merged); mr.set(merged.key, merged); }
    }

    for (const f of forced) {
      const store = f.kind === 'u' ? 'users' : f.kind === 'r' ? 'records' : f.kind === 'p' ? 'photos' : null;
      if (!store) { delete del[f.key]; continue; }
      const map = f.kind === 'u' ? mu : f.kind === 'r' ? mr : mp;
      if (f.item) {
        const v = f.kind === 'r' ? normRecord(f.item) : f.kind === 'p' ? mergePhotoClient(null, f.item) : { id: f.item.id, name: f.item.name, color: safeColor(f.item.color), createdAt: f.item.createdAt || '', updatedAt: f.item.updatedAt || '' };
        await tx.put(store, v); map.set(f.key, v);
        if (tsOf(del[f.key]) && !(r.deletedIds || {})[f.key]) delete del[f.key];
      } else {
        await tx.del(store, f.key); map.delete(f.key);
        if (f.kind === 'p') await tx.del('photoData', f.key);
      }
    }
    for (const rp of (r.photos || [])) {
      if (isDeleted(rp.id, rp)) continue;
      const loc = mp.get(rp.id);
      const merged = mergePhotoClient(loc, rp, !appState.dirty['p:' + rp.id]);
      if (!loc || !sameJson(merged, loc)) { await tx.put('photos', merged); mp.set(merged.id, merged); }
    }

    for (const [id, u] of [...mu]) if (isDeleted(id, u)) { await tx.del('users', id); mu.delete(id); }
    for (const [key, rec] of [...mr]) if (isDeleted(key, rec)) { await tx.del('records', key); mr.delete(key); }
    for (const [id, p] of [...mp]) if (isDeleted(id, p)) { await tx.del('photos', id); await tx.del('photoData', id); mp.delete(id); }

    for (const [key, rec] of [...mr]) if (!mu.has(rec.userId)) { await tx.del('records', key); mr.delete(key); }
    for (const [id, p] of [...mp]) if (!mu.has(p.userId)) { await tx.del('photos', id); await tx.del('photoData', id); mp.delete(id); }
    await tx.put('meta', { key: 'deletedIds', value: del });
  });
  appState.deletedIds = del;
  await reloadAllRecords();
}

const resentPhotoMeta = new Set();

async function uploadPendingPhotos(needIds, knownOnServer) {
  const need = new Set(needIds || []);
  const known = knownOnServer || new Set();
  let failed = 0;
  for (const p of appState.photos.filter(x => x.needsUpload)) {
    if (need.has(p.id)) continue;
    if (p.remote || known.has(p.id)) await patchPhoto(p.id, { needsUpload: false, remote: true });
    else if (!resentPhotoMeta.has(p.id)) { resentPhotoMeta.add(p.id); markDirty('p', p.id); }
  }
  await reloadAllRecords();
  for (const id of needIds || []) {
    const meta = appState.photos.find(p => p.id === id);
    if (!meta) continue;
    const row = await idbGet('photoData', id);
    if (!row || !row.dataUrl) continue;
    try {
      await gas({ action: 'putPhoto', id, dataUrl: row.dataUrl }, 120000);
      await patchPhoto(id, { needsUpload: false, remote: true });
    } catch (e) {
      if (e.code === 'TOOBIG' || e.code === 'BADREQ') {
        await patchPhoto(id, { needsUpload: false });
        showToast('Pominięto zdjęcie odrzucone przez serwer: ' + e.message);
      } else { failed++; if (e.code === 'AUTH' || e.code === 'NETWORK' || e.code === 'TIMEOUT') throw e; }
    }
  }
  await reloadAllRecords();
  return failed;
}

async function syncOnce() {
  updateCloudIndicator('syncing');
  const snap = { ...appState.dirty };
  const items = await collectDirty(snap);
  const r = await gas({
    action: 'sync', sinceRev: appState.lastRev,
    users: items.users, records: items.records, photos: items.photos, deletedIds: appState.deletedIds
  }, 60000);
  for (const k of Object.keys(snap)) if (appState.dirty[k] === snap[k]) delete appState.dirty[k];
  const forced = r.rejected || [];
  for (const f of forced) { delete appState.dirty[f.kind + ':' + f.key]; if (f.kind === 'p') resentPhotoMeta.add(f.key); }
  await withLock(() => applyServerDelta(r, forced));
  if (forced.length) showToast('Część zmian dotyczyła cudzego dziennika i nie została zapisana.');
  if (r.me) { appState.account = r.me; await metaSet('account', r.me); }
  if (Array.isArray(r.claimed)) { appState.claimed = new Set(r.claimed); await metaSet('claimed', r.claimed); }
  appState.lastRev = r.rev;
  appState.lastSyncAt = r.serverTime || nowIso();
  await metaSet('lastRev', appState.lastRev);
  await metaSet('lastSyncAt', appState.lastSyncAt);
  if (r.reset) await markAllDirty();
  await persistDirty();
  const failed = await uploadPendingPhotos(r.needPhotos, new Set((r.photos || []).map(p => p.id)));
  refreshAfterDataChange();
  return { ok: true, failedPhotos: failed, again: false };
}

function refreshAfterDataChange() {
  if (!appState.users.some(u => u.id === appState.activeUserId) && appState.users.length) appState.activeUserId = (appState.account && appState.users.some(u => u.id === appState.account.userId)) ? appState.account.userId : appState.users[0].id;
  applyAccountUi();
  renderUserSelect();
  updateStatsPanel();
  renderCurrentView();
  if ($('teamModal') && !$('teamModal').classList.contains('hidden')) renderTeamModalContent();
  if ($('achModal') && !$('achModal').classList.contains('hidden')) renderAchievements();
  if (appState.activeModalPeakId) refreshOpenPeakModalInputs();
}

async function syncNow(opts = {}) {
  if (!cloudReady()) return { ok: false, skipped: true };
  if (syncCtl.running) { syncCtl.again = true; return syncCtl.running; }
  clearTimeout(syncCtl.timer);
  syncCtl.running = (async () => {
    let result = { ok: false };
    try {
      let loops = 0;
      do {
        syncCtl.again = false;
        result = await syncOnce();
        loops++;
      } while ((syncCtl.again || hasDirty() || result.again) && loops < 4);
      syncCtl.retryMs = 0; syncCtl.lastError = ''; syncCtl.lastErrorCode = '';
      updateCloudIndicator('ok');
      if (result.failedPhotos) { updateCloudIndicator('error', `Nie wysłano ${result.failedPhotos} zdjęć – ponowię próbę.`); scheduleRetry(); }
      else if (hasDirty()) scheduleSync(1500);
    } catch (e) {

      syncCtl.lastError = e.message || 'Błąd synchronizacji';
      syncCtl.lastErrorCode = e.code || '';
      updateCloudIndicator('error', syncCtl.lastError);
      if (!['SESSION', 'NOCONFIG', 'FORBIDDEN'].includes(e.code)) scheduleRetry();
      result = { ok: false, error: syncCtl.lastError, code: e.code };
    } finally {
      syncCtl.running = null;
    }
    return result;
  })();
  return syncCtl.running;
}

function scheduleRetry() {
  syncCtl.retryMs = Math.min(Math.max(30000, syncCtl.retryMs * 2), 300000);
  clearTimeout(syncCtl.timer);
  syncCtl.timer = setTimeout(() => { syncNow(); }, syncCtl.retryMs);
}

async function quickSyncNow() {
  if (!cloudReady()) { showAuthScreen(); return; }
  const r = await syncNow();
  if (r && r.ok) showToast('Dane są aktualne.');
  else showToast('Nie udało się odświeżyć: ' + ((r && r.error) || 'nieznany błąd'));
}

async function markAllDirty() {
  const now = nowIso();
  for (const u of appState.users) if (canEditUser(u.id)) appState.dirty['u:' + u.id] = now;
  for (const k of Object.keys(appState.records)) if (canEditUser(appState.records[k].userId)) appState.dirty['r:' + k] = now;
  for (const p of appState.photos) {
    if (!canEditUser(p.userId)) continue;
    appState.dirty['p:' + p.id] = now;
    if (appState.photoDataIds.has(p.id) && !p.remote) await patchPhoto(p.id, { needsUpload: true });
  }
  await persistDirty();
  await reloadAllRecords();
}

async function cloudReplaceAll() {
  if (!cloudReady()) return;
  updateCloudIndicator('syncing');
  const users = (await idbGetAll('users')).map(toWire);
  const records = (await idbGetAll('records')).map(r => toWire(normRecord(r)));
  const photos = (await idbGetAll('photos')).map(toWire);
  const r = await gas({ action: 'replaceAll', users, records, photos, deletedIds: appState.deletedIds }, 90000);
  await withLock(() => applyServerDelta(r));
  appState.dirty = {};
  appState.lastRev = r.rev; await metaSet('lastRev', r.rev); await persistDirty();
  await uploadPendingPhotos(r.needPhotos);
  appState.lastSyncAt = nowIso(); await metaSet('lastSyncAt', appState.lastSyncAt);
  updateCloudIndicator('ok');
}

const photoLoads = new Map();

const photoUrlCache = new Map();

let photoActive = 0;

const photoQueue = [];

function runPhotoQueue() {
  while (photoActive < 2 && photoQueue.length) {
    const job = photoQueue.shift(); photoActive++;
    job().finally(() => { photoActive--; runPhotoQueue(); });
  }
}

function loadPhotoData(id) {
  if (photoLoads.has(id)) return photoLoads.get(id);
  const p = new Promise((resolve) => {
    photoQueue.push(async () => {
      try {
        const row = await idbGet('photoData', id);
        if (row && row.dataUrl) { resolve(row.dataUrl); return; }
        if (!cloudReady()) { resolve(null); return; }
        const r = await gas({ action: 'getPhoto', id }, 90000);
        if (await idbGet('photos', id)) { await idbPut('photoData', { id, dataUrl: r.dataUrl }); appState.photoDataIds.add(id); }
        resolve(r.dataUrl);
      } catch (e) { resolve(null); }
    });
    runPhotoQueue();
  }).finally(() => { photoLoads.delete(id); });
  photoLoads.set(id, p);
  return p;
}

function makeThumb(dataUrl, w = 480) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, w / img.width);
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * scale)); c.height = Math.max(1, Math.round(img.height * scale));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      try { resolve(c.toDataURL('image/jpeg', 0.72)); } catch (_) { resolve(dataUrl); }
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

async function loadThumb(id) {
  if (photoUrlCache.has(id)) return photoUrlCache.get(id);
  const du = await loadPhotoData(id);
  if (!du) return null;
  const t = await makeThumb(du);
  if (t) photoUrlCache.set(id, t);
  return t;
}
