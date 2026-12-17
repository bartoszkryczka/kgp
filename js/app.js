// Start aplikacji, ekipa, statystyki, lista szczytów, mapa.
function applyTheme(t) {
  document.documentElement.classList.toggle('light', t === 'light');
  const b = $('themeToggleBtn');
  if (b) b.textContent = t === 'light' ? '🌙 Motyw ciemny' : '☀️ Motyw jasny';
  try { localStorage.setItem('kgp_theme', t); } catch (_) {  }
}

function loadTheme() {
  let t = 'dark';
  try { t = localStorage.getItem('kgp_theme') || 'dark'; } catch (_) {  }
  applyTheme(t);
}

function toggleTheme() { applyTheme(document.documentElement.classList.contains('light') ? 'dark' : 'light'); }

async function migrateLegacyScreenshots() {

  let moved = 0;
  for (const raw of await idbGetAll('records')) {
    const du = raw.workout && raw.workout.screenshotDataUrl;
    if (!du) continue;
    const id = 'phfit_' + raw.key;
    const now = nowIso();
    if (typeof du === 'string' && du.startsWith('data:image/') && du.length <= PHOTO_MAX_CHARS) {
      await idbBatch(['photos', 'photoData'], async (tx) => {
        await tx.put('photoData', { id, dataUrl: du });
        await tx.put('photos', { id, userId: raw.userId, peakId: raw.peakId, kind: 'fitness', caption: 'Zrzut z Fitness', createdAt: raw.updatedAt || now, updatedAt: raw.updatedAt || now, size: du.length, remote: false, needsUpload: true });
      });
      markDirty('p', id, now);
    }
    const wk = { ...raw.workout, screenshotPhotoId: (typeof du === 'string' && du.startsWith('data:image/')) ? id : '' };
    delete wk.screenshotDataUrl;
    await idbPut('records', { ...raw, workout: wk });
    markDirty('r', raw.key, now);
    moved++;
  }
  return moved;
}

async function initApp() {
  document.querySelectorAll('[data-total]').forEach(el => { el.textContent = PEAK_COUNT; });
  loadTheme();
  try { await openDatabase(); } catch (e) {

    memMode = true;
    const b = $('storageBanner');
    b.textContent = 'Ta przeglądarka nie pozwala zapisywać danych na urządzeniu – zmiany, których nie zdążysz zapisać na serwerze, przepadną po zamknięciu karty.';
    b.classList.remove('hidden');
  }
  if (!memMode && navigator.storage && navigator.storage.persist) { navigator.storage.persist().catch(() => { }); }

  appState.cloudUrl = await metaGet('cloudUrl', '') || CLOUD_URL_DEFAULT;
  appState.session = await metaGet('session', '');
  appState.account = await metaGet('account', null);
  appState.claimed = new Set(await metaGet('claimed', []));
  appState.lastRev = await metaGet('lastRev', 0);
  appState.lastSyncAt = await metaGet('lastSyncAt', null);
  appState.dirty = await metaGet('dirty', {});
  appState.deletedIds = await metaGet('deletedIds', {});

  await migrateLegacyScreenshots();

  for (const u of await idbGetAll('users')) if (u.placeholder) await idbDelete('users', u.id);
  await reloadAllRecords();
  if (!(await metaGet('v4migrated', false))) {
    if (appState.users.length || Object.keys(appState.records).length || appState.photos.length) await markAllDirty();
    await metaSet('v4migrated', true);
  }
  bindGlobalListeners();
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && window.top === window.self) { navigator.serviceWorker.register('sw.js').catch(() => { }); }

  if (!appState.session || !appState.account) { showAuthScreen(); return; }
  await enterApp();
  await pickUpSharedFiles();
  syncNow();
}

