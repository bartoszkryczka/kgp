// Nawigacja, ekran startowy, nagłówek i akcje karty szczytu, import treningów.
const VIEWS = {
  szczyty: { el: 'gridViewSection', title: 'Szczyty', fab: true },
  mapa: { el: 'mapViewSection', title: 'Mapa', fab: true },
  plan: { el: 'plannerModal', title: 'Plan', fab: false },
  historia: { el: 'achModal', title: 'Historia', fab: false },
  ekipa: { el: 'teamModal', title: 'Ekipa', fab: false }
};

let currentMainView = 'szczyty';

function showView(name, opts = {}) {
  if (!VIEWS[name]) name = 'szczyty';
  currentMainView = name;
  Object.entries(VIEWS).forEach(([k, v]) => $(v.el).classList.toggle('hidden', k !== name));
  document.querySelectorAll('#appNav .nav-item').forEach(b => {
    if (b.dataset.view === name) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  $('viewTitle').textContent = VIEWS[name].title;
  $('atSummitBtn').hidden = !VIEWS[name].fab || !canEditUser(myUserId());
  appState.currentView = name === 'mapa' ? 'map' : 'grid';
  try { sessionStorage.setItem('kgp_view', name); } catch (_) {  }
  if (name === 'szczyty' || name === 'mapa') renderCurrentView();
  if (name === 'plan') { preparePlanner(); renderPlanView(); }
  if (name === 'historia') { switchAchTab(opts.tab || currentAchTab || 'history'); }
  if (name === 'ekipa') renderTeamModalContent();
  if (!opts.keepScroll) window.scrollTo({ top: 0 });
  if (opts.focus) { const m = $('main'); if (m) m.focus({ preventScroll: true }); }
}

function setView(view) { showView(view === 'map' ? 'mapa' : 'szczyty'); }

function openTeamModal() { if (!$('peakModal').classList.contains('hidden')) closePeakModal(); showView('ekipa'); }

function closeTeamModal() { showView('szczyty'); }

function openAchievements(tab) { showView('historia', { tab: tab || 'history' }); }

function closeAchievements() {  }

function openPlanner() { showView('plan'); }

function closePlanner() {  }

let currentAchTab = 'history';

function switchAchTab(t) { currentAchTab = t; switchAchTabBase(t); }

function preparePlanner() {
  const sel = $('plHome');
  if (!sel.options.length) {
    const add = (v, t) => { const o = document.createElement('option'); o.value = v; o.textContent = t; sel.appendChild(o); };
    add('none', '— bez punktu startu —');
    add('geo', 'Moja lokalizacja');
    PL_CITIES.forEach(c => add(c[0], c[0]));
    const st = plannerSettings();
    sel.value = st.home && [...sel.options].some(o => o.value === st.home) ? st.home : 'Poznań';
    if (st.region) $('plRegion').value = st.region;
    if (st.days) $('plDays').value = st.days;
    if (st.hours) $('plHours').value = st.hours;
    if (st.maxKm) $('plMaxKm').value = st.maxKm;
    if (typeof st.includePlanned === 'boolean') $('plIncludePlanned').checked = st.includePlanned;
  }
  const u = getActiveUser();
  $('plannerFor').textContent = `Propozycje kilku szczytów na jeden wyjazd – dla dziennika: ${u ? u.name : ''}`;
  $('plMsg').classList.add('hidden');
}

document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('#appNav .nav-item');
  if (b) showView(b.dataset.view, { focus: true });
});

document.addEventListener('keydown', (e) => {
  if (!e.target.matches || !e.target.matches('#achModal [role="tab"]')) return;
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  e.preventDefault();
  const n = currentAchTab === 'history' ? 'badges' : 'history';
  switchAchTab(n); $('achTab_' + n).focus();
});

function toggleMoreFilters() {
  const box = $('moreFilters'), open = box.classList.contains('hidden');
  box.classList.toggle('hidden', !open);
  $('moreFiltersBtn').setAttribute('aria-expanded', String(open));
}

