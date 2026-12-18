// Karta szczytu: zapis, okna, trasy, plan, trening GPX, zdjęcia, kopia zapasowa.
let lockChain = Promise.resolve();

function withLock(fn) {
  const run = lockChain.then(fn, fn);
  lockChain = run.catch(() => { });
  return run;
}

function updateRecord(userId, peakId, section, mutate, opts = {}) {
  if (!canEditUser(userId) && !opts.companion) {
    showToast('To nie Twój dziennik – możesz go tylko przeglądać.');
    return Promise.resolve(getRecord(userId, peakId));
  }
  return withLock(async () => {
    const key = `${userId}__${peakId}`;
    const raw = await idbGet('records', key);
    const rec = raw ? normRecord(raw) : blankRecord(userId, peakId);
    const before = JSON.stringify(rec);
    mutate(rec);
    if (JSON.stringify(rec) === before) return rec;
    const now = nowIso();
    rec.updatedAt = now;
    rec[section + 'At'] = now;
    await ensureUserReal(userId);
    await idbPut('records', rec);
    appState.records[key] = rec;
    markDirty('r', key, now);
    scheduleSync();
    if (peakId === appState.activeModalPeakId && userId === appState.activeUserId) refreshModalChrome();
    return rec;
  });
}

function patchPhoto(id, patch, dirty) {
  return withLock(async () => {
    const cur = await idbGet('photos', id);
    if (!cur) return null;
    if (dirty && !canEditUser(cur.userId)) return cur;
    const next = { ...cur, ...patch };
    await idbPut('photos', next);
    const i = appState.photos.findIndex(p => p.id === id);
    if (i >= 0) appState.photos[i] = next;
    if (dirty) { markDirty('p', id, next.updatedAt); scheduleSync(); }
    return next;
  });
}

function createPhotoLocal({ userId, peakId, kind, caption, dataUrl }) {
  if (!canEditUser(userId)) return Promise.reject(new Error('To nie Twój dziennik.'));
  return withLock(async () => {
    const now = nowIso();
    const meta = {
      id: (kind === 'fitness' ? 'phfit_' : 'ph_') + Date.now() + '_' + rand(5), userId, peakId, kind, caption: caption || '',
      createdAt: now, updatedAt: now, size: dataUrl.length, remote: false, needsUpload: true
    };
    await ensureUserReal(userId);
    await idbBatch(['photos', 'photoData'], async (tx) => { await tx.put('photoData', { id: meta.id, dataUrl }); await tx.put('photos', meta); });
    appState.photos.push(meta);
    appState.photoDataIds.add(meta.id);
    refreshModalChrome();
    markDirty('p', meta.id, now);
    scheduleSync();
    return meta;
  });
}

function deletePhotoLocal(id) {
  const meta = appState.photos.find(p => p.id === id);
  if (meta && !canEditUser(meta.userId)) return Promise.resolve();
  return withLock(async () => {
    await idbBatch(['photos', 'photoData'], async (tx) => { await tx.del('photos', id); await tx.del('photoData', id); });
    photoUrlCache.delete(id);
    appState.photos = appState.photos.filter(p => p.id !== id);
    refreshModalChrome();
    appState.photoDataIds.delete(id);
    delete appState.dirty['p:' + id];
    await markDeleted(id);
    scheduleSync();
  });
}

const overlayStack = [];

const CLOSERS = { peakModal: () => closePeakModal(), backupModal: () => closeBackupModal(), lightboxModal: () => closeLightbox(), exportModal: () => closeExportModal(), importModal: () => closeImport(), summitModal: () => closeSummit(), dialogModal: () => dialogCancelNow() };

const FOCUSABLE = 'summary,a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