async function enterApp() {
  $('authScreen').classList.add('hidden');
  $('appShell').classList.remove('hidden');
  const activeId = await metaGet('activeUserId', null);
  const mine = appState.account && appState.account.userId;
  appState.activeUserId = (activeId && appState.users.some(u => u.id === activeId)) ? activeId : (mine || (appState.users[0] && appState.users[0].id) || null);
  applyAccountUi();
  renderUserSelect();
  updateStatsPanel();
  let v = 'szczyty';
  try { v = sessionStorage.getItem('kgp_view') || 'szczyty'; } catch (_) {  }
  showView(v, { keepScroll: true });
  updateCloudIndicator();
}

function applyAccountUi() {
  const a = appState.account;
  document.body.classList.toggle('is-admin', isAdmin());
  if (!a) return;
  const me = appState.users.find(u => u.id === a.userId);
  const name = me ? me.name : a.login;
  $('userMenuName').textContent = name;
  const av = $('userMenuAvatar');
  av.textContent = name.slice(0, 1).toUpperCase();
  av.style.background = safeColor(me && me.color); av.style.color = inkOn(me && me.color);
  $('userMenuInfo').textContent = `Zalogowano jako ${a.login}${a.role === 'admin' ? ' · administrator' : ''}`;
  const viewed = appState.users.find(u => u.id === appState.activeUserId);
  const ro = !!(viewed && !canEditUser(viewed.id));
  const banner = $('roBanner');
  banner.classList.toggle('hidden', !ro);
  banner.textContent = ro ? `Przeglądasz dziennik: ${viewed.name} (tylko podgląd)` : '';
}