function nextTrip(uid) {
  const today = todayLocalISO();
  const planned = KGP_PEAKS.map(p => ({ p, r: getRecord(uid, p.id) })).filter(x => !x.r.completed && getPeakStatus(x.r) === 'planned');
  const up = planned.filter(x => x.r.plan.date && x.r.plan.date >= today).sort((a, b) => a.r.plan.date.localeCompare(b.r.plan.date));
  return { next: up[0] || planned.find(x => !x.r.plan.date) || null, planned };
}

let homeToken = 0;

const MONTHS_SHORT = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];

const ICON_ARROW = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>';

// Kadr na górze widoku Szczyty: najbliższa zaplanowana wyprawa, a gdy jej nie ma – najwyższy szczyt do zdobycia.
function renderHome() {
  const box = $('homeNextBody');
  if (!box) return;
  const uid = appState.activeUserId;
  const { next } = nextTrip(uid);
  box.innerHTML = '';
  const my = ++homeToken;
  const goal = next ? null : [...KGP_PEAKS].sort((a, b) => b.height - a.height).find(p => !getRecord(uid, p.id).completed);
  if (!next && !goal) {
    box.innerHTML = '<p class="card-dashed empty-box">Korona Gór Polskich zdobyta. Wszystkie 28 szczytów masz za sobą.</p>';
    return;
  }
  const peak = next ? next.p : goal;
  const r = next ? next.r : null;
  const days = r && r.plan.date ? daysBetween(todayLocalISO(), r.plan.date) : null;
  const when = !r ? '' : days === null ? 'bez daty' : days === 0 ? 'dziś' : days === 1 ? 'jutro' : `za ${days} dni`;
  const label = next ? 'Najbliższa wyprawa' : 'Następny cel';
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'hero-card';
  btn.setAttribute('aria-label', `${label}: ${peak.name}${when ? ', ' + when : ''}. Otwórz kartę szczytu.`);
  const cover = framePhotoFor(uid, peak.id);
  const d = r && r.plan.date;
  const sub = [peak.range, `${peak.height} m n.p.m.`, next ? (r.plan.start || bestVariant(peak).start) : `${peak.variants.length} ${peak.variants.length === 1 ? 'trasa' : peak.variants.length < 5 ? 'trasy' : 'tras'}`].filter(Boolean).join(' · ');
  btn.innerHTML = `${sceneSvg(peak, ['far'])}<span class="hero-poster" aria-hidden="true">${escapeHtml(peak.name.replace(/\s*\(.*\)$/, ''))}</span>${sceneSvg(peak, ['main', 'near', 'front'])}
    ${cover ? '<img alt="" class="frame-photo frame-wait" />' : ''}<span class="hero-shade"></span>
    <span class="hero-top"><span class="hero-tag">${label}${when ? ' · ' + escapeHtml(when) : ''}</span>${d ? `<span class="date-chip"><strong>${+d.slice(8, 10)}</strong>${MONTHS_SHORT[+d.slice(5, 7) - 1]}</span>` : `<span class="hero-nr">${peakNr(peak.id)}</span>`}</span>
    <span class="hero-bottom"><span class="min-w-0"><span class="hero-name">${escapeHtml(peak.name)}</span><span class="hero-sub">${escapeHtml(sub)}</span><span class="hero-sub home-wx"></span></span>
    <span class="hero-go"><span>Zobacz szczyt</span>${ICON_ARROW}</span></span>`;
  btn.onclick = () => openPeakModal(peak.id, btn);
  box.appendChild(btn);
  if (cover) loadThumb(cover.id).then(src => { const i = btn.querySelector('img'); if (src && i && my === homeToken) { i.src = src; i.classList.remove('frame-wait'); btn.classList.add('has-photo'); } });
  if (d && days >= 0 && days <= 15) getWeather(peak, d).then(w => { const s = btn.querySelector('.home-wx'); if (s && my === homeToken) s.innerHTML = weatherInline(w); });
}

let planToken = 0;