function focusablesIn(root) {
  return [...root.querySelectorAll(FOCUSABLE)].filter(el => { const d = el.closest('details:not([open])'); if (d && !(el.tagName === 'SUMMARY' && el.parentElement === d)) return false; return el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'; });
}

function openOverlayModal(id, returnEl) {
  const el = $(id);
  el.classList.remove('hidden');
  const idx = overlayStack.findIndex(o => o.id === id);
  if (idx >= 0) overlayStack.splice(idx, 1);
  overlayStack.push({ id, ret: returnEl || document.activeElement });
  syncBodyScrollLock();
  const panel = el.querySelector('[role="dialog"],[role="alertdialog"]') || el;
  if (!panel.hasAttribute('tabindex')) panel.setAttribute('tabindex', '-1');
  setTimeout(() => { const f = focusablesIn(panel).find(x => !x.classList.contains('icon-btn')) || focusablesIn(panel)[0]; (f || panel).focus({ preventScroll: true }); }, 30);
}

function closeOverlayModal(id) {
  const el = $(id);
  el.classList.add('hidden');
  const idx = overlayStack.findIndex(o => o.id === id);
  let ret = null;
  if (idx >= 0) { ret = overlayStack[idx].ret; overlayStack.splice(idx, 1); }
  syncBodyScrollLock();
  if (ret && document.contains(ret) && ret.focus) { try { ret.focus({ preventScroll: true }); } catch (_) {  } }
}

function syncBodyScrollLock() {
  const open = ['peakModal', 'backupModal', 'lightboxModal', 'dialogModal', 'exportModal', 'importModal', 'summitModal'].some(id => !$(id).classList.contains('hidden'));
  document.body.classList.toggle('overflow-hidden', open);
}

function handleBackdropClick(event, closeFn) { if (event.target === event.currentTarget) closeFn(); }

document.addEventListener('keydown', (e) => {
  const top = overlayStack[overlayStack.length - 1];
  if (!top) return;
  if (e.key === 'Escape') { e.preventDefault(); (CLOSERS[top.id] || (() => { }))(); return; }
  if (e.key === 'Tab') {
    const panel = $(top.id).querySelector('[role="dialog"],[role="alertdialog"]') || $(top.id);
    const f = focusablesIn(panel);
    if (!f.length) { e.preventDefault(); return; }
    const first = f[0], last = f[f.length - 1];
    if (!panel.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});

let dialogQueue = Promise.resolve();

let dialogResolve = null, dialogHasInput = false;

function uiDialog(opts) {
  const run = () => new Promise((resolve) => {
    $('dialogTitle').textContent = opts.title || 'Komunikat';
    $('dialogMessage').textContent = opts.message || '';
    const inp = $('dialogInput');
    dialogHasInput = !!opts.input;
    inp.classList.toggle('hidden', !dialogHasInput);
    inp.type = opts.inputType || 'text';
    inp.autocomplete = opts.inputType === 'password' ? 'current-password' : 'off';
    inp.value = opts.value || '';
    const ok = $('dialogOk'), cancel = $('dialogCancel');
    ok.textContent = opts.okText || 'OK';
    ok.className = 'btn ' + (opts.danger ? 'bg-rose-600 text-white hover:bg-rose-500' : 'btn-primary');
    cancel.classList.toggle('hidden', !opts.cancel);
    const finish = (val) => { dialogResolve = null; closeOverlayModal('dialogModal'); resolve(val); };
    dialogResolve = finish;
    ok.onclick = () => finish(dialogHasInput ? inp.value : true);
    cancel.onclick = () => finish(dialogHasInput ? null : false);
    inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); ok.click(); } };
    openOverlayModal('dialogModal');
    setTimeout(() => { (dialogHasInput ? inp : (opts.cancel && opts.danger ? cancel : ok)).focus(); if (dialogHasInput) inp.select(); }, 60);
  });
  const p = dialogQueue.then(run);
  dialogQueue = p.catch(() => { });
  return p;
}

function dialogCancelNow() { if (dialogResolve) dialogResolve(dialogHasInput ? null : false); }

const uiAlert = (message, title) => uiDialog({ message, title: title || 'Komunikat' });

const uiConfirm = (message, o = {}) => uiDialog({ message, title: o.title || 'Potwierdź', cancel: true, okText: o.okText || 'OK', danger: !!o.danger });

const uiPrompt = (message, value, title) => uiDialog({ message, value, title: title || 'Wpisz wartość', input: true, cancel: true });

const autosave = { timers: { plan: null, workout: null }, dirty: { plan: false, workout: false } };

function setSaveState(txt) { const el = $('modalSaveState'); if (el) el.textContent = txt; }

function openPeakModal(peakId, returnEl) {
  const peak = peakById(peakId);
  if (!peak) return;
  appState.activeModalPeakId = peakId;
  appState.activeVariantIndex = 0;
  autosave.dirty = { plan: false, workout: false };
  setSaveState('');
  $('modalPeakRange').textContent = `${peak.range} | Nr ${peakNr(peak.id)} | ${peak.height} m n.p.m.`;
  $('modalTileHeight').textContent = `${peak.height} m`;
  $('modalPeakDifficulty').textContent = `${peak.diffLevel} / 5`;
  $('modalPeakDifficulty').title = peak.difficulty;
  $('modalTileRoutes').textContent = String(peak.variants.length);
  const title = $('modalPeakTitle');
  const short = peak.name.replace(/\s*\(.*\)$/, '');
  title.textContent = short;
  title.setAttribute('aria-label', peak.name);
  title.style.setProperty('--fit', (92 / (Math.max(4, short.length) * 0.5)).toFixed(1));
  $('modalStampInfo').textContent = peak.stamp || 'Brak informacji o pieczątce.';
  closePeakMenu();
  $('modalPeakCoords').textContent = `Współrzędne GPS: ${peak.lat.toFixed(4)}°N, ${peak.lng.toFixed(4)}°E`;
  $('atlasDescription').textContent = peak.desc;
  const warn = $('atlasWarn');
  warn.classList.toggle('hidden', !peak.warn);
  warn.textContent = peak.warn || '';
  $('atlasOfficialLink').href = kgpUrl(peak);
  $('openMapyComBtn').href = `https://mapy.com/pl/turisticka?x=${peak.lng}&y=${peak.lat}&z=14&source=coor&id=${peak.lng}%2C${peak.lat}`;
  appState.gpsVariant = buildGpsVariant(getRecord(appState.activeUserId, peakId), peak);
  appState.gpsVariantSig = gpsSig(getRecord(appState.activeUserId, peakId));
  appState.activeVariantIndex = appState.gpsVariant ? 'gps' : 0;
  renderVariantButtons(peak);
  refreshOpenPeakModalInputs(true);
  applyModalReadOnly();
  switchModalTab('atlas');
  openOverlayModal('peakModal', returnEl);
  selectAtlasVariant(appState.activeVariantIndex);
}

async function closePeakModal() {
  if (!appState.activeModalPeakId) { closeOverlayModal('peakModal'); return; }
  await flushAutosave();
  appState.activeModalPeakId = null;
  closeOverlayModal('peakModal');
}

function applyModalReadOnly() {
  const uid = appState.activeUserId;
  const ro = !canEditUser(uid);
  const modal = $('peakModal');
  modal.classList.toggle('readonly', ro);
  modal.querySelectorAll('input, textarea, select').forEach(el => { el.disabled = ro; });
  const note = $('modalRoNote');
  const u = appState.users.find(x => x.id === uid);
  note.classList.toggle('hidden', !ro);
  note.textContent = ro ? `Dziennik: ${u ? u.name : ''} – tylko podgląd` : '';
}

function refreshOpenPeakModalInputs(force) {
  const peakId = appState.activeModalPeakId;
  if (!peakId) return;
  const rec = getRecord(appState.activeUserId, peakId);
  const skip = (el, sec) => !force && (autosave.dirty[sec] || document.activeElement === el);
  const set = (id, val, sec) => { const el = $(id); if (!skip(el, sec)) el.value = (val ?? '') === 0 ? '0' : (val || ''); };
  $('modalCompletedCheckbox').checked = !!rec.completed;
  if (!skip($('modalCompletedDate'))) $('modalCompletedDate').value = rec.completedDate || '';
  renderCompanionsCheckboxes(rec);
  set('planDateInput', rec.plan.date, 'plan'); set('planStartInput', rec.plan.start, 'plan'); set('planUrlInput', rec.plan.url, 'plan');
  set('planDistInput', rec.plan.dist, 'plan'); set('planAscentInput', rec.plan.ascent, 'plan'); set('planTimeInput', rec.plan.time, 'plan'); set('planNotesInput', rec.plan.notes, 'plan');
  set('awDistInput', rec.workout.dist, 'workout'); set('awElevInput', rec.workout.elev, 'workout'); set('awTimeInput', rec.workout.time, 'workout');
  set('awKcalInput', rec.workout.kcal, 'workout'); set('awHrInput', rec.workout.hr, 'workout');
  renderGpxSvgTrack(rec.workout.trackPoints || []);
  renderFitnessScreenshot(rec);
  renderPeakPhotosGallery();
  applyModalReadOnly();
  syncGpsVariant(rec);
  renderPlanWeather();
  v8AfterModalRefresh(rec);
}

document.addEventListener('keydown', (e) => {
  if (!e.target.matches || !e.target.matches('#modalTabsBar [role="tab"]')) return;
  const tabs = [...document.querySelectorAll('#modalTabsBar [role="tab"]')];
  let i = tabs.indexOf(e.target);
  if (e.key === 'ArrowRight') i = (i + 1) % tabs.length; else if (e.key === 'ArrowLeft') i = (i - 1 + tabs.length) % tabs.length; else return;
  e.preventDefault(); switchModalTab(tabs[i].dataset.tab); tabs[i].focus();
});

function renderCompanionsCheckboxes(rec) {
  const box = $('modalCompanionsList');
  box.innerHTML = '';
  const others = appState.users.filter(u => u.id !== appState.activeUserId);
  if (!canEditUser(appState.activeUserId)) {
    const names = others.filter(u => rec.companions.includes(u.id)).map(u => u.name);
    const sp = document.createElement('span');
    sp.className = 'text-xs text-slate-300';
    sp.textContent = names.length ? names.join(', ') : '—';
    box.appendChild(sp);
    return;
  }
  if (!others.length) {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'text-xs text-emerald-400 hover:underline min-h-[44px] px-2';
    btn.textContent = '+ Dodaj towarzyszy do ekipy'; btn.onclick = openTeamModal;
    box.appendChild(btn);
    return;
  }
  others.forEach(u => {
    const otherRec = getRecord(u.id, rec.peakId);
    const linked = rec.companions.includes(u.id);
    const lbl = document.createElement('label');
    lbl.className = 'inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-full bg-slate-900 border border-slate-700 text-xs cursor-pointer hover:border-emerald-500/50';
    const chk = document.createElement('input');
    chk.type = 'checkbox'; chk.checked = linked; chk.className = 'accent-emerald-500 rounded w-4 h-4';
    chk.onchange = () => toggleCompanionConquest(u.id, chk.checked);
    const dot = document.createElement('span');
    dot.className = 'w-2 h-2 rounded-full'; dot.style.background = safeColor(u.color); dot.setAttribute('aria-hidden', 'true');
    const span = document.createElement('span');
    span.className = 'text-slate-200 font-medium'; span.textContent = u.name;
    lbl.appendChild(chk); lbl.appendChild(dot); lbl.appendChild(span);
    if (!linked && otherRec.completed) {
      const hint = document.createElement('span');
      hint.className = 'text-emerald-400'; hint.textContent = '✓ osobno'; hint.title = `${u.name} zdobył(a) ten szczyt osobno`;
      lbl.appendChild(hint);
    }
    box.appendChild(lbl);
  });
}

async function togglePeakCompletedFromModal() {
  const checked = $('modalCompletedCheckbox').checked;
  const dateInput = $('modalCompletedDate');
  if (checked && !dateInput.value) dateInput.value = todayLocalISO();
  await saveCompletionDetails();
}

async function saveCompletionDetails() {
  const peakId = appState.activeModalPeakId;
  if (!peakId) return;
  const completed = $('modalCompletedCheckbox').checked, date = $('modalCompletedDate').value;
  const before = getRecord(appState.activeUserId, peakId);
  const changed = before.completed !== completed || before.completedDate !== date;
  await updateRecord(appState.activeUserId, peakId, 'core', r => { r.completed = completed; r.completedDate = date; r.autoFrom = ''; });
  renderUserSelect(); updateStatsPanel(); renderCurrentView();
  if (changed) showToast(completed ? 'Oznaczono szczyt jako zdobyty!' : 'Cofnięto status zdobycia szczytu.');
}

async function toggleCompanionConquest(compId, isChecked) {
  const peakId = appState.activeModalPeakId, me = appState.activeUserId;
  if (!peakId) return;
  const activeRec = getRecord(me, peakId);
  await updateRecord(me, peakId, 'core', r => {
    const s = new Set(r.companions); isChecked ? s.add(compId) : s.delete(compId); r.companions = [...s];
  });
  await updateRecord(compId, peakId, 'core', r => {
    const s = new Set(r.companions); isChecked ? s.add(me) : s.delete(me); r.companions = [...s];
    if (isChecked && !r.completed) { r.completed = true; r.completedDate = activeRec.completedDate || todayLocalISO(); r.autoFrom = me; }
    if (!isChecked && r.autoFrom === me) { if (r.completed) { r.completed = false; r.completedDate = ''; } r.autoFrom = ''; }
  }, { companion: true });
  renderUserSelect(); renderCurrentView(); updateStatsPanel();
  const u = appState.users.find(x => x.id === compId);
  if (u) showToast(isChecked ? `Oznaczono wspólne zdobycie z: ${u.name}` : `Usunięto powiązanie wyprawy z: ${u.name}`);
  refreshOpenPeakModalInputs();
}

function variantRow(id, nr, v, onclick) {
  const btn = document.createElement('button');
  btn.type = 'button'; btn.id = id; btn.className = 'var-btn';
  const meta = [`${v.dist.toFixed(1).replace('.', ',')} km`, `${v.ascent} m podejścia`, v.time].filter(Boolean).join(' · ');
  btn.innerHTML = `<span class="var-nr" aria-hidden="true">${nr}</span><span class="var-txt"><span class="var-name">${escapeHtml(v.name)}</span><span class="var-meta">${escapeHtml(meta)}</span></span><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>`;
  btn.onclick = onclick;
  return btn;
}

function renderVariantButtons(peak) {
  const c = $('variantButtonsContainer');
  c.innerHTML = '';
  if (appState.gpsVariant) {
    const g = document.createElement('div');
    const h = document.createElement('p'); h.className = 'var-group'; h.textContent = 'Twoja trasa';
    const row = document.createElement('div'); row.className = 'var-list';
    row.appendChild(variantRow('varBtn_gps', 'GPS', appState.gpsVariant, () => selectAtlasVariant('gps')));
    g.appendChild(h); g.appendChild(row); c.appendChild(g);
  }
  const groups = [['Trasy na szczyt', true], ['Inne warianty', false]];
  let nr = 0;
  groups.forEach(([label, atlas]) => {
    const items = peak.variants.map((v, idx) => [v, idx]).filter(([v]) => !!v.atlas === atlas);
    if (!items.length) return;
    const g = document.createElement(atlas ? 'div' : 'details');
    const h = document.createElement(atlas ? 'p' : 'summary'); h.className = 'var-group'; h.textContent = atlas ? label : `${label} (${items.length})`;
    if (!atlas && items.some(([, idx]) => idx === appState.activeVariantIndex)) g.open = true;
    const row = document.createElement('div'); row.className = 'var-list';
    items.forEach(([v, idx]) => { nr++; row.appendChild(variantRow(`varBtn_${idx}`, (nr < 10 ? '0' : '') + nr, v, () => selectAtlasVariant(idx))); });
    g.appendChild(h); g.appendChild(row); c.appendChild(g);
  });
}

function selectAtlasVariant(idx) {
  const peak = peakById(appState.activeModalPeakId);
  if (!peak) return;
  const gps = idx === 'gps' && appState.gpsVariant;
  if (idx === 'gps' && !gps) idx = 0;
  if (!gps) idx = Math.min(Math.max(0, idx), peak.variants.length - 1);
  appState.activeVariantIndex = idx;
  peak.variants.forEach((_, i) => {
    const b = $(`varBtn_${i}`);
    b.className = 'var-btn' + (i === idx ? ' var-btn-on' : '');
    b.setAttribute('aria-pressed', String(i === idx));
  });
  const gb = $('varBtn_gps');
  if (gb) { gb.className = 'var-btn' + (gps ? ' var-btn-on' : ''); gb.setAttribute('aria-pressed', String(!!gps)); }
  const v = gps ? appState.gpsVariant : peak.variants[idx];
  $('varMetricDist').textContent = `${v.dist.toFixed(1)} km`;
  $('varMetricElev').textContent = `+${v.ascent} m / -${v.descent} m`;
  $('varMetricTime').textContent = v.time;
  $('varMetricStart').textContent = v.start;
  $('varMetricStart').title = v.start;
  const notes = [];
  if (v.gps) notes.push('Rzeczywisty profil z Twojego wczytanego śladu.');
  if (v.noSummit) notes.push('Ta trasa nie prowadzi na wierzchołek – nie zalicza szczytu do Korony.');
  if (v.oneWay) notes.push('Przejście w jedną stronę – zaplanuj powrót lub transport.');
  if (v.est) notes.push('Dystans, przewyższenie i czas są orientacyjne.');
  const note = $('varNote');
  note.textContent = notes.join(' ');
  if (v.atlas) {
    const a = document.createElement('a');
    a.href = kgpUrl(peak); a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.className = 'link ml-1'; a.textContent = 'Zobacz trasę w Atlasie KGP';
    note.appendChild(a);
  }
  drawInteractiveElevationProfile(v, peak);
}

function placeProfileLabels(svg, W, padL, padT) {
  const labels = [...svg.querySelectorAll('text.wp-label')];

  const placed = labels.map(t => ({ owner: t, box: { x: +t.dataset.cx - 7, y: +t.dataset.cy - 7, width: 14, height: 14 } }));
  const hit = (a, b) => a.x < b.x + b.width + 3 && a.x + a.width + 3 > b.x && a.y < b.y + b.height + 1 && a.y + a.height + 1 > b.y;
  const prio = (t) => t.dataset.summit === '1' ? 0 : (+t.dataset.idx === 0 || t === labels[labels.length - 1]) ? 1 : 2;
  [...labels].sort((a, b) => prio(a) - prio(b) || +a.dataset.idx - +b.dataset.idx).forEach(t => {
    const cx = +t.dataset.cx, cy = +t.dataset.cy;
    let ok = false;
    for (let lvl = 0; lvl < 5 && !ok; lvl++) {
      for (const dir of (lvl === 0 ? [-1] : [-1, 1])) {
        const y = dir < 0 ? cy - 10 - lvl * 14 : cy + 18 + (lvl - 1) * 14;
        if (y < 12 || y > 218) continue;
        t.setAttribute('y', y);
        let box = t.getBBox();
        if (!box.width) { box = { x: cx - 30, y: y - 11, width: 60, height: 14 }; }
        let anchor = t.getAttribute('text-anchor');
        if (box.x < 2 && anchor !== 'start') { t.setAttribute('text-anchor', 'start'); t.setAttribute('x', Math.max(2, cx - 4)); box = t.getBBox(); }
        else if (box.x + box.width > W - 2 && anchor !== 'end') { t.setAttribute('text-anchor', 'end'); t.setAttribute('x', Math.min(W - 2, cx + 4)); box = t.getBBox(); }
        if (!placed.some(p => p.owner !== t && hit(box, p.box))) { placed.push({ owner: t, box }); ok = true; break; }
      }
    }
    if (!ok) t.setAttribute('visibility', 'hidden');
  });
}

let chartHideTimer = null;

function drawInteractiveElevationProfile(variant, peak) {
  const svg = $('atlasElevationSvg'), tooltip = $('elevationTooltip');

  const W = Math.max(240, Math.round(svg.getBoundingClientRect().width) || 760), H = 220, padL = 56, padR = 20, padT = 34, padB = 34;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const pts = variant.points;
  const maxKm = pts[pts.length - 1][0] || 1;
  const elevs = pts.map(p => p[1]);
  const minElev = Math.floor((Math.min(...elevs) - 40) / 50) * 50;
  const maxElev = Math.ceil((Math.max(...elevs) + 40) / 50) * 50;
  const elevSpan = Math.max(100, maxElev - minElev);
  const toX = (km) => padL + (km / maxKm) * plotW;
  const toY = (el) => padT + plotH - ((el - minElev) / elevSpan) * plotH;
  const dense = [];
  const steps = variant.gps ? 2 : 24;
  for (let i = 0; i < pts.length - 1; i++) {
    const [k1, e1] = pts[i], [k2, e2] = pts[i + 1];
    for (let s = 0; s < steps; s++) {
      const t = s / steps, km = k1 + (k2 - k1) * t, el = e1 + (e2 - e1) * (variant.gps ? t : (1 - Math.cos(t * Math.PI)) / 2);
      dense.push({ km, el, x: toX(km), y: toY(el) });
    }
  }
  const last = pts[pts.length - 1];
  dense.push({ km: last[0], el: last[1], x: toX(last[0]), y: toY(last[1]) });
  const line = dense.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const area = `${line} L${toX(maxKm).toFixed(1)},${(padT + plotH).toFixed(1)} L${padL},${(padT + plotH).toFixed(1)} Z`;
  let grid = '';
  for (let i = 0; i <= 4; i++) {
    const val = Math.round(minElev + (elevSpan * i) / 4), y = toY(val);
    grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" style="stroke:var(--chart-grid)" stroke-dasharray="4 4"/><text x="${padL - 8}" y="${y + 4}" text-anchor="end" style="fill:var(--chart-label)" font-size="12">${val} m</text>`;
  }
  const xTicks = Math.max(2, Math.min(6, Math.round(maxKm), Math.floor(plotW / 75)));
  for (let i = 0; i <= xTicks; i++) {
    const kmVal = (maxKm * i) / xTicks;
    grid += `<text x="${toX(kmVal)}" y="${H - 10}" text-anchor="middle" style="fill:var(--chart-label)" font-size="12">${kmVal.toFixed(1)} km</text>`;
  }

  let wp = '';
  pts.forEach((p, idx) => {
    if (!p[2]) return;
    const cx = toX(p[0]), cy = toY(p[1]);
    const isSummit = variant.gps ? idx === variant.summitIdx : p[1] === peak.height;
    const anchor = idx === 0 ? 'start' : (idx === pts.length - 1 ? 'end' : 'middle');
    wp += `<circle cx="${cx}" cy="${cy}" r="${isSummit ? 5.5 : 4}" style="fill:${isSummit ? 'var(--chart-summit)' : 'var(--chart-dot)'};stroke:var(--chart-stroke)" stroke-width="2"/>
           <text class="wp-label" data-idx="${idx}" data-cx="${cx}" data-cy="${cy}" data-summit="${isSummit ? 1 : 0}" x="${cx}" y="${Math.max(14, cy - 10)}" text-anchor="${anchor}" style="fill:${isSummit ? 'var(--chart-summit)' : 'var(--chart-label-strong)'}" font-size="12" font-weight="${isSummit ? 700 : 500}">${escapeHtml(p[2])}<title>${escapeHtml(p[2])} – ${p[1]} m</title></text>`;
  });
  svg.innerHTML = `
    <defs><linearGradient id="elevGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" style="stop-color:var(--chart-line)" stop-opacity="0.45"/><stop offset="100%" style="stop-color:var(--chart-line)" stop-opacity="0.02"/></linearGradient></defs>
    ${grid}
    <path d="${area}" fill="url(#elevGrad)"/>
    <path d="${line}" fill="none" style="stroke:var(--chart-line)" stroke-width="2.5" stroke-linecap="round"/>
    ${wp}
    <line id="hoverGuideLine" x1="0" y1="${padT}" x2="0" y2="${padT + plotH}" style="stroke:var(--chart-guide)" stroke-width="1.2" stroke-dasharray="3 3" visibility="hidden"/>
    <circle id="hoverGuideDot" cx="0" cy="0" r="5" style="fill:var(--chart-guide);stroke:var(--chart-stroke)" stroke-width="2" visibility="hidden"/>`;
  placeProfileLabels(svg, W, padL, padT);
  const guideLine = svg.querySelector('#hoverGuideLine'), guideDot = svg.querySelector('#hoverGuideDot');
  const hide = () => { guideLine.setAttribute('visibility', 'hidden'); guideDot.setAttribute('visibility', 'hidden'); tooltip.classList.add('hidden'); };
  const show = (clientX) => {
    const rect = svg.getBoundingClientRect();
    const mx = (clientX - rect.left) * (W / rect.width);
    if (mx < padL || mx > W - padR) { hide(); return; }
    let near = dense[0], best = Infinity;
    for (const s of dense) { const d = Math.abs(s.x - mx); if (d < best) { best = d; near = s; } }
    let wpLabel = '';
    for (const q of pts) if (q[2] && Math.abs(q[0] - near.km) <= maxKm * 0.04) { wpLabel = ` • <strong class="text-emerald-400">${escapeHtml(q[2])}</strong>`; break; }
    guideLine.setAttribute('x1', near.x); guideLine.setAttribute('x2', near.x); guideLine.setAttribute('visibility', 'visible');
    guideDot.setAttribute('cx', near.x); guideDot.setAttribute('cy', near.y); guideDot.setAttribute('visibility', 'visible');
    tooltip.innerHTML = `Dystans: <strong>${near.km.toFixed(2)} km</strong> • Wysokość ${variant.gps ? '' : '≈ '}<strong>${Math.round(near.el)} m n.p.m.</strong>${wpLabel}`;
    tooltip.classList.remove('hidden');
    tooltip.style.left = `${Math.min(Math.max(8, clientX - rect.left - 70), Math.max(8, rect.width - 250))}px`;
    tooltip.style.top = '10px';
  };
  svg.onpointerdown = (e) => { clearTimeout(chartHideTimer); show(e.clientX); };
  svg.onpointermove = (e) => { if (e.pointerType === 'touch' && !e.isPrimary) return; clearTimeout(chartHideTimer); show(e.clientX); };
  svg.onpointerleave = (e) => { if (e.pointerType !== 'touch') hide(); };
  svg.onpointerup = svg.onpointercancel = (e) => { if (e.pointerType === 'touch') { clearTimeout(chartHideTimer); chartHideTimer = setTimeout(hide, 2500); } };
}

const PLAN_FIELDS = { date: 'planDateInput', start: 'planStartInput', url: 'planUrlInput', dist: 'planDistInput', ascent: 'planAscentInput', time: 'planTimeInput', notes: 'planNotesInput' };

const WORKOUT_FIELDS = { dist: 'awDistInput', elev: 'awElevInput', time: 'awTimeInput', kcal: 'awKcalInput', hr: 'awHrInput' };

const readFields = (map) => Object.fromEntries(Object.entries(map).map(([k, id]) => { const v = $(id).value; return [k, (k === 'start' || k === 'time' || k === 'notes' || k === 'url') ? v.trim() : v]; }));

async function savePlanFromInputs() {
  const peakId = appState.activeModalPeakId;
  if (!peakId) return false;
  const plan = readFields(PLAN_FIELDS);
  await updateRecord(appState.activeUserId, peakId, 'plan', r => { r.plan = { ...blankPlan(), ...plan, packed: Array.isArray(r.plan.packed) ? r.plan.packed : [] }; });
  updateStatsPanel(); renderCurrentView();
  return true;
}

async function saveWorkoutFromInputs() {
  const peakId = appState.activeModalPeakId;
  if (!peakId) return false;
  const w = readFields(WORKOUT_FIELDS);
  await updateRecord(appState.activeUserId, peakId, 'workout', r => { r.workout = { ...r.workout, ...w }; });
  updateStatsPanel(); renderCurrentView();
  return true;
}

function scheduleAutosave(sec) {
  autosave.dirty[sec] = true;
  setSaveState('Zapisywanie…');
  clearTimeout(autosave.timers[sec]);
  autosave.timers[sec] = setTimeout(() => runAutosave(sec), 700);
}

async function runAutosave(sec) {
  clearTimeout(autosave.timers[sec]); autosave.timers[sec] = null;
  if (!autosave.dirty[sec]) return;
  if (appState.activeModalPeakId) {
    if (sec === 'plan') await savePlanFromInputs(); else await saveWorkoutFromInputs();
  }
  autosave.dirty[sec] = false;
  setSaveState('Zapisano ✓');
}

async function flushAutosave() {
  for (const sec of ['plan', 'workout']) if (autosave.dirty[sec]) await runAutosave(sec);
}

['input', 'change'].forEach(ev => document.addEventListener(ev, (e) => {
  const sec = e.target && e.target.dataset && e.target.dataset.autosave;
  if (sec) scheduleAutosave(sec);
  if (e.target && e.target.id === 'planDateInput') renderPlanWeather();
  if (e.target && (e.target.id === 'planDateInput' || e.target.id === 'planTimeInput')) renderPackList();
}));

async function saveRoutePlanClick() { await runAutosave('plan'); await savePlanFromInputs(); showToast('Zapisano plan wyprawy!'); setSaveState('Zapisano ✓'); }

async function saveWorkoutClick() { await runAutosave('workout'); await saveWorkoutFromInputs(); showToast('Zapisano parametry treningu!'); setSaveState('Zapisano ✓'); }

async function clearRoutePlan() {
  if (!appState.activeModalPeakId) return;
  if (!(await uiConfirm('Wyczyścić zaplanowaną trasę dla tego szczytu?', { okText: 'Wyczyść', danger: true }))) return;
  autosave.dirty.plan = false; clearTimeout(autosave.timers.plan);
  await updateRecord(appState.activeUserId, appState.activeModalPeakId, 'plan', r => { r.plan = blankPlan(); });
  Object.values(PLAN_FIELDS).forEach(id => { $(id).value = ''; });
  updateStatsPanel(); renderCurrentView();
  showToast('Wyczyszczono plan wyprawy.');
}

function safeHttpUrl(u) { try { const x = new URL(u); return (x.protocol === 'https:' || x.protocol === 'http:') ? x.href : null; } catch (_) { return null; } }

async function openSavedRouteUrl() {
  const raw = $('planUrlInput').value.trim();
  if (!raw) { showToast('Wklej najpierw link do trasy z Mapy.com.'); return; }
  const url = safeHttpUrl(raw);
  if (!url) { await uiAlert('Link musi zaczynać się od https:// lub http://'); return; }
  window.open(url, '_blank', 'noopener,noreferrer');
}

async function copyVariantToPlan() {
  const peak = peakById(appState.activeModalPeakId);
  if (!peak) return;
  if (appState.activeVariantIndex === 'gps') { showToast('Wybierz trasę z listy, żeby skopiować ją do planu.'); return; }
  const v = peak.variants[appState.activeVariantIndex];
  const hasPlan = ['planStartInput', 'planDistInput', 'planAscentInput', 'planTimeInput'].some(id => $(id).value.trim());
  if (hasPlan && !(await uiConfirm('W planie są już wpisane dane (punkt startowy, dystans, podejścia lub czas). Nadpisać je wybranym wariantem?', { okText: 'Nadpisz' }))) return;
  $('planStartInput').value = v.start; $('planDistInput').value = v.dist; $('planAscentInput').value = v.ascent; $('planTimeInput').value = v.time;
  const notes = $('planNotesInput').value;
  if (!notes.includes(v.name)) $('planNotesInput').value = (notes ? notes + '\n' : '') + `Wybrany wariant z Atlasu KGP: ${v.name}`;
  switchModalTab('route');
  await savePlanFromInputs();
  setSaveState('Zapisano ✓');
  showToast(`Skopiowano wariant „${v.name}” do planu. Ustaw datę wyprawy, żeby pinezka na mapie pokazała termin.`);
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371, rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1), dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatDurationSeconds(sec) {
  if (!sec || sec <= 0) return '';
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = Math.floor(sec % 60);
  return [h, m, s].map(n => String(n).padStart(2, '0')).join(':');
}

function parseTrackXml(text) {
  const xml = new DOMParser().parseFromString(text, 'text/xml');
  if (xml.getElementsByTagName('parsererror').length) throw new Error('Plik nie jest poprawnym XML.');
  const raw = [], hrs = [];
  let kcal = 0;
  let trk = Array.from(xml.getElementsByTagName('trkpt'));
  if (!trk.length) trk = Array.from(xml.getElementsByTagName('rtept'));
  if (trk.length) {
    trk.forEach(pt => {
      const lat = parseFloat(pt.getAttribute('lat')), lon = parseFloat(pt.getAttribute('lon'));
      const ele = pt.getElementsByTagName('ele')[0], tm = pt.getElementsByTagName('time')[0];
      const hr = pt.getElementsByTagNameNS('*', 'hr')[0] || pt.getElementsByTagName('hr')[0];
      if (!isNaN(lat) && !isNaN(lon)) raw.push({ lat, lon, ele: ele ? parseFloat(ele.textContent) : null, time: tm ? new Date(tm.textContent).getTime() : null });
      if (hr && !isNaN(parseInt(hr.textContent, 10))) hrs.push(parseInt(hr.textContent, 10));
    });
  } else {
    Array.from(xml.getElementsByTagName('Trackpoint')).forEach(pt => {
      const la = pt.getElementsByTagName('LatitudeDegrees')[0], lo = pt.getElementsByTagName('LongitudeDegrees')[0];
      const al = pt.getElementsByTagName('AltitudeMeters')[0], tm = pt.getElementsByTagName('Time')[0];
      const hv = pt.getElementsByTagName('HeartRateBpm')[0]?.getElementsByTagName('Value')[0];
      if (la && lo) {
        const lat = parseFloat(la.textContent), lon = parseFloat(lo.textContent);
        if (!isNaN(lat) && !isNaN(lon)) raw.push({ lat, lon, ele: al ? parseFloat(al.textContent) : null, time: tm ? new Date(tm.textContent).getTime() : null });
      }
      if (hv && !isNaN(parseInt(hv.textContent, 10))) hrs.push(parseInt(hv.textContent, 10));
    });
    Array.from(xml.getElementsByTagName('Calories')).forEach(c => { const v = parseInt(c.textContent, 10); if (!isNaN(v)) kcal += v; });
  }
  return { raw, hrs, kcal };
}

function summarizeTrack({ raw, hrs, kcal }) {
  let dist = 0, ascent = 0, moving = 0, lastEle = raw[0].ele;
  for (let i = 1; i < raw.length; i++) {
    const p1 = raw[i - 1], p2 = raw[i];
    const seg = haversineKm(p1.lat, p1.lon, p2.lat, p2.lon);
    dist += seg;
    if (p2.ele !== null && !isNaN(p2.ele) && lastEle !== null && !isNaN(lastEle)) {
      const d = p2.ele - lastEle;
      if (Math.abs(d) >= 2.5) { if (d > 0) ascent += d; lastEle = p2.ele; }
    } else if (p2.ele !== null && !isNaN(p2.ele)) lastEle = p2.ele;
    if (p1.time && p2.time) {
      const dt = (p2.time - p1.time) / 1000;
      if (dt > 0 && dt < 300 && ((seg / dt) * 3600) >= 0.4) moving += dt;
    }
  }
  const f = raw[0], l = raw[raw.length - 1];
  if (moving === 0 && f.time && l.time) moving = (l.time - f.time) / 1000;
  const step = Math.max(1, Math.floor(raw.length / 260));
  const track = raw.filter((_, i) => i % step === 0 || i === raw.length - 1).map(p => (p.ele !== null && !isNaN(p.ele))
    ? [Number(p.lat.toFixed(5)), Number(p.lon.toFixed(5)), Math.round(p.ele)] : [Number(p.lat.toFixed(5)), Number(p.lon.toFixed(5))]);
  return { dist, ascent, moving, track, hr: hrs.length ? Math.round(hrs.reduce((a, b) => a + b, 0) / hrs.length) : 0, kcal, points: raw.length };
}

async function handleGpxTcxUpload(event) {
  const file = event.target.files?.[0];
  const input = event.target;
  if (!file) return;
  try {
    if (file.size > 25 * 1024 * 1024) throw new Error('Plik jest za duży (limit 25 MB).');
    const text = await file.text();
    const parsed = parseTrackXml(text);
    if (parsed.raw.length < 2) throw new Error('Nie znaleziono punktów GPS w pliku.');
    const s = summarizeTrack(parsed);
    const peakId = appState.activeModalPeakId;
    if (!peakId) return;
    const cur = readFields(WORKOUT_FIELDS);
    const w = {
      dist: s.dist.toFixed(2), elev: String(Math.round(s.ascent)),
      time: s.moving > 0 ? formatDurationSeconds(s.moving) : cur.time,
      kcal: s.kcal > 0 ? String(s.kcal) : cur.kcal, hr: s.hr > 0 ? String(s.hr) : cur.hr
    };
    autosave.dirty.workout = false; clearTimeout(autosave.timers.workout);
    await updateRecord(appState.activeUserId, peakId, 'workout', r => { r.workout = { ...r.workout, ...w, trackPoints: s.track }; });
    refreshOpenPeakModalInputs(true);
    updateStatsPanel(); renderCurrentView();
    showToast(`Zaimportowano ślad GPS (${s.points} pkt) i zapisano trening.`);
  } catch (err) {

    await uiAlert('Błąd podczas odczytu pliku GPX/TCX: ' + (err.message || err));
  } finally { input.value = ''; }
}

const xmlEsc = (s) => String(s ?? '').replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));