function bindGlobalListeners() {
  window.addEventListener('online', () => { if (cloudReady()) syncNow(); });
  document.addEventListener('click', (e) => { const m = $('userMenu'); if (m && !m.classList.contains('hidden') && !e.target.closest('#userMenu') && !e.target.closest('#userMenuBtn')) closeUserMenu(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushAutosave();
    else if (cloudReady() && !syncCtl.running) {
      const age = appState.lastSyncAt ? Date.now() - tsOf(appState.lastSyncAt) : Infinity;
      if (hasDirty() || age > 20000) syncNow();
    }
  });
  window.addEventListener('pagehide', () => { flushAutosave(); });
  window.addEventListener('beforeunload', (e) => {
    if (syncCtl.running) { e.preventDefault(); e.returnValue = ''; }
  });
  let rz = null;
  window.addEventListener('resize', () => {
    clearTimeout(rz);
    rz = setTimeout(() => { if (appState.activeModalPeakId && !$('tabContent_atlas').classList.contains('hidden')) selectAtlasVariant(appState.activeVariantIndex); }, 150);
  });
}

function renderUserSelect() {
  const sel = $('activeUserSelect');
  sel.innerHTML = '';
  appState.users.forEach(u => {
    const opt = document.createElement('option');
    opt.value = u.id;
    const doneCount = KGP_PEAKS.filter(p => getRecord(u.id, p.id).completed).length;
    opt.textContent = `${u.name} (${doneCount}/${PEAK_COUNT})`;
    if (u.id === appState.activeUserId) opt.selected = true;
    sel.appendChild(opt);
  });
  sel.onchange = async (e) => {
    appState.activeUserId = e.target.value;
    await metaSet('activeUserId', appState.activeUserId);
    applyAccountUi();
    updateStatsPanel();
    renderCurrentView();
  };
}

async function addTeamMember(e) {
  e.preventDefault();
  const nameInput = $('newMemberNameInput'), colorInput = $('newMemberColorInput');
  const name = nameInput.value.trim().slice(0, 40);
  if (!name) return;
  const now = nowIso();
  const u = { id: 'user_' + Date.now() + '_' + rand(4), name, color: safeColor(colorInput.value), createdAt: now, updatedAt: now };
  await withLock(async () => { await idbPut('users', u); appState.users.push(u); markDirty('u', u.id, now); });
  nameInput.value = '';
  renderUserSelect(); renderTeamModalContent(); scheduleSync();
  showToast(`Dodano towarzysza: ${name}`);
}

async function renameUser(userId) {
  const u = appState.users.find(x => x.id === userId);
  if (!u) return;
  const name = await uiPrompt('Nowa nazwa dziennika (imię lub pseudonim):', u.name, 'Zmień nazwę');
  if (name === null) return;
  const clean = name.trim().slice(0, 40);
  if (!clean) return;
  await withLock(async () => {
    const cur = await idbGet('users', userId);
    if (!cur) return;
    const next = { ...cur, name: clean, updatedAt: nowIso() };
    delete next.placeholder;
    await idbPut('users', next);
    markDirty('u', userId, next.updatedAt);
  });
  await reloadAllRecords();
  renderUserSelect(); renderTeamModalContent(); scheduleSync();
}

async function deleteTeamMember(userId) {
  if (appState.users.length <= 1) { await uiAlert('W aplikacji musi pozostać co najmniej jeden dziennik.'); return; }
  const u = appState.users.find(x => x.id === userId);
  if (!u) return;
  const withAccount = appState.claimed.has(userId);
  if (!(await uiConfirm(`Czy na pewno usunąć dziennik „${u.name}” wraz z jego wpisami i zdjęciami?${withAccount ? '\nTen dziennik ma konto – konto też zostanie usunięte.' : ''}`, { okText: 'Usuń', danger: true }))) return;
  for (const rec of Object.values(appState.records)) {
    if (rec.userId !== userId && rec.companions.includes(userId) && canEditUser(rec.userId)) {
      await updateRecord(rec.userId, rec.peakId, 'core', r => { r.companions = r.companions.filter(id => id !== userId); });
    }
  }
  await withLock(async () => {
    await idbDelete('users', userId);
    await markDeleted(userId);
    for (const key of Object.keys(appState.records)) {
      if (appState.records[key].userId !== userId) continue;
      await idbDelete('records', key); await markDeleted(key); delete appState.records[key];
      delete appState.dirty['r:' + key];
    }
    for (const ph of appState.photos.filter(p => p.userId === userId)) {
      await idbDelete('photos', ph.id); await idbDelete('photoData', ph.id); await markDeleted(ph.id);
      delete appState.dirty['p:' + ph.id];
    }
    delete appState.dirty['u:' + userId];
    await persistDirty();
    appState.users = appState.users.filter(x => x.id !== userId);
    appState.photos = appState.photos.filter(p => p.userId !== userId);
  });
  if (appState.activeUserId === userId) { appState.activeUserId = appState.users[0].id; await metaSet('activeUserId', appState.activeUserId); }
  renderUserSelect(); updateStatsPanel(); renderCurrentView(); renderTeamModalContent(); scheduleSync();
  showToast(`Usunięto użytkownika ${u.name}`);
}

function renderTeamModalContent() {
  const container = $('teamMembersContainer');
  container.innerHTML = '';
  appState.users.forEach(u => {
    const donePeaks = KGP_PEAKS.filter(p => getRecord(u.id, p.id).completed);
    const pct = Math.round((donePeaks.length / PEAK_COUNT) * 100);
    const isCurrent = u.id === appState.activeUserId;
    const color = safeColor(u.color);
    const row = document.createElement('div');
    row.className = `p-3.5 rounded-xl border ${isCurrent ? 'bg-slate-800/80 border-emerald-500/50' : 'bg-slate-950/60 border-slate-800'} flex flex-wrap items-center justify-between gap-3`;
    const left = document.createElement('div');
    left.className = 'flex items-center gap-3 min-w-[200px]';
    left.innerHTML = `
      <div class="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm shrink-0" style="background:${color};color:${inkOn(color)}" aria-hidden="true">${escapeHtml(u.name.slice(0, 2).toUpperCase())}</div>
      <div>
        <div class="flex items-center gap-2">
          <strong class="text-sm text-slate-50">${escapeHtml(u.name)}</strong>
          ${isCurrent ? '<span class="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold">Widoczny</span>' : ''}
          ${appState.account && u.id === appState.account.userId ? '<span class="text-xs px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 font-semibold">Ty</span>' : (appState.claimed.has(u.id) ? '' : '<span class="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">bez konta</span>')}
        </div>
        <span class="text-xs text-slate-400">Zdobyto: <strong class="text-slate-200">${donePeaks.length}/${PEAK_COUNT}</strong> (${pct}%) • ${getRankTitle(donePeaks.length)}</span>
      </div>`;
    const mid = document.createElement('div');
    mid.className = 'flex-1 min-w-[140px] max-w-xs';
    mid.innerHTML = `<div class="w-full h-2 bg-slate-800 rounded-full overflow-hidden"><div class="h-full rounded-full transition-all" style="width:${pct}%; background:${color}"></div></div>`;
    const actions = document.createElement('div');
    actions.className = 'flex items-center gap-1.5';
    const mk = (txt, cls, fn, label) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'px-3 py-2 min-h-[44px] rounded-lg text-xs font-semibold ' + cls; b.textContent = txt; b.setAttribute('aria-label', label); b.onclick = fn; actions.appendChild(b); };
    if (!isCurrent) mk('Przełącz', 'bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-slate-700', () => switchUserFromTeamModal(u.id), `Przełącz dziennik na ${u.name}`);
    const mine = appState.account && u.id === appState.account.userId;
    if (canEditUser(u.id)) mk('Zmień nazwę', 'text-slate-300 hover:bg-slate-800', () => renameUser(u.id), `Zmień nazwę dziennika ${u.name}`);
    if (isAdmin() && appState.claimed.has(u.id) && !mine) mk('Nowe hasło', 'text-amber-400 hover:bg-amber-500/10', () => adminResetPassword(u.id), `Ustaw nowe hasło dla ${u.name}`);
    if (!mine && appState.users.length > 1 && (isAdmin() || !appState.claimed.has(u.id))) mk('Usuń', 'text-rose-400 hover:bg-rose-500/10', () => deleteTeamMember(u.id), `Usuń dziennik ${u.name}`);
    row.appendChild(left); row.appendChild(mid); row.appendChild(actions);
    container.appendChild(row);
  });

  const matrix = $('teamPeaksMatrix');
  matrix.innerHTML = '';
  let allTogetherCount = 0;
  [...KGP_PEAKS].sort((a, b) => b.height - a.height).forEach(peak => {
    const conquerors = appState.users.filter(u => getRecord(u.id, peak.id).completed);
    if (conquerors.length === appState.users.length) allTogetherCount++;
    const item = document.createElement('div');
    item.className = 'py-2 px-1 flex items-center justify-between gap-2';
    const badges = conquerors.length
      ? conquerors.map(u => `<span class="px-2 py-0.5 rounded-full text-xs font-bold" style="background:${safeColor(u.color)};color:${inkOn(u.color)}">${escapeHtml(u.name)}</span>`).join('')
      : '<span class="text-slate-400">Nikt jeszcze nie zdobył</span>';
    item.innerHTML = `<div><strong class="text-slate-200">${escapeHtml(peak.name)}</strong><span class="text-slate-400 ml-1">(${peak.height} m • ${escapeHtml(peak.range)})</span></div><div class="flex flex-wrap gap-1 justify-end">${badges}</div>`;
    matrix.appendChild(item);
  });
  renderTeamExtras();
  $('teamJointSummaryLabel').textContent = `Szczyty zdobyte przez wszystkich (${appState.users.length}): ${allTogetherCount} / ${PEAK_COUNT}`;
}