function renderPlanView() {
  const box = $('planList');
  if (!box) return;
  const uid = appState.activeUserId;
  const pair = $('planPair');
  pair.classList.toggle('hidden', !canEditUser(uid) || ['kowadlo', 'rudawiec'].some(id => getPeakStatus(getRecord(uid, id)) !== 'todo'));
  const today = todayLocalISO();
  const list = KGP_PEAKS.map(p => ({ p, r: getRecord(uid, p.id) })).filter(x => !x.r.completed && getPeakStatus(x.r) === 'planned')
    .sort((a, b) => (a.r.plan.date || '9999').localeCompare(b.r.plan.date || '9999'));
  box.innerHTML = '';
  const my = ++planToken;
  if (!list.length) {
    box.innerHTML = '<p class="card-dashed empty-box">Nic jeszcze nie zaplanowano. Otwórz kartę szczytu i ustaw datę albo skorzystaj z planera poniżej.</p>';
    return;
  }
  list.forEach(({ p, r }, i) => {
    const b = document.createElement('button');
    const d = r.plan.date;
    const past = d && d < today;
    const hero = i === 0;
    b.type = 'button'; b.className = hero ? 'hero-card plan-hero' : 'plan-row';
    const items = packItems(p, r.plan, null).length;
    const packed = Array.isArray(r.plan.packed) ? r.plan.packed.length : 0;
    const comp = (r.companions || []).map(id => (appState.users.find(x => x.id === id) || {}).name).filter(Boolean);
    const sub = `${past ? 'termin minął · ' : ''}${escapeHtml(r.plan.start || p.range)} · ${p.height} m${comp.length ? ' · z: ' + escapeHtml(comp.join(', ')) : ''} · spakowane ${Math.min(packed, items)}/${items}`;
    const chip = d ? `<strong>${+d.slice(8, 10)}</strong>${MONTHS_SHORT[+d.slice(5, 7) - 1]}` : 'bez daty';
    if (hero) {
      const cover = framePhotoFor(uid, p.id);
      b.innerHTML = `${sceneSvg(p)}${cover ? '<img alt="" class="frame-photo frame-wait" />' : ''}<span class="hero-shade"></span>
        <span class="hero-top"><span class="hero-tag">Najbliższe wyjście</span><span class="date-chip ${d ? '' : 'nodate'}">${chip}</span></span>
        <span class="hero-bottom"><span class="min-w-0"><span class="hero-name">${escapeHtml(p.name)}</span><span class="hero-sub">${sub}</span><span class="hero-sub plan-wx"></span></span></span>`;
      if (cover) loadThumb(cover.id).then(src => { const im = b.querySelector('img'); if (src && im && my === planToken) { im.src = src; im.classList.remove('frame-wait'); } });
    } else {
      b.innerHTML = `<span class="plan-date ${d ? '' : 'nodate'}">${chip}</span>
        <span class="plan-body"><strong>${escapeHtml(p.name)}</strong><span>${sub}</span><span class="plan-wx"></span></span><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>`;
    }
    b.setAttribute('aria-label', `${p.name}, ${d ? formatDatePL(d) : 'bez daty'} – otwórz kartę szczytu`);
    b.onclick = () => openPeakModal(p.id, b);
    if (i === 1) { const h = document.createElement('p'); h.className = 'eyebrow plan-more'; h.textContent = 'Zaplanowane'; box.appendChild(h); }
    box.appendChild(b);
    if (d && !past) getWeather(p, d).then(w => { const s = b.querySelector('.plan-wx'); if (s && my === planToken) s.innerHTML = weatherInline(w); });
  });
}

let heroToken = 0;