function buildGpx(peak, pts) {
  const trkpts = pts.map(p => `      <trkpt lat="${p[0]}" lon="${p[1]}">${p[2] !== undefined ? `<ele>${p[2]}</ele>` : ''}</trkpt>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="KGP Tracker Atlas" xmlns="http://www.topografix.com/GPX/1/1" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd">
  <metadata><name>${xmlEsc(peak.name)}</name></metadata>
  <trk>
    <name>${xmlEsc(peak.name)}</name>
    <trkseg>
${trkpts}
    </trkseg>
  </trk>
</gpx>`;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function exportSavedTrackAsGpx() {
  const peakId = appState.activeModalPeakId;
  if (!peakId) return;
  const peak = peakById(peakId), rec = getRecord(appState.activeUserId, peakId);
  const pts = rec.workout.trackPoints || [];
  if (pts.length < 2) return;
  downloadBlob(new Blob([buildGpx(peak, pts)], { type: 'application/gpx+xml' }), `KGP_${peakId}.gpx`);
}

function renderGpxSvgTrack(points) {
  const box = $('gpxSvgContainer'), label = $('gpxTrackStatsLabel'), expBtn = $('exportGpxBtn');
  if (!points || points.length < 2) {
    box.textContent = 'Brak zaimportowanego śladu GPX/TCX'; label.textContent = ''; expBtn.classList.add('hidden'); return;
  }
  expBtn.classList.remove('hidden');
  label.textContent = `${points.length} pkt śladu`;
  const lats = points.map(p => p[0]), lons = points.map(p => p[1]);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats), minLon = Math.min(...lons), maxLon = Math.max(...lons);
  const W = 340, H = 210, pad = 20;
  const latSpan = Math.max(0.0005, maxLat - minLat), lonSpan = Math.max(0.0005, maxLon - minLon);
  const cosLat = Math.cos(((minLat + maxLat) / 2) * (Math.PI / 180));
  const adj = lonSpan * cosLat;
  const scale = Math.min((W - 2 * pad) / adj, (H - 2 * pad) / latSpan);
  const offX = (W - adj * scale) / 2, offY = (H - latSpan * scale) / 2;
  const xy = points.map(p => [offX + (p[1] - minLon) * cosLat * scale, H - (offY + (p[0] - minLat) * scale)]);
  const d = xy.map((c, i) => `${i ? 'L' : 'M'}${c[0].toFixed(1)},${c[1].toFixed(1)}`).join(' ');
  const s = xy[0], e = xy[xy.length - 1];
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="w-full h-full" role="img" aria-label="Ślad GPS treningu">
    <path d="${d}" fill="none" style="stroke:var(--chart-track)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${s[0]}" cy="${s[1]}" r="5" fill="#10b981" style="stroke:var(--chart-stroke)" stroke-width="2"><title>Start</title></circle>
    <circle cx="${e[0]}" cy="${e[1]}" r="5" fill="#facc15" style="stroke:var(--chart-stroke)" stroke-width="2"><title>Meta</title></circle></svg>`;
}

async function renderFitnessScreenshot(rec) {
  const box = $('fitnessScreenshotBox'), rem = $('removeScreenshotBtn');
  const metaId = rec && rec.workout && rec.workout.screenshotPhotoId;
  const meta = metaId ? appState.photos.find(p => p.id === metaId) : null;
  if (!meta) { box.textContent = 'Brak zrzutu z Apple Fitness'; rem.classList.add('hidden'); return; }
  rem.classList.remove('hidden');
  if (box.dataset.pid === metaId && box.querySelector('img')) return;
  box.dataset.pid = metaId;
  box.textContent = 'Wczytywanie…';
  const du = await loadPhotoData(metaId);
  if (box.dataset.pid !== metaId) return;
  if (!du) { box.textContent = 'Połącz się z internetem, aby wyświetlić zrzut.'; return; }
  box.textContent = '';
  const img = document.createElement('img');
  img.src = du; img.alt = 'Zrzut ekranu z Apple Fitness'; img.className = 'w-full h-full object-contain cursor-zoom-in';
  img.onclick = () => openLightbox(du, 'Zrzut ekranu Apple Fitness');
  box.appendChild(img);
}

async function handleFitnessScreenshot(event) {
  const file = event.target.files?.[0], input = event.target;
  if (!file) return;
  try {
    const peakId = appState.activeModalPeakId;
    if (!peakId) return;
    const dataUrl = await compressForUpload(file, 850, 0.72);
    const old = getRecord(appState.activeUserId, peakId).workout.screenshotPhotoId;
    const meta = await createPhotoLocal({ userId: appState.activeUserId, peakId, kind: 'fitness', caption: 'Zrzut z Fitness', dataUrl });
    await updateRecord(appState.activeUserId, peakId, 'workout', r => { r.workout.screenshotPhotoId = meta.id; });
    if (old) await deletePhotoLocal(old);
    $('fitnessScreenshotBox').dataset.pid = '';
    refreshOpenPeakModalInputs();
  } catch (err) {  await uiAlert('Nie udało się przetworzyć obrazu.'); }
  finally { input.value = ''; }
}

async function removeFitnessScreenshot() {
  const peakId = appState.activeModalPeakId;
  if (!peakId) return;
  const old = getRecord(appState.activeUserId, peakId).workout.screenshotPhotoId;
  await updateRecord(appState.activeUserId, peakId, 'workout', r => { r.workout.screenshotPhotoId = ''; });
  if (old) await deletePhotoLocal(old);
  $('fitnessScreenshotBox').dataset.pid = '';
  refreshOpenPeakModalInputs();
}

async function clearWorkoutData() {
  const peakId = appState.activeModalPeakId;
  if (!peakId) return;
  if (!(await uiConfirm('Usunąć wszystkie dane treningowe i ślad GPX dla tego szczytu?', { okText: 'Usuń', danger: true }))) return;
  autosave.dirty.workout = false; clearTimeout(autosave.timers.workout);
  const old = getRecord(appState.activeUserId, peakId).workout.screenshotPhotoId;
  await updateRecord(appState.activeUserId, peakId, 'workout', r => { r.workout = blankWorkout(); });
  if (old) await deletePhotoLocal(old);
  $('fitnessScreenshotBox').dataset.pid = '';
  refreshOpenPeakModalInputs(true); updateStatsPanel(); renderCurrentView();
  showToast('Usunięto dane treningu.');
}

function compressImageFile(file, maxDim, quality) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) { height = Math.round((height * maxDim) / width); width = maxDim; }
        else { width = Math.round((width * maxDim) / height); height = maxDim; }
      }
      const c = document.createElement('canvas'); c.width = width; c.height = height;
      const ctx = c.getContext('2d'); ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, width, height); ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Nie można odczytać obrazu')); };
    img.src = url;
  });
}

async function compressForUpload(file, maxDim, quality) {
  const attempts = [[maxDim, quality], [Math.round(maxDim * 0.85), quality - 0.1], [Math.round(maxDim * 0.7), quality - 0.2]];
  for (const [d, q] of attempts) {
    const du = await compressImageFile(file, d, Math.max(0.3, q));
    if (du.length <= PHOTO_MAX_CHARS) return du;
  }
  throw new Error('Zdjęcie jest zbyt duże nawet po kompresji.');
}

async function handleGalleryUpload(event) {
  const files = Array.from(event.target.files || []), input = event.target;
  const peakId = appState.activeModalPeakId;
  if (!peakId || !files.length) return;
  showToast(`Kompresja i zapisywanie ${files.length} zdjęć...`);
  let ok = 0;
  for (const file of files) {
    try {
      const dataUrl = await compressForUpload(file, 1000, 0.7);
      await createPhotoLocal({ userId: appState.activeUserId, peakId, kind: 'gallery', caption: file.name.replace(/\.[^.]+$/, ''), dataUrl });
      ok++;
    } catch (err) {  }
  }
  input.value = '';
  renderPeakPhotosGallery(); updateStatsPanel(); renderCurrentView();
  showToast(ok === files.length ? 'Dodano zdjęcia.' : `Dodano ${ok} z ${files.length} zdjęć (reszty nie udało się przetworzyć).`);
}

function renderPeakPhotosGallery() {
  const peakId = appState.activeModalPeakId, uid = appState.activeUserId;
  const list = userPhotos(uid, peakId, 'gallery').sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
  $('modalPhotosCountBadge').textContent = list.length;
  const grid = $('peakPhotosGrid');
  grid.innerHTML = '';
  if (!list.length) {
    grid.innerHTML = '<div class="col-span-full bg-slate-950/50 border border-dashed border-slate-800 rounded-xl p-8 text-center text-xs text-slate-400">Brak zdjęć dla tego szczytu. Dodaj zdjęcie z tabliczką szczytową!</div>';
    return;
  }
  list.forEach(ph => {
    const item = document.createElement('div');
    item.className = 'group relative aspect-square bg-slate-950 border border-slate-800 rounded-xl overflow-hidden flex flex-col';
    item.dataset.photoId = ph.id;
    const img = document.createElement('img');
    img.alt = ph.caption || 'Zdjęcie'; img.className = 'w-full h-full object-cover cursor-zoom-in transition duration-300 group-hover:scale-105';
    img.style.opacity = '0.35';
    loadPhotoData(ph.id).then(du => {
      if (!du) { img.removeAttribute('src'); item.title = 'Połącz się z internetem, aby wyświetlić zdjęcie'; return; }
      img.src = du; img.style.opacity = '1';
      img.onclick = () => openLightbox(du, `${ph.caption || ''} (${formatDatePL((ph.createdAt || '').slice(0, 10))})`);
    });
    const cap = document.createElement('button');
    cap.type = 'button'; cap.title = 'Kliknij, aby zmienić opis zdjęcia';
    cap.className = 'absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/85 via-black/50 to-transparent px-2.5 py-2 min-h-[36px] text-left text-xs text-slate-100 truncate hover:text-emerald-300';
    cap.textContent = ph.caption || 'Dodaj podpis...';
    cap.onclick = async (e) => {
      e.stopPropagation();
      const next = await uiPrompt('Podpis zdjęcia (np. Tabliczka szczytowa):', ph.caption || '', 'Podpis zdjęcia');
      if (next === null) return;
      await patchPhoto(ph.id, { caption: next.trim().slice(0, 200), updatedAt: nowIso() }, true);
      renderPeakPhotosGallery();
    };
    const del = document.createElement('button');
    del.type = 'button'; del.textContent = '✕'; del.title = 'Usuń zdjęcie'; del.setAttribute('aria-label', `Usuń zdjęcie ${ph.caption || ''}`);
    del.className = 'absolute top-1.5 right-1.5 w-10 h-10 rounded-lg bg-slate-950/80 text-rose-400 hover:bg-rose-500 hover:text-white text-sm font-bold opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition';
    del.onclick = async (e) => { e.stopPropagation(); await deleteGalleryPhoto(ph.id); };
    const editable = canEditUser(ph.userId);
    if (!editable) { cap.disabled = true; cap.title = ''; cap.textContent = ph.caption || ''; }
    const isCover = coverPhotoFor(ph.userId, ph.peakId)?.id === ph.id;
    const star = document.createElement('button');
    star.type = 'button';
    star.textContent = isCover ? '★' : '☆';
    star.title = isCover ? 'Okładka kafelka' : 'Ustaw jako okładkę kafelka';
    star.setAttribute('aria-label', star.title); star.setAttribute('aria-pressed', String(isCover));
    star.className = `absolute top-1.5 left-1.5 w-10 h-10 rounded-lg bg-slate-950/80 text-lg ${isCover ? 'text-amber-400' : 'text-slate-200 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100'} transition`;
    star.onclick = async (e) => { e.stopPropagation(); if (!isCover) await setCoverPhoto(ph); };
    const proof = document.createElement('button');
    proof.type = 'button';
    proof.className = 'proof-badge';
    proof.textContent = ph.proof ? '📄 Do zgłoszenia' : '📄';
    proof.title = ph.proof ? 'To zdjęcie trafi do zgłoszenia KGP – kliknij, aby odznaczyć' : 'Wybierz to zdjęcie do zgłoszenia KGP (np. z tabliczką szczytową)';
    proof.setAttribute('aria-label', ph.proof ? 'Zdjęcie wybrane do zgłoszenia KGP' : 'Wybierz zdjęcie do zgłoszenia KGP');
    proof.setAttribute('aria-pressed', String(!!ph.proof));
    proof.onclick = async (e) => { e.stopPropagation(); await patchPhoto(ph.id, { proof: !ph.proof, updatedAt: nowIso() }, true); renderPeakPhotosGallery(); updateStatsPanel(); renderCurrentView(); };
    item.appendChild(img); item.appendChild(cap);
    if (editable) { item.appendChild(del); item.appendChild(star); item.appendChild(proof); }
    else {
      if (isCover) { star.disabled = true; item.appendChild(star); }
      if (ph.proof) { proof.disabled = true; item.appendChild(proof); }
    }
    grid.appendChild(item);
  });
}

async function setCoverPhoto(ph) {
  const now = nowIso();
  for (const p of userPhotos(ph.userId, ph.peakId, 'gallery')) {
    if (p.id !== ph.id && p.cover) await patchPhoto(p.id, { cover: false, updatedAt: now }, true);
  }
  await patchPhoto(ph.id, { cover: true, updatedAt: now }, true);
  renderPeakPhotosGallery(); updateStatsPanel(); renderCurrentView();
  showToast('Ustawiono okładkę kafelka.');
}

async function deleteGalleryPhoto(id) {
  if (!(await uiConfirm('Usunąć to zdjęcie z galerii?', { okText: 'Usuń', danger: true }))) return;
  await deletePhotoLocal(id);
  renderPeakPhotosGallery(); updateStatsPanel(); renderCurrentView();
  showToast('Usunięto zdjęcie.');
}

function openLightbox(src, caption = '') {
  $('lightboxImg').src = src;
  $('lightboxCaption').textContent = caption;
  openOverlayModal('lightboxModal');
}

function closeLightbox() { $('lightboxImg').src = ''; closeOverlayModal('lightboxModal'); }

async function ensureLocalPhotoData() {
  const missing = appState.photos.filter(p => !appState.photoDataIds.has(p.id));
  if (!missing.length) return 0;
  if (!cloudReady()) return missing.length;
  showToast(`Pobieram ${missing.length} zdjęć…`);
  await Promise.all(missing.map(p => loadPhotoData(p.id)));
  return appState.photos.filter(p => !appState.photoDataIds.has(p.id)).length;
}

async function buildBackupObject(withPhotos) {
  const users = (await idbGetAll('users')).map(toWire);
  const records = (await idbGetAll('records')).map(r => toWire(normRecord(r)));
  const metas = (await idbGetAll('photos')).map(toWire);
  const photos = [];
  for (const m of metas) {
    if (withPhotos) { const row = await idbGet('photoData', m.id); photos.push(row ? { ...m, dataUrl: row.dataUrl } : m); }
    else if (m.kind !== 'fitness' || true) photos.push(m);
  }
  return { app: APP_ID, version: APP_VERSION, exportedAt: nowIso(), withPhotos: !!withPhotos, activeUserId: appState.activeUserId, users, records, photos, deletedIds: appState.deletedIds };
}

async function buildBackupPayloadString() {
  const withPhotos = !$('backupNoPhotos').checked;
  if (withPhotos) {
    const missing = await ensureLocalPhotoData();
    if (missing > 0 && !(await uiConfirm(`Nie udało się pobrać ${missing} zdjęć. Zapisać kopię bez nich?`, { okText: 'Zapisz bez nich' }))) return null;
  }
  return JSON.stringify(await buildBackupObject(withPhotos));
}

async function openBackupModal() { openOverlayModal('backupModal'); }

function closeBackupModal() { closeOverlayModal('backupModal'); }

async function exportBackupJSON() {
  const s = await buildBackupPayloadString();
  if (s === null) return;
  downloadBlob(new Blob([s], { type: 'application/json' }), `KGP_Backup_${todayLocalISO()}.json`);
  showToast('Pobrano kopię zapasową.');
}

function normalizeImport(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('To nie jest kopia zapasowa aplikacji KGP.');
  if (data.app !== APP_ID) throw new Error('Plik nie pochodzi z tej aplikacji (nieprawidłowe pole „app”).');
  if (!Array.isArray(data.users) || !data.users.length || !Array.isArray(data.records)) throw new Error('Kopia musi zawierać niepustą listę użytkowników i listę wpisów.');
  const now = nowIso();
  const idOk = (s) => typeof s === 'string' && /^[\w.\-]{1,100}$/.test(s);
  const users = [], userIds = new Set();
  for (const u of data.users) {
    if (!u || !idOk(u.id) || typeof u.name !== 'string' || userIds.has(u.id)) continue;
    userIds.add(u.id);
    users.push({ id: u.id, name: u.name.trim().slice(0, 40) || 'Bez nazwy', color: safeColor(u.color), goals: sanitizeGoals(u.goals), createdAt: String(u.createdAt || now), updatedAt: String(u.updatedAt || now) });
  }
  if (!users.length) throw new Error('Żaden użytkownik w kopii nie ma poprawnego formatu.');
  const records = []; let droppedRecords = 0; const photos = []; const photoData = [];
  const validPeak = new Set(KGP_PEAKS.map(p => p.id));
  for (const r of data.records) {
    if (!r || !userIds.has(r.userId) || !validPeak.has(r.peakId) || r.key !== `${r.userId}__${r.peakId}`) { droppedRecords++; continue; }
    const wk = (r.workout && typeof r.workout === 'object') ? { ...r.workout } : {};
    const legacyShot = wk.screenshotDataUrl; delete wk.screenshotDataUrl;
    const track = Array.isArray(wk.trackPoints) ? wk.trackPoints.filter(p => Array.isArray(p) && p.length >= 2 && p.slice(0, 3).every(n => typeof n === 'number' && isFinite(n))).slice(0, 2000).map(p => p.slice(0, 3)) : [];
    const rec = normRecord({
      ...r, companions: (Array.isArray(r.companions) ? r.companions : []).filter(idOk),
      plan: (r.plan && typeof r.plan === 'object') ? r.plan : {},
      workout: { ...blankWorkout(), ...wk, trackPoints: track, screenshotPhotoId: idOk(wk.screenshotPhotoId) ? wk.screenshotPhotoId : '' }
    });
    if (typeof legacyShot === 'string' && legacyShot.startsWith('data:image/') && legacyShot.length <= PHOTO_MAX_CHARS) {
      const id = 'phfit_' + Date.now() + '_' + rand(5);
      photos.push({ id, userId: r.userId, peakId: r.peakId, kind: 'fitness', caption: 'Zrzut z Fitness', createdAt: rec.updatedAt || now, updatedAt: rec.updatedAt || now, size: legacyShot.length, remote: false, needsUpload: true });
      photoData.push({ id, dataUrl: legacyShot });
      rec.workout.screenshotPhotoId = id;
    }
    records.push(rec);
  }
  let droppedPhotos = 0;
  for (const p of (Array.isArray(data.photos) ? data.photos : [])) {
    if (!p || !idOk(p.id) || !userIds.has(p.userId) || !validPeak.has(p.peakId)) { droppedPhotos++; continue; }
    const has = typeof p.dataUrl === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(p.dataUrl.slice(0, 40)) && p.dataUrl.length <= PHOTO_MAX_CHARS;
    if (typeof p.dataUrl === 'string' && !has) { droppedPhotos++; continue; }
    if (photos.some(x => x.id === p.id)) continue;
    photos.push({ id: p.id, userId: p.userId, peakId: p.peakId, kind: p.kind === 'fitness' ? 'fitness' : 'gallery', caption: String(p.caption || '').slice(0, 200), cover: !!p.cover, proof: !!p.proof, createdAt: String(p.createdAt || now), updatedAt: String(p.updatedAt || p.createdAt || now), size: has ? p.dataUrl.length : (Number(p.size) || 0), remote: false, needsUpload: has });
    if (has) photoData.push({ id: p.id, dataUrl: p.dataUrl });
  }
  const deletedIds = {};
  if (data.deletedIds && typeof data.deletedIds === 'object') for (const [k, v] of Object.entries(data.deletedIds)) if (idOk(k) && tsOf(v)) deletedIds[k] = String(v);
  const activeUserId = userIds.has(data.activeUserId) ? data.activeUserId : users[0].id;
  return { users, records, photos, photoData, deletedIds, activeUserId, droppedRecords, droppedPhotos };
}

async function applyImportedDataObject(data) {
  if (cloudReady() && !isAdmin()) { await uiAlert('Wczytywanie kopii zapasowej jest dostępne dla administratora ekipy.'); return; }
  let imp;
  try { imp = normalizeImport(data); } catch (e) { await uiAlert(e.message, 'Nieprawidłowa kopia'); return; }
  const cloudInfo = cloudReady() ? '\n\nDane zostaną zastąpione u CAŁEJ EKIPY (poprzednia wersja zostanie zachowana na serwerze).' : '';
  const dropInfo = (imp.droppedRecords || imp.droppedPhotos) ? `\n(Pominięto niepoprawne: wpisy ${imp.droppedRecords}, zdjęcia ${imp.droppedPhotos}.)` : '';
  if (!(await uiConfirm(`Wczytać i ZASTĄPIĆ bazę tą kopią?\n${imp.users.length} użytkowników, ${imp.records.length} wpisów, ${imp.photos.length} zdjęć.${dropInfo}${cloudInfo}`, { okText: 'Zastąp dane', danger: true }))) return;
  await flushAutosave();
  await withLock(async () => {
    const oldUsers = await idbGetAll('users'), oldRecs = await idbGetAll('records'), oldPhotos = await idbGetAll('photos');
    const keep = new Set([...imp.users.map(u => u.id), ...imp.records.map(r => r.key), ...imp.photos.map(p => p.id)]);
    const del = { ...imp.deletedIds };
    const t = nowIso();
    [...oldUsers.map(u => u.id), ...oldRecs.map(r => r.key), ...oldPhotos.map(p => p.id)].forEach(id => { if (!keep.has(id)) del[id] = t; });
    keep.forEach(id => { delete del[id]; });
    await idbBatch(['users', 'records', 'photos', 'photoData', 'meta'], async (tx) => {
      for (const s of ['users', 'records', 'photos', 'photoData']) await tx.clear(s);
      for (const u of imp.users) await tx.put('users', u);
      for (const r of imp.records) await tx.put('records', r);
      for (const p of imp.photos) await tx.put('photos', p);
      for (const d of imp.photoData) await tx.put('photoData', d);
      await tx.put('meta', { key: 'deletedIds', value: del });
      await tx.put('meta', { key: 'activeUserId', value: imp.activeUserId });
    });
    appState.deletedIds = del; appState.dirty = {}; appState.activeUserId = imp.activeUserId;
    await persistDirty();
    await reloadAllRecords();
  });
  renderUserSelect(); updateStatsPanel(); renderCurrentView(); closeBackupModal();
  if (cloudReady()) {
    try { await cloudReplaceAll(); showToast('Wczytano kopię zapasową.'); }
    catch (e) { await markAllDirty(); updateCloudIndicator('error', e.message); showToast('Kopia wczytana na tym urządzeniu, ale serwer nie odpowiada: ' + e.message); }
  } else { await markAllDirty(); showToast('Zaimportowano kopię zapasową.'); }
  refreshAfterDataChange();
}

async function importBackupJSON(event) {
  const file = event.target.files?.[0], input = event.target;
  if (!file) return;
  try {
    if (file.size > 200 * 1024 * 1024) throw new Error('Plik jest za duży.');
    await applyImportedDataObject(JSON.parse(await file.text()));
  } catch (err) { await uiAlert('Błąd podczas odczytu pliku JSON: ' + (err.message || err)); }
  finally { input.value = ''; }
}