async function switchUserFromTeamModal(userId) {
  appState.activeUserId = userId;
  await metaSet('activeUserId', userId);
  applyAccountUi(); renderUserSelect(); updateStatsPanel(); renderCurrentView(); renderTeamModalContent();
}

function getRankTitle(count) {
  if (count === 0) return 'Początkujący Wędrowiec';
  if (count < 5) return 'Adept Szlaków';
  if (count < 10) return 'Górski Włóczykij';
  if (count < 15) return 'Bywalec Schronisk';
  if (count < 21) return 'Pogromca Grani';
  if (count < PEAK_COUNT) return 'Pretendent do Korony';
  return '👑 Zdobywca Korony Gór Polskich!';
}

function updateStatsPanelBase() {
  const uid = appState.activeUserId;
  let completedCount = 0, elevationSum = 0, highestPeak = null, dist = 0, ascent = 0;
  const planned = [];
  KGP_PEAKS.forEach(peak => {
    const rec = getRecord(uid, peak.id);
    if (rec.completed) {
      completedCount++; elevationSum += peak.height;
      if (!highestPeak || peak.height > highestPeak.height) highestPeak = peak;
    }
    if (getPeakStatus(rec) === 'planned') planned.push({ peak, date: rec.plan.date || '' });
    if (rec.workout && rec.workout.dist) dist += parseFloat(rec.workout.dist) || 0;
    if (rec.workout && rec.workout.elev) ascent += parseInt(rec.workout.elev, 10) || 0;
  });
  const pct = Math.round((completedCount / PEAK_COUNT) * 100);
  $('statCompletedCount').textContent = completedCount;
  $('statPercent').textContent = `${pct}%`;
  $('statProgressBar').style.width = `${pct}%`;
  $('statProgressTrack').setAttribute('aria-valuenow', String(pct));
  $('statRankBadge').textContent = getRankTitle(completedCount);
  $('statElevationSum').textContent = elevationSum.toLocaleString('pl-PL');
  $('statHighestPeak').textContent = highestPeak ? `${highestPeak.name} (${highestPeak.height} m)` : '—';
  $('statTotalDistance').textContent = dist.toFixed(1);
  $('statTotalAscent').textContent = `${ascent.toLocaleString('pl-PL')} m`;
  $('statPlannedCount').textContent = planned.length;

  const today = todayLocalISO();
  const upcoming = planned.filter(x => x.date && x.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const overdue = planned.filter(x => x.date && x.date < today).sort((a, b) => b.date.localeCompare(a.date));
  let next = 'Brak';
  if (upcoming.length) next = `${upcoming[0].peak.name} (${formatDatePL(upcoming[0].date)})`;
  else if (planned.some(x => !x.date)) next = `${planned.find(x => !x.date).peak.name} (bez daty)`;
  else if (overdue.length) next = `${overdue[0].peak.name} – termin minął (${formatDatePL(overdue[0].date)})`;
  $('statNextPlanned').textContent = next;

  const todo = PEAK_COUNT - completedCount - planned.length;
  document.querySelectorAll('#statusFilterGroup .filter-btn').forEach(btn => {
    const f = btn.dataset.filter;
    if (f === 'all') btn.textContent = `Wszystkie (${PEAK_COUNT})`;
    if (f === 'completed') btn.textContent = `Zdobyte (${completedCount})`;
    if (f === 'planned') btn.textContent = `Zaplanowane (${planned.length})`;
    if (f === 'todo') btn.textContent = `Do zdobycia (${Math.max(0, todo)})`;
    if (f === 'nophoto') btn.textContent = `Bez zdjęcia (${KGP_PEAKS.filter(p => getRecord(uid, p.id).completed && !hasPhoto(uid, p.id)).length})`;
  });
}

function setFilter(filter) {
  appState.currentFilter = filter;
  document.querySelectorAll('#statusFilterGroup .filter-btn').forEach(btn => {
    const on = btn.dataset.filter === filter;
    btn.classList.toggle('chip-on', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  renderCurrentView();
}

function clearSearchInput() { $('searchInput').value = ''; renderCurrentView(); $('searchInput').focus(); }

function getFilteredAndSortedPeaks() {
  const uid = appState.activeUserId;
  const query = normSearch($('searchInput').value.trim());
  const diffFilter = $('difficultyFilterSelect').value;
  const sortMode = $('sortSelect').value;
  const list = KGP_PEAKS.filter(peak => {
    const rec0 = getRecord(uid, peak.id);
    const st = getPeakStatus(rec0);
    if (appState.currentFilter === 'nophoto') { if (!(rec0.completed && !hasPhoto(uid, peak.id))) return false; }
    else if (appState.currentFilter !== 'all' && st !== appState.currentFilter) return false;
    if (diffFilter !== 'all') {
      const lvl = parseInt(diffFilter, 10);
      if (lvl === 4 ? peak.diffLevel < 4 : peak.diffLevel !== lvl) return false;
    }
    if (query) {
      const hay = normSearch(`${peak.name} ${peak.range} ${peak.region} ${peak.variants.map(v => v.start).join(' ')}`);
      if (!hay.includes(query)) return false;
    }
    return true;
  });
  const dateOf = (rec) => (rec.completed && rec.completedDate) ? rec.completedDate : '0000-00-00';
  list.sort((a, b) => {
    const ra = getRecord(uid, a.id), rb = getRecord(uid, b.id);
    switch (sortMode) {
      case 'height_asc': return a.height - b.height;
      case 'alpha_asc': return a.name.localeCompare(b.name, 'pl');
      case 'date_desc': return dateOf(rb).localeCompare(dateOf(ra)) || (b.height - a.height);
      case 'status_completed': { const k = { completed: 0, planned: 1, todo: 2 }; return (k[getPeakStatus(ra)] - k[getPeakStatus(rb)]) || (b.height - a.height); }
      case 'status_planned': { const k = { planned: 0, todo: 1, completed: 2 }; return (k[getPeakStatus(ra)] - k[getPeakStatus(rb)]) || (b.height - a.height); }
      default: return b.height - a.height;
    }
  });
  return list;
}

function renderCurrentView() {
  $('clearSearchBtn').classList.toggle('hidden', $('searchInput').value.length === 0);
  if (appState.currentView === 'map') initOrUpdateMap(); else renderPeaksGrid();
}

function renderPeaksGrid() {
  const grid = $('peaksGrid');
  const list = getFilteredAndSortedPeaks();
  const uid = appState.activeUserId;
  grid.innerHTML = '';
  if (list.length === 0) {
    grid.innerHTML = '<div class="col-span-full bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center text-slate-400">Brak szczytów spełniających wybrane kryteria filtrowania.</div>';
    return;
  }
  list.forEach(peak => {
    const rec = getRecord(uid, peak.id);
    const st = getPeakStatus(rec);
    const photoCount = userPhotos(uid, peak.id).length;
    let borderClass = 'border-slate-800 hover:border-slate-600';
    let statusText = 'Do zdobycia';
    let statusBadge = '<span class="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-400">Do zdobycia</span>';
    if (st === 'completed') {
      borderClass = 'border-emerald-500/40 hover:border-emerald-400 bg-gradient-to-b from-emerald-950/20 to-slate-900';
      statusText = 'Zdobyty' + (rec.completedDate ? ' ' + formatDatePL(rec.completedDate) : '');
      statusBadge = `<span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">✓ Zdobyty ${rec.completedDate ? '• ' + escapeHtml(formatDatePL(rec.completedDate)) : ''}</span>`;
    } else if (st === 'planned') {
      borderClass = 'border-amber-500/40 hover:border-amber-400 bg-gradient-to-b from-amber-950/15 to-slate-900';
      statusText = 'Zaplanowany' + (rec.plan.date ? ' ' + formatDatePL(rec.plan.date) : '');
      statusBadge = `<span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">📅 Plan ${rec.plan.date ? '• ' + escapeHtml(formatDatePL(rec.plan.date)) : ''}</span>`;
    }
    const team = appState.users.filter(u => getRecord(u.id, peak.id).completed);
    const teamDots = team.length > 0
      ? `<div class="flex items-center -space-x-1.5" title="Zdobyte przez: ${team.map(u => escapeHtml(u.name)).join(', ')}">${team.map(u => `<span class="w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center ring-2 ring-slate-900" style="background:${safeColor(u.color)};color:${inkOn(u.color)}">${escapeHtml(u.name.slice(0, 1).toUpperCase())}</span>`).join('')}</div>`
      : '';
    const card = document.createElement('div');
    card.setAttribute('role', 'button');
    card.tabIndex = 0;
    card.setAttribute('aria-label', `${peak.name}, ${peak.height} m, ${peak.range}. ${statusText}. Otwórz kartę szczytu.`);
    card.onclick = () => openPeakModal(peak.id, card);
    card.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPeakModal(peak.id, card); } };
    card.className = `bg-slate-900 border ${borderClass} rounded-2xl overflow-hidden cursor-pointer transition-all duration-200 hover:-translate-y-0.5 shadow-sm flex flex-col`;
    const cover = coverPhotoFor(uid, peak.id);
    card.innerHTML = `
      <div class="tile-cover" ${cover ? `data-cover="${escapeHtml(cover.id)}"` : ''}>
        ${cover ? (photoUrlCache.has(cover.id) ? `<img alt="" data-loaded="1" src="${photoUrlCache.get(cover.id)}" class="w-full h-full object-cover" />` : '<img alt="" class="w-full h-full object-cover opacity-0 transition-opacity duration-300" />') : `<div class="w-full h-full flex items-end justify-between p-3 bg-gradient-to-br ${st === 'completed' ? 'from-emerald-900/60' : st === 'planned' ? 'from-amber-900/50' : 'from-slate-800'} to-slate-900"><svg viewBox="0 0 64 32" class="w-16 h-8 opacity-40" aria-hidden="true"><path d="M0 32 L20 8 L30 20 L40 4 L64 32 Z" fill="currentColor" class="text-slate-500"/></svg></div>`}
        ${photoCount > 1 ? `<span class="absolute bottom-2 right-2 text-xs font-semibold px-2 py-0.5 rounded-full bg-black/60 text-white">📸 ${photoCount}</span>` : ''}
      </div>
      <div class="p-4 flex flex-col justify-between gap-4 flex-1">
      <div>
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-semibold text-slate-400 truncate">${escapeHtml(peak.range)}</span>
          ${statusBadge}
        </div>
        <div class="mt-2 flex items-baseline justify-between gap-2">
          <h3 class="text-lg font-extrabold text-slate-50 leading-snug">${escapeHtml(peak.name)}</h3>
          <span class="text-base font-black text-emerald-400 whitespace-nowrap">${peak.height} <span class="text-xs font-normal text-slate-400">m</span></span>
        </div>
        <p class="mt-2 text-xs text-slate-400 line-clamp-2">${escapeHtml(peak.desc)}</p>
      </div>
      <div class="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
        <div class="flex items-center gap-2.5">
          <span title="Trasy">🏔️ ${peak.variants.length} tras</span>
          ${rec.completed && !photoCount ? '<span class="text-amber-400 font-semibold" title="Brak zdjęcia potwierdzającego zdobycie">📷 brak zdjęcia</span>' : ''}
          ${rec.workout && rec.workout.dist ? `<span class="text-rose-400 font-semibold">⌚ ${escapeHtml(rec.workout.dist)} km</span>` : ''}
        </div>
        ${teamDots}
      </div>
      </div>`;
    grid.appendChild(card);
  });
  observeTileCovers(grid);
}

let tileObserver = null;

function observeTileCovers(root) {
  const boxes = [...root.querySelectorAll('.tile-cover[data-cover]')];
  const load = (box) => {
    const id = box.dataset.cover, img = box.querySelector('img');
    if (!img || img.dataset.loaded) return;
    img.dataset.loaded = '1';
    loadThumb(id).then(src => { if (src && box.isConnected) { img.src = src; img.classList.remove('opacity-0'); } });
  };
  if (!('IntersectionObserver' in window)) { boxes.forEach(load); return; }
  if (tileObserver) tileObserver.disconnect();
  tileObserver = new IntersectionObserver((entries) => entries.forEach(e => { if (e.isIntersecting) { tileObserver.unobserve(e.target); load(e.target); } }), { rootMargin: '300px' });
  boxes.forEach(b => tileObserver.observe(b));
}

function initOrUpdateMap() {
  const host = $('polandMap');
  if (typeof L === 'undefined') {
    host.innerHTML = '<div class="h-full flex items-center justify-center p-6 text-center text-sm text-slate-400">Nie udało się załadować biblioteki mapy (brak internetu lub blokada skryptów). Widok kafelków działa normalnie.</div>';
    return;
  }
  if (!leafletMap) {
    leafletMap = L.map('polandMap', { center: [50.15, 19.0], zoom: 7 });
    L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
      maxZoom: 17,
      attribution: 'Map data: &copy; OpenStreetMap contributors, SRTM | Map style: &copy; OpenTopoMap'
    }).addTo(leafletMap);
    leafletMarkersLayer = L.layerGroup().addTo(leafletMap);
  }
  setTimeout(() => leafletMap.invalidateSize(), 60);
  leafletMarkersLayer.clearLayers();
  const uid = appState.activeUserId;
  getFilteredAndSortedPeaks().forEach(peak => {
    const rec = getRecord(uid, peak.id);
    const st = getPeakStatus(rec);
    const fill = st === 'completed' ? '#10b981' : st === 'planned' ? '#eab308' : '#94a3b8';
    const stroke = st === 'completed' ? '#064e3b' : st === 'planned' ? '#713f12' : '#334155';
    const inner = st === 'completed'
      ? '<path d="M8.5 14.5l3.7 3.7 7.3-7.6" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'
      : '<circle cx="14" cy="14" r="5" fill="#ffffff"/>';
    const badge = st === 'planned' ? `<div class="pin-date-badge">${escapeHtml(rec.plan.date ? formatDatePL(rec.plan.date) : 'PLAN')}</div>` : '';
    const icon = L.divIcon({
      className: '',
      html: `<div class="kgp-pin">${badge}<svg width="28" height="38" viewBox="0 0 28 38" aria-hidden="true"><path d="M14 1C6.8 1 1 6.8 1 14c0 9.6 13 23 13 23s13-13.4 13-23C27 6.8 21.2 1 14 1z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>${inner}</svg></div>`,
      iconSize: [28, 38], iconAnchor: [14, 37], popupAnchor: [0, -34]
    });
    const statusLabel = st === 'completed'
      ? `<span style="color:var(--chart-summit);font-weight:700;">✓ Zdobyty ${escapeHtml(formatDatePL(rec.completedDate || ''))}</span>`
      : (st === 'planned' ? `<span style="color:var(--chart-guide);font-weight:700;">📅 Zaplanowany ${escapeHtml(formatDatePL(rec.plan.date || ''))}</span>` : '<span style="color:var(--pop-muted);">Do zdobycia</span>');
    const box = document.createElement('div');
    box.style.cssText = 'min-width:210px;font-family:inherit;';
    box.innerHTML = `
      <div style="font-size:12px;color:var(--pop-muted);">${escapeHtml(peak.range)}</div>
      <div style="font-size:15px;font-weight:800;margin-top:2px;">${escapeHtml(peak.name)} (${peak.height} m)</div>
      <div style="font-size:12px;margin-top:4px;">${statusLabel}</div>
      <div style="font-size:12px;color:var(--pop-muted);margin-top:4px;">Trudność: ${escapeHtml(peak.difficulty)}</div>`;
    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.textContent = 'Otwórz kartę szczytu →';
    openBtn.style.cssText = 'margin-top:10px;width:100%;min-height:40px;background:#047857;color:#fff;font-weight:700;font-size:12px;padding:6px 10px;border-radius:8px;border:none;cursor:pointer;';
    openBtn.onclick = () => openPeakModal(peak.id, null);
    box.appendChild(openBtn);
    L.marker([peak.lat, peak.lng], { icon, title: peak.name, alt: peak.name, riseOnHover: true, zIndexOffset: st === 'planned' ? 500 : st === 'completed' ? 250 : 0 }).bindPopup(box).addTo(leafletMarkersLayer);
  });
  drawMapTracks();
}

function fitMapToVisiblePeaks() {
  if (!leafletMap) return;
  const list = getFilteredAndSortedPeaks();
  if (!list.length) return;
  leafletMap.fitBounds(L.latLngBounds(list.map(p => [p.lat, p.lng])), { padding: [40, 40], maxZoom: 11 });
}