function renderModalHero(rec) {
  const peak = peakById(appState.activeModalPeakId);
  if (!peak) return;
  const uid = appState.activeUserId;
  const st = getPeakStatus(rec);
  const badge = $('modalStatusBadge');
  badge.className = 'status-badge' + (st === 'completed' ? ' st-done' : st === 'planned' ? ' st-plan' : '');
  badge.textContent = st === 'completed' ? `Zdobyty${rec.completedDate ? ' ' + formatDatePL(rec.completedDate) : ''}`
    : st === 'planned' ? `Zaplanowany${rec.plan.date ? ' · ' + formatDatePL(rec.plan.date) : ''}` : 'Do zdobycia';
  $('modalStatusBig').textContent = st === 'completed' ? 'Zdobyty' : st === 'planned' ? 'Zaplanowany' : 'Do zdobycia';
  const stamp = $('modalStamp');
  stamp.classList.toggle('hidden', st !== 'completed');
  if (st === 'completed') {
    const k = rec.completedDate || '';
    const nth = KGP_PEAKS.filter(p => { const r = getRecord(uid, p.id), kd = r.completedDate || ''; return r.completed && (kd < k || (kd === k && p.id <= peak.id)); }).length;
    stamp.innerHTML = `<span>Zdobyty</span><strong>${nth < 10 ? '0' : ''}${nth} / ${PEAK_COUNT}</strong>`;
  }
  const others = appState.users.filter(u => u.id !== uid && getRecord(u.id, peak.id).completed).map(u => u.name);
  $('modalTeamTitle').textContent = `Ekipa: ${peak.name.replace(/\s*\(.*\)$/, '')}`;
  $('modalTeamInfo').textContent = others.length ? `Byli tu: ${others.join(', ')}.` : (rec.completed ? 'Nikt inny z ekipy jeszcze tu nie był.' : 'Nikt z ekipy jeszcze tu nie był. Możesz być pierwszy.');
  const hero = $('modalHero');
  if (hero.dataset.scene !== peak.id) {
    hero.dataset.scene = peak.id;
    const s = peakScene(peak), ax = s.ax, ay = s.ay + 6;
    const route = `M${ax + 64} 116 Q${ax + 38} 104 ${ax + 30} 84 T${ax + 11} ${ay + 26} T${ax} ${ay}`;
    $('modalHeroFar').innerHTML = sceneSvg(peak, ['far']);
    $('modalHeroNear').innerHTML = sceneSvg(peak, ['main', 'near', 'front'], `<path d="${route}" fill="none" stroke="#F1EBDD" stroke-width="2.5" stroke-dasharray="2 7" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`)
      + `<span class="summit-dot" style="left:${(ax / 2).toFixed(1)}%;top:${(ay / 1.2).toFixed(1)}%"></span>`;
  }
  const cover = framePhotoFor(uid, peak.id);
  const img = $('modalHeroImg');
  const my = ++heroToken;
  if (!cover) { img.style.backgroundImage = ''; img.dataset.pid = ''; hero.classList.remove('has-photo'); return; }
  if (img.dataset.pid === cover.id) return;
  img.dataset.pid = cover.id;
  loadPhotoData(cover.id).then(du => {
    if (my !== heroToken) return;
    if (du) { img.style.backgroundImage = `url("${du}")`; hero.classList.add('has-photo'); }
  });
}

let actToken = 0;

function renderModalActions(rec) {
  const box = $('modalActions');
  const peak = peakById(appState.activeModalPeakId);
  if (!box || !peak) return;
  const uid = appState.activeUserId;
  const edit = canEditUser(uid);
  const st = getPeakStatus(rec);
  const my = ++actToken;
  box.innerHTML = '';
  const btn = (label, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + cls; b.textContent = label; b.onclick = fn; return b; };
  const row = document.createElement('div'); row.className = 'act-row';
  if (st === 'planned' && rec.plan.date) {
    const wx = document.createElement('div');
    wx.className = 'wx-mini';
    const days = daysBetween(todayLocalISO(), rec.plan.date);
    wx.innerHTML = `<span class="wx-big" aria-hidden="true">📅</span><span><strong>${days < 0 ? 'Termin minął' : days === 0 ? 'Wyprawa dziś' : days === 1 ? 'Wyprawa jutro' : 'Za ' + days + ' dni'}</strong> · ${escapeHtml(formatDatePL(rec.plan.date))}<span class="act-wx block"></span></span>`;
    box.appendChild(wx);
    if (days >= 0 && days <= 15) getWeather(peak, rec.plan.date).then(w => {
      if (my !== actToken || !w || w.error || w.tooFar || w.past) return;
      const [ico, txt] = WX_CODES[w.code] || ['🌡️', 'Prognoza'];
      wx.querySelector('.wx-big').textContent = ico;
      const warn = weatherWarnings(w)[0];
      wx.querySelector('.act-wx').innerHTML = `${escapeHtml(txt)} · ${fmtNum(w.tmin)}…${fmtNum(w.tmax)}°C · porywy ${fmtNum(w.gust)} km/h${warn ? `<br><span class="wx-alert">Uwaga: ${escapeHtml(warn)}</span>` : ''}`;
    });
  }
  if (!edit) {
    if (st === 'completed') { row.appendChild(btn('Udostępnij', 'btn-secondary', () => sharePeakImage())); box.appendChild(row); }
    return;
  }
  const markDone = async () => {
    $('modalCompletedCheckbox').checked = true;
    await togglePeakCompletedFromModal();
    switchModalTab('entry');
  };
  if (st === 'todo') {
    row.appendChild(btn('Zaplanuj wyprawę', 'btn-primary', () => { switchModalTab('route'); setTimeout(() => $('planDateInput').focus(), 50); }));
    row.appendChild(btn('Oznacz jako zdobyty', 'btn-secondary', markDone));
  } else if (st === 'planned') {
    row.appendChild(btn('Zdobyty!', 'btn-primary', markDone));
    const items = packItems(peak, rec.plan, null).length;
    const packed = Array.isArray(rec.plan.packed) ? Math.min(rec.plan.packed.length, items) : 0;
    row.appendChild(btn(`Lista do zabrania · ${packed}/${items}`, 'btn-secondary', () => { switchModalTab('route'); setTimeout(() => $('packList').scrollIntoView({ block: 'start', behavior: 'smooth' }), 60); }));
  } else {
    row.appendChild(btn('Dodaj zdjęcie', 'btn-primary', () => $('heroPhotoInput').click()));
    row.appendChild(btn('Udostępnij', 'btn-secondary', () => sharePeakImage()));
  }
  box.appendChild(row);
}

function renderPeakMenu(rec) {
  const m = $('peakMoreMenu');
  const peak = peakById(appState.activeModalPeakId);
  if (!m || !peak) return;
  m.innerHTML = '';
  const add = (label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.className = 'menu-item'; b.textContent = label; b.onclick = () => { closePeakMenu(); fn(); }; m.appendChild(b); };
  const hasTrack = rec.workout && Array.isArray(rec.workout.trackPoints) && rec.workout.trackPoints.length >= 2;
  if (rec.completed) add('Udostępnij', () => sharePeakImage());
  if (rec.plan.date) add('Dodaj do kalendarza', () => exportPlanIcs());
  if (hasTrack) add('Pokaż mój ślad na mapie', () => showTrackOnMap());
  if (hasTrack) add('Pobierz ślad GPX', () => exportSavedTrackAsGpx());
  add('Mapa turystyczna', () => window.open($('openMapyComBtn').href, '_blank', 'noopener,noreferrer'));
  add('Opis w Atlasie KGP', () => window.open(kgpUrl(peak), '_blank', 'noopener,noreferrer'));
}

function togglePeakMenu() {
  const m = $('peakMoreMenu'), open = m.classList.contains('hidden');
  if (open) renderPeakMenu(getRecord(appState.activeUserId, appState.activeModalPeakId));
  m.classList.toggle('hidden', !open);
  $('peakMoreBtn').setAttribute('aria-expanded', String(open));
  if (open) setTimeout(() => { const f = m.querySelector('[role="menuitem"]'); if (f) f.focus(); }, 20);
}

function closePeakMenu() {
  const m = $('peakMoreMenu');
  if (!m || m.classList.contains('hidden')) return;
  m.classList.add('hidden');
  $('peakMoreBtn').setAttribute('aria-expanded', 'false');
}

document.addEventListener('click', (e) => { if (!e.target.closest('#peakMoreMenu') && !e.target.closest('#peakMoreBtn')) closePeakMenu(); });

document.addEventListener('keydown', (e) => {
  const m = $('peakMoreMenu');
  if (!m || m.classList.contains('hidden')) return;
  const items = [...m.querySelectorAll('[role="menuitem"]')];
  const i = items.indexOf(document.activeElement);
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closePeakMenu(); $('peakMoreBtn').focus(); }
  else if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
}, true);

function switchModalTab(tabName) {
  const t = (tabName === 'watch' || tabName === 'photos' || tabName === 'entry') ? 'entry' : tabName;
  ['atlas', 'route', 'entry'].forEach(x => $(`tabContent_${x}`).classList.toggle('hidden', x !== t));
  document.querySelectorAll('#modalTabsBar .modal-tab-btn').forEach(btn => {
    const on = btn.dataset.tab === t;
    btn.setAttribute('aria-selected', String(on));
    btn.tabIndex = on ? 0 : -1;
  });
  if (t === 'atlas') selectAtlasVariant(appState.activeVariantIndex);
  if (tabName === 'photos') setTimeout(() => $('tabContent_photos').scrollIntoView({ block: 'start' }), 40);
  if (tabName === 'watch') setTimeout(() => $('tabContent_watch').scrollIntoView({ block: 'start' }), 40);
}

const IMPORT_RADIUS_KM = 0.5;

let importItems = [];

function importTargetUser() {
  const uid = canEditUser(appState.activeUserId) ? appState.activeUserId : myUserId();
  return canEditUser(uid) ? uid : null;
}

function openImport(files) {
  const uid = importTargetUser();
  if (!uid) { uiAlert('Nie możesz dodawać treningów do tego dziennika.'); return; }
  const u = appState.users.find(x => x.id === uid);
  $('importFor').textContent = `Treningi trafią do dziennika: ${u ? u.name : ''}`;
  importItems = [];
  $('importResults').innerHTML = '';
  $('importStatus').textContent = '';
  $('importSaveBtn').disabled = true;
  openOverlayModal('importModal');
  if (files && files.length) handleImportFiles(files);
}

function closeImport() { closeOverlayModal('importModal'); }

function localDateOf(ms) { return ms ? localISODate(new Date(ms)) : ''; }

function matchPeaks(raw) {
  const out = [];
  KGP_PEAKS.forEach(p => {
    let best = Infinity, at = null;
    for (const q of raw) { const d = haversineKm(q.lat, q.lon, p.lat, p.lng); if (d < best) { best = d; at = q; } }
    if (best <= IMPORT_RADIUS_KM) out.push({ peak: p, dist: best, time: at && at.time });
  });
  return out.sort((a, b) => (a.time || 0) - (b.time || 0));
}

function nearestPeakTo(raw) {
  let best = null;
  KGP_PEAKS.forEach(p => {
    for (let i = 0; i < raw.length; i += Math.max(1, Math.floor(raw.length / 200))) {
      const d = haversineKm(raw[i].lat, raw[i].lon, p.lat, p.lng);
      if (!best || d < best.d) best = { p, d };
    }
  });
  return best;
}

async function handleImportFiles(fileList) {
  const uid = importTargetUser();
  const files = [...(fileList || [])].slice(0, 50);
  if (!files.length || !uid) return;
  const status = $('importStatus');
  status.textContent = `Analizuję ${files.length} ${plural(files.length, 'plik', 'pliki', 'plików')}…`;
  const skipped = [];
  for (const f of files) {
    try {
      if (!/\.(gpx|tcx|xml)$/i.test(f.name) && !/xml|gpx|tcx/i.test(f.type || '')) throw new Error('to nie jest plik GPX ani TCX');
      if (f.size > 25 * 1024 * 1024) throw new Error('plik jest za duży (limit 25 MB)');
      const parsed = parseTrackXml(await f.text());
      if (parsed.raw.length < 2) throw new Error('brak punktów GPS');
      const hits = matchPeaks(parsed.raw);
      if (!hits.length) {
        const n = nearestPeakTo(parsed.raw);
        throw new Error(`ślad nie przechodzi przez szczyt Korony${n ? ` (najbliżej: ${n.p.name}, ${n.d < 10 ? n.d.toFixed(1).replace('.', ',') : Math.round(n.d)} km)` : ''}`);
      }
      const s = summarizeTrack(parsed);
      const firstTime = (parsed.raw.find(q => q.time) || {}).time;
      hits.forEach(h => {
        if (importItems.some(x => x.peak.id === h.peak.id && x.file === f.name)) return;
        importItems.push({ key: `${f.name}|${h.peak.id}`, file: f.name, peak: h.peak, date: localDateOf(h.time || firstTime), s, shared: hits.length > 1, selected: true });
      });
    } catch (e) { skipped.push({ file: f.name, why: e.message || 'nie udało się odczytać pliku' }); }
  }

  const byPeak = {};
  importItems.forEach(it => { (byPeak[it.peak.id] = byPeak[it.peak.id] || []).push(it); });
  Object.values(byPeak).forEach(arr => { arr.sort((a, b) => (b.date || '').localeCompare(a.date || '')); arr.forEach((it, i) => { if (i) it.selected = false; }); });
  importItems.forEach(it => {
    const r = getRecord(uid, it.peak.id);
    it.hasTrack = !!(r.workout && r.workout.trackPoints && r.workout.trackPoints.length >= 2);
    it.wasDone = r.completed ? (r.completedDate || 'bez daty') : '';
    if (it.hasTrack) it.selected = false;
  });
  renderImport(skipped);
}

function renderImport(skipped) {
  const box = $('importResults');
  box.innerHTML = '';
  const found = importItems.length;
  $('importStatus').innerHTML = found
    ? `Znalazłem ${found} ${plural(found, 'wejście', 'wejścia', 'wejść')} na szczyty Korony. Sprawdź i zapisz.`
    : 'Nie znalazłem wejść na szczyty Korony.';
  importItems.forEach((it, i) => {
    const row = document.createElement('div');
    row.className = 'imp-row';
    const id = 'imp_' + i;
    const s = it.s;
    const meta = [`${s.dist.toFixed(1).replace('.', ',')} km`, `+${Math.round(s.ascent)} m`, s.moving > 0 ? formatDurationSeconds(s.moving) : '', s.hr ? `tętno ${s.hr}` : ''].filter(Boolean).join(' · ');
    const warns = [];
    if (it.hasTrack) warns.push('Masz już zapisany trening na tym szczycie – zaznacz, aby go zastąpić.');
    if (it.wasDone) warns.push(`Szczyt jest już zdobyty (${it.wasDone === 'bez daty' ? 'bez daty' : formatDatePL(it.wasDone)}) – data zdobycia się nie zmieni.`);
    if (it.shared) warns.push('W tym pliku jest kilka szczytów – każdy dostanie cały ślad.');
    if (!it.date) warns.push('Plik nie ma daty – ustaw ją poniżej.');
    row.innerHTML = `<input type="checkbox" id="${id}" ${it.selected ? 'checked' : ''} />
      <div class="min-w-0"><label for="${id}"><strong>${escapeHtml(it.peak.name)}</strong> <span class="imp-meta">${it.peak.height} m · ${escapeHtml(it.peak.range)}</span></label>
      <div class="imp-meta">${escapeHtml(meta)} · plik: ${escapeHtml(it.file)}</div>
      ${warns.map(w => `<div class="imp-warn">${escapeHtml(w)}</div>`).join('')}
      <div class="imp-date"><label for="${id}_d">Data wejścia</label><input type="date" id="${id}_d" class="field" value="${escapeHtml(it.date)}" /></div></div>`;
    row.querySelector(`#${id}`).addEventListener('change', (e) => { it.selected = e.target.checked; updateImportBtn(); });
    row.querySelector(`#${id}_d`).addEventListener('change', (e) => { it.date = e.target.value; updateImportBtn(); });
    box.appendChild(row);
  });
  (skipped || []).forEach(x => {
    const p = document.createElement('p');
    p.className = 'imp-skip';
    p.textContent = `Pominięto „${x.file}”: ${x.why}.`;
    box.appendChild(p);
  });
  updateImportBtn();
}

function updateImportBtn() {
  const n = importItems.filter(it => it.selected).length;
  const btn = $('importSaveBtn');
  btn.disabled = n === 0;
  btn.textContent = n ? `Zapisz zaznaczone (${n})` : 'Zapisz zaznaczone';
}

async function saveImport() {
  const uid = importTargetUser();
  const sel = importItems.filter(it => it.selected);
  if (!uid || !sel.length) return;
  if (sel.some(it => !it.date) && !(await uiConfirm('Niektóre wejścia nie mają daty. Zapisać z dzisiejszą datą?', { okText: 'Zapisz' }))) return;
  const btn = $('importSaveBtn');
  btn.disabled = true;
  for (const it of sel) {
    const s = it.s, date = it.date || todayLocalISO();
    await updateRecord(uid, it.peak.id, 'core', r => {
      if (!r.completed) { r.completed = true; r.completedDate = date; r.autoFrom = ''; }
      else if (!r.completedDate) r.completedDate = date;
    });
    await updateRecord(uid, it.peak.id, 'workout', r => {
      r.workout = { ...r.workout, dist: s.dist.toFixed(2), elev: String(Math.round(s.ascent)), time: s.moving > 0 ? formatDurationSeconds(s.moving) : (r.workout.time || ''),
        kcal: s.kcal > 0 ? String(s.kcal) : (r.workout.kcal || ''), hr: s.hr > 0 ? String(s.hr) : (r.workout.hr || ''), trackPoints: s.track };
    });
  }
  closeImport();
  renderUserSelect(); updateStatsPanel(); renderCurrentView();
  showToast(`Zapisano ${sel.length} ${plural(sel.length, 'wejście', 'wejścia', 'wejść')}: ${sel.map(it => it.peak.name).join(', ')}.`);
}

(function bindDrop() {
  const z = () => $('importDrop');
  ['dragenter', 'dragover'].forEach(ev => document.addEventListener(ev, (e) => { if (e.target.closest && e.target.closest('#importDrop')) { e.preventDefault(); z().classList.add('drag'); } }));
  ['dragleave', 'drop'].forEach(ev => document.addEventListener(ev, (e) => { if (e.target.closest && e.target.closest('#importDrop')) z().classList.remove('drag'); }));
  document.addEventListener('drop', (e) => { if (e.target.closest && e.target.closest('#importDrop')) { e.preventDefault(); handleImportFiles(e.dataTransfer.files); } });
})();

async function pickUpSharedFiles() {
  if (!/[?&]share=1/.test(location.search) || !('caches' in window)) return;
  try { history.replaceState(null, '', location.pathname); } catch (_) {  }
  try {
    const c = await caches.open('kgp-share');
    const keys = await c.keys();
    const files = [];
    for (const k of keys) {
      const res = await c.match(k);
      const name = decodeURIComponent(new URL(k.url).searchParams.get('n') || 'trening.gpx');
      files.push(new File([await res.blob()], name, { type: res.headers.get('content-type') || 'application/gpx+xml' }));
      await c.delete(k);
    }
    if (files.length) openImport(files);
  } catch (_) {  }
}

function updateStatsPanel() {
  updateStatsPanelBase();
  checkNewBadges();
  renderHome();
  if (currentMainView === 'plan') renderPlanView();
  if (currentMainView === 'historia') renderAchievements();
}

function v8AfterModalRefresh(rec) {
  const has = rec.workout && Array.isArray(rec.workout.trackPoints) && rec.workout.trackPoints.length >= 2;
  const mb = $('showOnMapBtn'); if (mb) mb.classList.toggle('hidden', !has);
  const sb = $('shareBtn'); if (sb) sb.classList.toggle('hidden', !rec.completed);
  renderPackList();
  renderModalHero(rec);
  renderModalActions(rec);
}

let chromeTimer = null;

function refreshModalChrome() {
  clearTimeout(chromeTimer);
  chromeTimer = setTimeout(() => {
    const id = appState.activeModalPeakId;
    if (!id) return;
    const rec = getRecord(appState.activeUserId, id);
    renderModalHero(rec);
    renderModalActions(rec);
  }, 30);
}

function planPair() { openPeakModal('kowadlo', $('planPairBtn')); switchModalTab('route'); setTimeout(() => $('planDateInput').focus(), 50); }
