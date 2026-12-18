// Pogoda, zgłoszenie KGP, planer, ślady, historia, odznaki, cele, lista do zabrania, kalendarz, udostępnianie, „Jestem na szczycie”.
function proofPhotosFor(uid, peakId) {
  const all = userPhotos(uid, peakId, 'gallery').sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
  const marked = all.filter(p => p.proof);
  return marked.length ? marked : all.slice(0, 1);
}

const hasPhoto = (uid, peakId) => userPhotos(uid, peakId, 'gallery').length > 0;

function gpsSig(rec) {
  const t = (rec && rec.workout && rec.workout.trackPoints) || [];
  return t.length ? `${t.length}:${t[0].join(',')}:${t[t.length - 1].join(',')}` : '';
}

function buildGpsVariant(rec, peak) {
  const raw = ((rec && rec.workout && rec.workout.trackPoints) || []).filter(p => Array.isArray(p) && p.length >= 3 && isFinite(p[2]));
  if (raw.length < 5) return null;
  const pts = [];
  let km = 0, up = 0, down = 0, last = raw[0][2];
  raw.forEach((p, i) => {
    if (i) km += haversineKm(raw[i - 1][0], raw[i - 1][1], p[0], p[1]);
    const d = p[2] - last;
    if (Math.abs(d) >= 2.5) { if (d > 0) up += d; else down -= d; last = p[2]; }
    pts.push([Number(km.toFixed(3)), Math.round(p[2]), '']);
  });
  if (km < 0.2) return null;
  const step = Math.max(1, Math.ceil(pts.length / 180));
  const sampled = pts.filter((_, i) => i % step === 0 || i === pts.length - 1);
  let summitIdx = 0;
  sampled.forEach((p, i) => { if (p[1] > sampled[summitIdx][1]) summitIdx = i; });
  sampled[0][2] = 'Start';
  sampled[sampled.length - 1][2] = 'Meta';
  sampled[summitIdx][2] = `${peak.name} (${sampled[summitIdx][1]} m)`;
  return {
    name: 'Twój ślad z zegarka', start: (rec.plan && rec.plan.start) || 'z wczytanego pliku GPX/TCX',
    dist: km, ascent: Math.round(up), descent: Math.round(down), time: (rec.workout && rec.workout.time) || '—',
    points: sampled, gps: true, summitIdx
  };
}

function syncGpsVariant(rec) {
  const peak = peakById(appState.activeModalPeakId);
  if (!peak) return;
  const sig = gpsSig(rec);
  if (sig === appState.gpsVariantSig) return;
  const hadGps = !!appState.gpsVariant;
  appState.gpsVariantSig = sig;
  appState.gpsVariant = buildGpsVariant(rec, peak);
  renderVariantButtons(peak);
  let idx = appState.activeVariantIndex;
  if (appState.gpsVariant && !hadGps) idx = 'gps';
  if (!appState.gpsVariant && idx === 'gps') idx = 0;
  appState.activeVariantIndex = idx;
  if (!$('tabContent_atlas').classList.contains('hidden')) selectAtlasVariant(idx);
}

const WX_CACHE = new Map();

const WX_CODES = {
  0: ['☀️', 'Bezchmurnie'], 1: ['🌤️', 'Przeważnie słonecznie'], 2: ['⛅', 'Częściowe zachmurzenie'], 3: ['☁️', 'Pochmurno'],
  45: ['🌫️', 'Mgła'], 48: ['🌫️', 'Mgła osadzająca szadź'],
  51: ['🌦️', 'Lekka mżawka'], 53: ['🌦️', 'Mżawka'], 55: ['🌧️', 'Gęsta mżawka'], 56: ['🌧️', 'Marznąca mżawka'], 57: ['🌧️', 'Marznąca mżawka'],
  61: ['🌦️', 'Słaby deszcz'], 63: ['🌧️', 'Deszcz'], 65: ['🌧️', 'Ulewa'], 66: ['🌧️', 'Marznący deszcz'], 67: ['🌧️', 'Marznący deszcz'],
  71: ['🌨️', 'Słaby śnieg'], 73: ['🌨️', 'Śnieg'], 75: ['❄️', 'Intensywny śnieg'], 77: ['🌨️', 'Krupa śnieżna'],
  80: ['🌦️', 'Przelotny deszcz'], 81: ['🌧️', 'Przelotne opady'], 82: ['⛈️', 'Gwałtowne opady'], 85: ['🌨️', 'Przelotny śnieg'], 86: ['❄️', 'Śnieżyca'],
  95: ['⛈️', 'Burza'], 96: ['⛈️', 'Burza z gradem'], 99: ['⛈️', 'Silna burza z gradem']
};

function daysBetween(fromIso, toIso) {
  const a = Date.UTC(+fromIso.slice(0, 4), +fromIso.slice(5, 7) - 1, +fromIso.slice(8, 10));
  const b = Date.UTC(+toIso.slice(0, 4), +toIso.slice(5, 7) - 1, +toIso.slice(8, 10));
  return Math.round((b - a) / 86400000);
}

function addDaysIso(iso, n) {
  return new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10) + n)).toISOString().slice(0, 10);
}

async function getWeather(peak, date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return { error: 'Brak daty.' };
  const ahead = daysBetween(todayLocalISO(), date);
  if (ahead < 0) return { past: true };
  if (ahead > 15) return { tooFar: true, from: addDaysIso(date, -15) };
  const key = `${peak.id}|${date}`;
  const hit = WX_CACHE.get(key);
  if (hit && Date.now() - hit.t < 30 * 60000) return hit.v;
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + peak.lat + '&longitude=' + peak.lng + '&elevation=' + peak.height +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max' +
    '&timezone=Europe%2FWarsaw&start_date=' + date + '&end_date=' + date;
  const ctrl = new AbortController();
  const to = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const d = (await res.json()).daily;
    if (!d || !Array.isArray(d.time) || !d.time.length) throw new Error('Brak danych');
    const v = {
      code: d.weather_code[0], tmax: d.temperature_2m_max[0], tmin: d.temperature_2m_min[0], rain: d.precipitation_sum[0],
      prob: d.precipitation_probability_max ? d.precipitation_probability_max[0] : null, wind: d.wind_speed_10m_max[0], gust: d.wind_gusts_10m_max[0]
    };
    WX_CACHE.set(key, { t: Date.now(), v });
    return v;
  } catch (e) {
    return { error: 'Nie udało się pobrać prognozy (brak połączenia?).' };
  } finally { clearTimeout(to); }
}

const fmtNum = (x, d = 0) => (x === null || x === undefined || !isFinite(x)) ? '–' : Number(x).toFixed(d).replace('.', ',');

function weatherWarnings(w) {
  const out = [];
  if (w.code >= 95) out.push('Ryzyko burzy – zaplanuj zejście ze szczytu przed południem.');
  if (w.gust >= 60) out.push('Silne porywy wiatru – na odsłoniętej grani może być niebezpiecznie.');
  else if (w.wind >= 40) out.push('Silny wiatr na szczycie.');
  if (w.tmin !== null && w.tmin <= 0) out.push('Mróz na szczycie – możliwe oblodzenie szlaku.');
  if (w.prob !== null && w.prob >= 60) out.push('Duża szansa opadów.');
  return out;
}

function weatherInline(w) {
  if (!w || w.error) return `<span class="pl-meta">${escapeHtml((w && w.error) || '')}</span>`;
  if (w.past || w.tooFar) return '';
  const [ico, txt] = WX_CODES[w.code] || ['🌡️', 'Prognoza'];
  return `<span title="${escapeHtml(txt)}">${ico}</span> <span class="pl-meta">${fmtNum(w.tmin)}…${fmtNum(w.tmax)}°C · wiatr do ${fmtNum(w.gust)} km/h${w.prob !== null ? ' · opady ' + fmtNum(w.prob) + '%' : ''}</span>`;
}

let wxToken = 0;

async function renderPlanWeather() {
  const box = $('planWeather');
  const peak = peakById(appState.activeModalPeakId);
  const date = $('planDateInput').value;
  if (!box || !peak || !date) { if (box) { box.classList.add('hidden'); box.innerHTML = ''; } return; }
  const my = ++wxToken;
  box.classList.remove('hidden');
  box.innerHTML = '<div class="wx-box"><span class="wx-muted">Ładowanie prognozy…</span></div>';
  const w = await getWeather(peak, date);
  if (my !== wxToken) return;
  if (w.past) { box.classList.add('hidden'); box.innerHTML = ''; return; }
  if (w.tooFar) { box.innerHTML = `<div class="wx-box">🌤️ Prognoza na ${escapeHtml(formatDatePL(date))} będzie dostępna od <strong>${escapeHtml(formatDatePL(w.from))}</strong> (ok. 16 dni przed wyprawą).</div>`; return; }
  if (w.error) { box.innerHTML = `<div class="wx-box"><span class="wx-muted">${escapeHtml(w.error)}</span></div>`; return; }
  const [ico, txt] = WX_CODES[w.code] || ['🌡️', 'Prognoza'];
  const warns = weatherWarnings(w);
  box.innerHTML = `<div class="wx-box">
    <div class="flex items-center justify-between gap-2"><strong>Prognoza na szczycie (${peak.height} m) – ${escapeHtml(formatDatePL(date))}</strong><span class="wx-muted">Open-Meteo</span></div>
    <div class="wx-row"><span class="wx-big" aria-hidden="true">${ico}</span><span>${escapeHtml(txt)}</span>
      <span>🌡️ ${fmtNum(w.tmin)}…${fmtNum(w.tmax)}°C</span>
      <span>💧 ${fmtNum(w.rain, 1)} mm${w.prob !== null ? ' (' + fmtNum(w.prob) + '%)' : ''}</span>
      <span>💨 ${fmtNum(w.wind)} km/h, porywy ${fmtNum(w.gust)} km/h</span></div>
    ${warns.map(x => `<div class="wx-warn">⚠️ ${escapeHtml(x)}</div>`).join('')}
  </div>`;
}

let exportToken = 0, exportReady = Promise.resolve();

function openExportModal() {
  const sel = $('exportUserSelect');
  sel.innerHTML = '';
  appState.users.forEach(u => {
    const o = document.createElement('option'); o.value = u.id; o.textContent = u.name;
    if (u.id === appState.activeUserId) o.selected = true;
    sel.appendChild(o);
  });
  openOverlayModal('exportModal');
  renderExportPreview();
}

function closeExportModal() { closeOverlayModal('exportModal'); }

function exportRows(uid) {
  const rows = KGP_PEAKS.map(peak => ({ peak, rec: getRecord(uid, peak.id) })).filter(x => x.rec.completed);
  rows.sort((a, b) => (a.rec.completedDate || '9999').localeCompare(b.rec.completedDate || '9999') || a.peak.height - b.peak.height);
  return rows.map(({ peak, rec }) => {
    const comp = rec.companions.map(id => (appState.users.find(u => u.id === id) || {}).name).filter(Boolean);
    const w = rec.workout || {};
    const route = [rec.plan.start, w.dist ? `${w.dist} km` : '', w.elev ? `+${w.elev} m` : ''].filter(Boolean).join(', ');
    return { peak, rec, comp, route, proofs: proofPhotosFor(uid, peak.id) };
  });
}

function renderExportPreview() {
  const uid = $('exportUserSelect').value || appState.activeUserId;
  const u = appState.users.find(x => x.id === uid);
  const withPhotos = $('exportPhotos').checked, withTodo = $('exportTodo').checked;
  const rows = exportRows(uid);
  const missing = rows.filter(r => !r.proofs.length).map(r => r.peak.name);
  $('exportSummary').innerHTML = `Zdobyte: <strong>${rows.length}/${PEAK_COUNT}</strong> · ze zdjęciem: <strong>${rows.length - missing.length}</strong>` +
    (missing.length ? `<br><span class="text-amber-400">Bez zdjęcia: ${escapeHtml(missing.join(', '))}</span>` : '');
  const my = ++exportToken;
  const todo = KGP_PEAKS.filter(p => !getRecord(uid, p.id).completed).sort((a, b) => a.height - b.height);
  const body = rows.map((r, i) => `<tr>
      <td>${i + 1}</td><td><strong>${escapeHtml(r.peak.name)}</strong></td><td>${escapeHtml(r.peak.range)}</td><td>${r.peak.height}</td>
      <td>${escapeHtml(formatDatePL(r.rec.completedDate) || '—')}</td><td>${escapeHtml(r.route || '—')}</td><td>${escapeHtml(r.comp.join(', ') || '—')}</td>
      ${withPhotos ? `<td>${r.proofs.length ? r.proofs.map(p => `<img data-ph="${escapeHtml(p.id)}" alt="${escapeHtml(p.caption || 'zdjęcie ze szczytu')}" />`).join('') : '—'}</td>` : ''}
    </tr>`).join('');
  $('exportPreview').innerHTML = `<div class="ex-doc">
    <h1>Korona Gór Polskich – wykaz zdobytych szczytów</h1>
    <div class="ex-sub">${escapeHtml(u ? u.name : '')} · stan na ${escapeHtml(formatDatePL(todayLocalISO()))} · zdobyte ${rows.length} z ${PEAK_COUNT}</div>
    ${rows.length ? `<table class="ex-table"><thead><tr><th>Lp.</th><th>Szczyt</th><th>Pasmo</th><th>Wys. (m)</th><th>Data</th><th>Trasa / start</th><th>Towarzysze</th>${withPhotos ? '<th>Zdjęcie</th>' : ''}</tr></thead><tbody>${body}</tbody></table>`
      : '<p>Brak zdobytych szczytów w tym dzienniku.</p>'}
    ${withTodo && todo.length ? `<h2>Do zdobycia (${todo.length})</h2><p style="font-size:12px">${todo.map(p => `${escapeHtml(p.name)} (${p.height} m)`).join(', ')}</p>` : ''}
    <div class="ex-sign"><span>Miejscowość, data: ............................................</span><span>Podpis: ............................................</span></div>
  </div>`;
  const imgs = [...$('exportPreview').querySelectorAll('img[data-ph]')];
  exportReady = Promise.all(imgs.map(img => loadThumb(img.dataset.ph).then(src => {
    if (my !== exportToken) return;
    if (src) img.src = src; else img.replaceWith(document.createTextNode('(zdjęcie niedostępne offline)'));
  })));
}

async function printExport() {
  showToast('Przygotowywanie wydruku…');
  await exportReady;
  const area = $('printArea');
  if (area.parentElement !== document.body) document.body.appendChild(area);
  area.innerHTML = $('exportPreview').innerHTML;
  await Promise.all([...area.querySelectorAll('img')].map(i => i.complete ? null : new Promise(r => { i.onload = i.onerror = r; })));
  window.print();
}

function downloadExportCsv() {
  const uid = $('exportUserSelect').value || appState.activeUserId;
  const u = appState.users.find(x => x.id === uid);
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const head = ['Lp.', 'Szczyt', 'Pasmo', 'Wysokość (m)', 'Data zdobycia', 'Punkt startu', 'Dystans (km)', 'Przewyższenie (m)', 'Towarzysze', 'Zdjęcie'];
  const lines = exportRows(uid).map((r, i) => [i + 1, r.peak.name, r.peak.range, r.peak.height, formatDatePL(r.rec.completedDate), r.rec.plan.start || '',
    (r.rec.workout.dist || '').replace('.', ','), r.rec.workout.elev || '', r.comp.join(', '), r.proofs.length ? 'tak' : 'nie'].map(q).join(';'));
  const csv = '\ufeff' + [head.map(q).join(';'), ...lines].join('\r\n');
  const safe = normSearch(u ? u.name : 'dziennik').replace(/[^a-z0-9]+/g, '_');
  downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `KGP_zgloszenie_${safe}_${todayLocalISO()}.csv`);
}

const PL_CITIES = [
  ['Białystok', 53.1325, 23.1688], ['Bielsko-Biała', 49.8224, 19.0584], ['Bydgoszcz', 53.1235, 18.0084], ['Częstochowa', 50.8118, 19.1203],
  ['Gdańsk', 54.352, 18.6466], ['Jelenia Góra', 50.9044, 15.7194], ['Katowice', 50.2649, 19.0238], ['Kielce', 50.8661, 20.6286],
  ['Kraków', 50.0647, 19.945], ['Lublin', 51.2465, 22.5684], ['Łódź', 51.7592, 19.456], ['Nowy Sącz', 49.6218, 20.6972],
  ['Olsztyn', 53.7784, 20.4801], ['Opole', 50.6751, 17.9213], ['Poznań', 52.4064, 16.9252], ['Rzeszów', 50.0412, 21.9991],
  ['Szczecin', 53.4285, 14.5528], ['Toruń', 53.0138, 18.5984], ['Warszawa', 52.2297, 21.0122], ['Wrocław', 51.1079, 17.0385],
  ['Zielona Góra', 51.9356, 15.5062]
];

const ROAD_FACTOR = 1.3, ROAD_KMH = 65;

const roadKm = (a, b) => haversineKm(a.lat, a.lng, b.lat, b.lng) * ROAD_FACTOR;

function parseHours(t) {
  const h = /(\d+)\s*h/.exec(t || ''), m = /(\d+)\s*m/.exec(t || '');
  const v = (h ? +h[1] : 0) + (m ? +m[1] / 60 : 0);
  return v > 0 ? v : 4;
}

function fmtHours(x) { const h = Math.floor(x), m = Math.round((x - h) * 60); return m === 60 ? `${h + 1}h` : (m ? `${h}h ${String(m).padStart(2, '0')}m` : `${h}h`); }

function bestVariant(peak) {
  const ok = peak.variants.filter(v => !v.noSummit);
  const pool = ok.filter(v => v.atlas).length ? ok.filter(v => v.atlas) : (ok.length ? ok : peak.variants);
  return pool.reduce((a, b) => parseHours(b.time) < parseHours(a.time) ? b : a);
}

function plannerSettings() {
  try { return JSON.parse(localStorage.getItem('kgp_planner') || '{}') || {}; } catch (_) { return {}; }
}

function getGeo() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error('Ta przeglądarka nie udostępnia lokalizacji.')); return; }
    navigator.geolocation.getCurrentPosition(p => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, name: 'Twojej lokalizacji' }),
      () => reject(new Error('Nie udało się pobrać lokalizacji – wybierz miasto z listy.')), { timeout: 10000, maximumAge: 600000 });
  });
}

const clampInt = (v, lo, hi, d) => { const n = parseInt(v, 10); return isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };

function buildTrip(seed, cands, D, H, maxKm, home) {
  const used = new Set([seed.id]);
  const h0 = parseHours(bestVariant(seed).time);
  const days = [{ items: [{ peak: seed, v: bestVariant(seed), hours: h0, driveKm: home ? roadKm(home, seed) : 0, long: h0 > H }], hours: h0 }];
  let cur = seed, inter = 0;
  for (;;) {
    const near = cands.filter(p => !used.has(p.id)).map(p => ({ p, d: roadKm(cur, p) })).filter(x => x.d <= maxKm).sort((a, b) => a.d - b.d);
    if (!near.length) break;
    const day = days[days.length - 1];
    let pick = near.find(x => day.hours + x.d / ROAD_KMH + parseHours(bestVariant(x.p).time) <= H);
    let newDay = false;
    if (!pick && days.length < D) { pick = near[0]; newDay = true; }
    if (!pick) break;
    const v = bestVariant(pick.p), hh = parseHours(v.time);
    const item = { peak: pick.p, v, hours: hh, driveKm: pick.d, long: hh > H };
    if (newDay) days.push({ items: [item], hours: hh });
    else { day.items.push(item); day.hours += pick.d / ROAD_KMH + hh; }
    used.add(pick.p.id); inter += pick.d; cur = pick.p;
  }
  const count = days.reduce((a, d) => a + d.items.length, 0);
  const homeKm = home ? roadKm(home, seed) + roadKm(cur, home) : 0;
  return { days, count, inter, homeKm, key: [...used].sort().join('|') };
}

let plannerTrips = [];

async function runPlanner(e) {
  if (e) e.preventDefault();
  const msg = $('plMsg');
  msg.classList.add('hidden');
  const D = clampInt($('plDays').value, 1, 7, 2), H = clampInt($('plHours').value, 2, 14, 8), maxKm = clampInt($('plMaxKm').value, 10, 600, 150);
  $('plDays').value = D; $('plHours').value = H; $('plMaxKm').value = maxKm;
  const region = $('plRegion').value, homeSel = $('plHome').value, includePlanned = $('plIncludePlanned').checked;
  const date = $('plDate').value;
  try { localStorage.setItem('kgp_planner', JSON.stringify({ home: homeSel, region, days: D, hours: H, maxKm, includePlanned })); } catch (_) {  }
  let home = null;
  if (homeSel === 'geo') {
    try { home = await getGeo(); } catch (err) { msg.textContent = err.message; msg.classList.remove('hidden'); return; }
  } else if (homeSel !== 'none') {
    const c = PL_CITIES.find(x => x[0] === homeSel);
    if (c) home = { lat: c[1], lng: c[2], name: c[0] };
  }
  const uid = appState.activeUserId;
  const cands = KGP_PEAKS.filter(p => {
    const r = getRecord(uid, p.id);
    if (r.completed) return false;
    if (!includePlanned && getPeakStatus(r) === 'planned') return false;
    return region === 'all' || String(p.region || '').startsWith(region);
  });
  const out = $('plResults');
  if (!cands.length) { out.innerHTML = '<p class="text-sm text-slate-300">W tym rejonie nie ma już szczytów do zdobycia. 🎉</p>'; plannerTrips = []; return; }
  const trips = cands.map(seed => buildTrip(seed, cands, D, H, maxKm, home));
  trips.sort((a, b) => b.count - a.count || (a.homeKm + a.inter) - (b.homeKm + b.inter));
  const seen = new Set();
  plannerTrips = trips.filter(t => (seen.has(t.key) ? false : (seen.add(t.key), true))).slice(0, 3);
  plannerTrips.forEach(t => t.days.forEach((d, i) => { d.date = date ? addDaysIso(date, i) : ''; }));
  renderPlannerResults(home);
}

function renderPlannerResults(home) {
  const out = $('plResults');
  const canPlan = canEditUser(appState.activeUserId);
  out.innerHTML = '';
  plannerTrips.forEach((t, ti) => {
    const card = document.createElement('div');
    card.className = 'pl-card';
    const kmTotal = Math.round(t.inter + t.homeKm);
    const homeTxt = home ? ` · ok. ${kmTotal} km jazdy łącznie z dojazdem z ${escapeHtml(home.name)} i powrotem` : (t.inter ? ` · ok. ${Math.round(t.inter)} km między szczytami` : '');
    card.innerHTML = `<h3>Propozycja ${ti + 1}: ${t.count} ${t.count === 1 ? 'szczyt' : (t.count < 5 ? 'szczyty' : 'szczytów')} w ${t.days.length} ${t.days.length === 1 ? 'dzień' : 'dni'}</h3>
      <p class="pl-meta">${t.days.map(d => d.items.map(x => escapeHtml(x.peak.name)).join(' + ')).join(' → ')}${homeTxt}</p>`;
    t.days.forEach((d, di) => {
      const day = document.createElement('div');
      day.className = 'pl-day';
      day.innerHTML = `<h4>Dzień ${di + 1}${d.date ? ' · ' + escapeHtml(formatDatePL(d.date)) : ''} · marsz ok. ${fmtHours(d.items.reduce((a, x) => a + x.hours, 0))}</h4>`;
      d.items.forEach((x, xi) => {
        const row = document.createElement('div');
        row.className = 'pl-peak';
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = `${x.peak.name} (${x.peak.height} m)`;
        b.onclick = () => openPeakModal(x.peak.id, b);
        row.appendChild(b);
        const drive = (di === 0 && xi === 0) ? (home ? `dojazd ok. ${Math.round(x.driveKm)} km (${fmtHours(x.driveKm / ROAD_KMH)})` : '') : `dojazd ok. ${Math.round(x.driveKm)} km (${fmtHours(x.driveKm / ROAD_KMH)})`;
        const meta = document.createElement('span');
        meta.className = 'pl-meta';
        meta.textContent = `${x.v.name} · ${x.v.dist.toFixed(1).replace('.', ',')} km, +${x.v.ascent} m, ${x.v.time}${drive ? ' · ' + drive : ''}`;
        row.appendChild(meta);
        if (x.long) { const l = document.createElement('span'); l.className = 'pl-long'; l.textContent = 'dłuższa niż Twój limit dzienny'; row.appendChild(l); }
        if (d.date) {
          const wx = document.createElement('span');
          wx.className = 'pl-wx';
          row.appendChild(wx);
          getWeather(x.peak, d.date).then(w => { if (wx.isConnected) wx.innerHTML = weatherInline(w); });
        }
        day.appendChild(row);
      });
      card.appendChild(day);
    });
    const act = document.createElement('div');
    act.className = 'flex flex-wrap justify-end gap-2 mt-3';
    const ics = document.createElement('button');
    ics.type = 'button'; ics.className = 'btn btn-secondary';
    ics.textContent = 'Do kalendarza';
    ics.onclick = () => exportTripIcs(ti);
    act.appendChild(ics);
    if (canPlan) {
      const ap = document.createElement('button');
      ap.type = 'button'; ap.className = 'btn btn-primary';
      ap.textContent = 'Wpisz do planu';
      ap.onclick = () => applyPlannerTrip(ti);
      act.appendChild(ap);
    }
    card.appendChild(act);
    out.appendChild(card);
  });
}

async function applyPlannerTrip(ti) {
  const t = plannerTrips[ti];
  if (!t) return;
  if (!t.days[0].date) { await uiAlert('Ustaw datę wyjazdu, żeby wpisać szczyty do planu z datami.'); $('plDate').focus(); return; }
  const uid = appState.activeUserId;
  const list = t.days.flatMap(d => d.items.map(x => ({ ...x, date: d.date })));
  const overwrite = list.filter(x => { const p = getRecord(uid, x.peak.id).plan; return p.date && p.date !== x.date; });
  const msgTxt = list.map(x => `${formatDatePL(x.date)} – ${x.peak.name}`).join('\n') +
    (overwrite.length ? `\n\nUwaga: zmieni się data już zaplanowanej wyprawy: ${overwrite.map(x => x.peak.name).join(', ')}.` : '');
  if (!(await uiConfirm('Wpisać do planu?\n\n' + msgTxt, { okText: 'Wpisz do planu' }))) return;
  for (const x of list) {
    await updateRecord(uid, x.peak.id, 'plan', r => {
      r.plan.date = x.date;
      if (!r.plan.start) r.plan.start = x.v.start;
      if (!r.plan.dist) r.plan.dist = String(x.v.dist);
      if (!r.plan.ascent) r.plan.ascent = String(x.v.ascent);
      if (!r.plan.time) r.plan.time = x.v.time;
      const note = `Planer: ${x.v.name}`;
      if (!(r.plan.notes || '').includes(note)) r.plan.notes = (r.plan.notes ? r.plan.notes + '\n' : '') + note;
    });
  }
  updateStatsPanel(); renderCurrentView();
  showToast(`Wpisano do planu: ${list.length} ${list.length === 1 ? 'szczyt' : 'szczyty'}.`);
}

const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : 0; };

const fmtInt = (n) => Math.round(n).toLocaleString('pl-PL');

function plural(n, one, few, many) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (n === 1) return one;
  return (b >= 2 && b <= 4 && (a < 12 || a > 14)) ? few : many;
}

function userStats(uid) {
  let peaks = 0, km = 0, asc = 0, high = 0;
  const days = new Set();
  KGP_PEAKS.forEach(p => {
    const r = getRecord(uid, p.id);
    if (r.completed) { peaks++; high = Math.max(high, p.height); if (r.completedDate) days.add(r.completedDate); }
    km += num(r.workout && r.workout.dist);
    asc += num(r.workout && r.workout.elev);
  });
  return { peaks, km, asc, high, days: days.size };
}

const myUserId = () => (appState.account && appState.users.some(u => u.id === appState.account.userId)) ? appState.account.userId : appState.activeUserId;

let leafletTracksLayer = null;

function tracksShown() { try { return localStorage.getItem('kgp_tracks') !== '0'; } catch (_) { return true; } }

function userTracks(uid) {
  return KGP_PEAKS.map(p => ({ peak: p, rec: getRecord(uid, p.id) }))
    .map(x => ({ ...x, pts: ((x.rec.workout && x.rec.workout.trackPoints) || []).filter(q => Array.isArray(q) && isFinite(q[0]) && isFinite(q[1])) }))
    .filter(x => x.pts.length >= 2);
}

function drawMapTracks() {
  const btn = $('mapTracksBtn');
  const tracks = userTracks(appState.activeUserId);
  const on = tracksShown();
  if (btn) {
    btn.textContent = `🥾 Moje ślady (${tracks.length})`;
    btn.setAttribute('aria-pressed', String(on));
    btn.classList.toggle('chip-on', on);
  }
  if (typeof L === 'undefined' || !leafletMap) return;
  if (!leafletTracksLayer) leafletTracksLayer = L.layerGroup().addTo(leafletMap);
  leafletTracksLayer.clearLayers();
  if (!on) return;
  tracks.forEach(({ peak, rec, pts }) => {
    const w = rec.workout || {};
    const info = document.createElement('div');
    info.style.cssText = 'font-family:inherit;min-width:180px;';
    info.innerHTML = `<div style="font-weight:800;font-size:14px">${escapeHtml(peak.name)}</div>
      <div style="font-size:12px;color:var(--pop-muted)">${escapeHtml(formatDatePL(rec.completedDate) || 'bez daty')}${w.dist ? ' · ' + escapeHtml(w.dist) + ' km' : ''}${w.elev ? ' · +' + escapeHtml(w.elev) + ' m' : ''}</div>`;
    L.polyline(pts.map(q => [q[0], q[1]]), { color: '#e11d48', weight: 4, opacity: 0.9 }).bindPopup(info).addTo(leafletTracksLayer);
  });
}

function toggleMapTracks() {
  try { localStorage.setItem('kgp_tracks', tracksShown() ? '0' : '1'); } catch (_) {  }
  drawMapTracks();
}

function fitMapToTracks() {
  const pts = userTracks(appState.activeUserId).flatMap(t => t.pts.map(q => [q[0], q[1]]));
  if (!pts.length) { showToast('Nie ma jeszcze wczytanych śladów GPX.'); return; }
  try { localStorage.setItem('kgp_tracks', '1'); } catch (_) {  }
  drawMapTracks();
  if (leafletMap) leafletMap.fitBounds(L.latLngBounds(pts), { padding: [30, 30], maxZoom: 14 });
}

async function showTrackOnMap() {
  const id = appState.activeModalPeakId;
  if (!id) return;
  const pts = ((getRecord(appState.activeUserId, id).workout || {}).trackPoints || []).map(q => [q[0], q[1]]);
  if (pts.length < 2) return;
  await closePeakModal();
  try { localStorage.setItem('kgp_tracks', '1'); } catch (_) {  }
  setView('map');
  setTimeout(() => { if (leafletMap) leafletMap.fitBounds(L.latLngBounds(pts), { padding: [30, 30], maxZoom: 15 }); }, 150);
}

function badgesFor(uid) {
  const done = KGP_PEAKS.filter(p => getRecord(uid, p.id).completed);
  const recs = done.map(p => getRecord(uid, p.id));
  const dates = recs.map(r => r.completedDate).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d || '')).sort();
  const st = userStats(uid);
  const reg = (r) => KGP_PEAKS.filter(p => String(p.region || '').startsWith(r));
  const cnt = (r) => reg(r).filter(p => getRecord(uid, p.id).completed).length;
  const sameDay = dates.reduce((m, d) => Math.max(m, dates.filter(x => x === d).length), 0);
  let window3 = 0;
  dates.forEach((d, i) => { window3 = Math.max(window3, dates.slice(i).filter(x => daysBetween(d, x) <= 2).length); });
  const winter = recs.filter(r => [12, 1, 2].includes(+String(r.completedDate || '').slice(5, 7))).length;
  const withTeam = recs.filter(r => r.companions && r.companions.length).length;
  const withPhoto = done.filter(p => hasPhoto(uid, p.id)).length;
  const B = (id, icon, name, desc, cur, goal) => ({ id, icon, name, desc, earned: cur >= goal, cur: Math.min(cur, goal), goal });
  return [
    B('first', '🥾', 'Pierwszy krok', 'Zdobądź pierwszy szczyt Korony.', st.peaks, 1),
    B('p5', '🏕️', 'Na szlaku', 'Zdobądź 5 szczytów.', st.peaks, 5),
    B('p10', '⛺', 'Dziesiątka', 'Zdobądź 10 szczytów.', st.peaks, 10),
    B('p14', '🌗', 'Półmetek', 'Zdobądź połowę Korony – 14 szczytów.', st.peaks, 14),
    B('p20', '🦅', 'Dwadzieścia', 'Zdobądź 20 szczytów.', st.peaks, 20),
    B('crown', '👑', 'Korona Gór Polskich', 'Zdobądź wszystkie 28 szczytów.', st.peaks, PEAK_COUNT),
    B('sudety', '🌲', 'Wszystkie Sudety', 'Zdobądź wszystkie szczyty sudeckie.', cnt('Sudety'), reg('Sudety').length),
    B('karpaty', '🏔️', 'Wszystkie Karpaty', 'Zdobądź wszystkie szczyty karpackie.', cnt('Karpaty'), reg('Karpaty').length),
    B('k1000', '⛰️', 'Tysięcznik', 'Zdobądź szczyt powyżej 1000 m.', st.high >= 1000 ? 1 : 0, 1),
    B('k1500', '🗻', 'Pierwszy 1500+', 'Zdobądź szczyt powyżej 1500 m.', st.high >= 1500 ? 1 : 0, 1),
    B('rysy', '🇵🇱', 'Dach Polski', 'Zdobądź Rysy.', getRecord(uid, 'rysy').completed ? 1 : 0, 1),
    B('double', '✌️', 'Dublet', '2 szczyty tego samego dnia.', sameDay, 2),
    B('weekend', '🚗', 'Weekend w górach', '3 szczyty w ciągu 3 dni.', window3, 3),
    B('winter', '❄️', 'Zimowe wejście', 'Zdobądź szczyt w grudniu, styczniu lub lutym.', winter, 1),
    B('team', '🤝', 'Drużyna', '5 szczytów zdobytych razem z kimś z ekipy.', withTeam, 5),
    B('photo', '📷', 'Fotoreporter', '10 zdobytych szczytów ze zdjęciem.', withPhoto, 10),
    B('km100', '🥾', 'Setka', 'Przejdź łącznie 100 km (z treningów).', Math.floor(st.km), 100),
    B('asc5000', '📈', 'Pod chmury', 'Łącznie 5000 m przewyższenia (z treningów).', Math.floor(st.asc), 5000)
  ];
}

function checkNewBadges() {
  const uid = appState.account && appState.account.userId;
  if (!uid || !appState.users.some(u => u.id === uid)) return;
  const key = 'kgp_badges_' + uid;
  const earned = badgesFor(uid).filter(b => b.earned);
  let prev = null;
  try { prev = JSON.parse(localStorage.getItem(key) || 'null'); } catch (_) { prev = null; }
  try { localStorage.setItem(key, JSON.stringify(earned.map(b => b.id))); } catch (_) {  }
  if (!Array.isArray(prev)) return;
  const fresh = earned.filter(b => !prev.includes(b.id));
  if (fresh.length) setTimeout(() => showToast(`🏅 Nowa odznaka: ${fresh.map(b => b.icon + ' ' + b.name).join(', ')}`), 400);
}

function switchAchTabBase(t) {
  ['history', 'badges'].forEach(x => {
    const on = x === t;
    $('achTab_' + x).setAttribute('aria-selected', String(on));
    $('achTab_' + x).tabIndex = on ? 0 : -1;
    $('achPanel_' + x).classList.toggle('hidden', !on);
  });
  renderAchievements();
}

function renderAchievements() {
  const uid = appState.activeUserId;
  const u = appState.users.find(x => x.id === uid);
  $('achFor').textContent = u ? `Dziennik: ${u.name}` : '';
  const st = userStats(uid);

  const done = KGP_PEAKS.map(p => ({ p, r: getRecord(uid, p.id) })).filter(x => x.r.completed)
    .sort((a, b) => (b.r.completedDate || '0').localeCompare(a.r.completedDate || '0'));
  const h = $('achPanel_history');
  h.innerHTML = '';
  const sum = document.createElement('div');
  sum.className = 'ach-sum';
  sum.innerHTML = `<div><strong>${st.peaks}</strong><span>${plural(st.peaks, 'zdobyty', 'zdobyte', 'zdobytych')}</span></div>
    <div><strong>${fmtInt(done.reduce((a, x) => a + x.p.height, 0))} m</strong><span>suma wysokości</span></div>
    <div><strong>${PEAK_COUNT - st.peaks}</strong><span>zostało</span></div>
    <div><strong>${st.days}</strong><span>${plural(st.days, 'dzień', 'dni', 'dni')} w górach</span></div>
    <div><strong>${fmtInt(st.km)}</strong><span>km</span></div>
    <div><strong>+${fmtInt(st.asc)}</strong><span>m przewyższenia</span></div>`;
  h.appendChild(sum);
  if (!done.length) {
    const e = document.createElement('p'); e.className = 'card-dashed empty-box'; e.textContent = 'Historia pojawi się po zdobyciu pierwszego szczytu.'; h.appendChild(e);
  }
  const groups = new Map();
  done.forEach(x => { const y = /^\d{4}/.test(x.r.completedDate || '') ? x.r.completedDate.slice(0, 4) : 'Bez daty'; if (!groups.has(y)) groups.set(y, []); groups.get(y).push(x); });
  groups.forEach((items, year) => {
    const km = items.reduce((a, x) => a + num(x.r.workout.dist), 0), asc = items.reduce((a, x) => a + num(x.r.workout.elev), 0);
    const sec = document.createElement('section');
    sec.className = 'ach-year';
    sec.innerHTML = `<h3>${escapeHtml(year)}</h3><p class="ach-year-sum">${items.length} ${plural(items.length, 'szczyt', 'szczyty', 'szczytów')}${km ? ' · ' + fmtInt(km) + ' km' : ''}${asc ? ' · +' + fmtInt(asc) + ' m' : ''}</p>`;
    const ol = document.createElement('ol');
    ol.className = 'ach-timeline';
    items.forEach(({ p, r }) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'ach-item';
      b.setAttribute('aria-label', `${p.name}, ${formatDatePL(r.completedDate) || 'bez daty'} – otwórz kartę szczytu`);
      const frame = frameInner(uid, p, ['far', 'main', 'near']);
      const cover = frame.cover;
      const comp = r.companions.map(id => (appState.users.find(x => x.id === id) || {}).name).filter(Boolean);
      const stats = [r.workout.dist ? r.workout.dist + ' km' : '', r.workout.elev ? '+' + r.workout.elev + ' m' : '', r.workout.time || ''].filter(Boolean).join(' · ');
      b.innerHTML = `<span class="ach-thumb" ${cover ? `data-cover="${escapeHtml(cover.id)}"` : ''}>${frame.html}</span>
        <span class="ach-body"><strong>${escapeHtml(p.name)}</strong>
        <span class="ach-meta">${escapeHtml(p.range)} · ${p.height} m${stats ? ' · ' + escapeHtml(stats) : ''}</span>
        <span class="ach-date">${escapeHtml(formatDatePL(r.completedDate) || 'bez daty')}${comp.length ? ' · z: ' + escapeHtml(comp.join(', ')) : ' · solo'}</span></span>
        <span class="ach-stamp"><svg class="ico" viewBox="0 0 24 24" role="img" aria-label="Zdobyty"><path d="M5 12l5 5 9-10"/></svg></span>`;
      b.onclick = () => { closeAchievements(); openPeakModal(p.id, null); };
      li.appendChild(b); ol.appendChild(li);
      if (cover) loadThumb(cover.id).then(src => { const img = b.querySelector('img'); if (src && img) { img.src = src; img.classList.remove('frame-wait'); } });
    });
    sec.appendChild(ol);
    h.appendChild(sec);
  });

  const list = badgesFor(uid);
  const g = $('achPanel_badges');
  const earned = list.filter(b => b.earned).length;
  g.innerHTML = `<p class="eyebrow mb-3">Zdobyte odznaki: ${earned} / ${list.length}</p>`;
  const grid = document.createElement('ul');
  grid.className = 'badge-grid';
  list.forEach(b => {
    const li = document.createElement('li');
    li.className = 'badge' + (b.earned ? ' badge-on' : '');
    const pct = Math.round(100 * b.cur / b.goal);
    li.innerHTML = `<span class="badge-ico" aria-hidden="true">${b.icon}</span><strong>${escapeHtml(b.name)}</strong>
      <span class="badge-desc">${escapeHtml(b.desc)}</span>
      ${b.earned ? '<span class="badge-state">Zdobyta</span>' : `<span class="badge-bar" role="progressbar" aria-label="Postęp: ${b.cur} z ${b.goal}" aria-valuemin="0" aria-valuemax="${b.goal}" aria-valuenow="${b.cur}"><span style="width:${pct}%"></span></span><span class="badge-state">${fmtInt(b.cur)} / ${fmtInt(b.goal)}</span>`}`;
    grid.appendChild(li);
  });
  g.appendChild(grid);
}

const GOAL_SCOPES = { all: 'Cała Korona', Sudety: 'Wszystkie Sudety', Karpaty: 'Wszystkie Karpaty' };

function sanitizeGoals(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.filter(g => g && typeof g.id === 'string' && /^[\w.\-]{1,60}$/.test(g.id) && GOAL_SCOPES[g.scope] && /^\d{4}-\d{2}-\d{2}$/.test(g.deadline || ''))
    .slice(0, 20).map(g => ({ id: g.id, title: String(g.title || '').trim().slice(0, 80), scope: g.scope, deadline: g.deadline, createdAt: String(g.createdAt || '') }));
}

function renderRanking() {
  const box = $('rankList');
  if (!box) return;
  const metric = $('rankMetric').value;
  const rows = appState.users.map(u => ({ u, s: userStats(u.id) }));
  const val = (s) => metric === 'km' ? s.km : metric === 'asc' ? s.asc : metric === 'high' ? s.high : s.peaks;
  const fmt = (s) => metric === 'km' ? fmtInt(s.km) + ' km' : metric === 'asc' ? '+' + fmtInt(s.asc) + ' m' : metric === 'high' ? (s.high ? s.high + ' m' : '—') : `${s.peaks}/${PEAK_COUNT}`;
  rows.sort((a, b) => val(b.s) - val(a.s) || a.u.name.localeCompare(b.u.name, 'pl'));
  const max = Math.max(1, ...rows.map(r => val(r.s)));
  box.innerHTML = '';
  let place = 0, prev = null, mine = null, ahead = null;
  const me = myUserId();
  rows.forEach((r, i) => {
    if (val(r.s) !== prev) { place = i + 1; prev = val(r.s); }
    if (r.u.id === me) { mine = { place, r }; ahead = place > 1 ? rows.filter(x => val(x.s) > val(r.s)).pop() : null; }
    const li = document.createElement('li');
    li.className = 'rank-row';
    const pos = val(r.s) > 0 ? (place < 10 ? '0' : '') + place : '–';
    li.innerHTML = `<span class="rank-pos">${pos}</span>
      <span class="rank-av" style="background:${safeColor(r.u.color)};color:${inkOn(r.u.color)}" aria-hidden="true">${escapeHtml(r.u.name.slice(0, 1).toUpperCase())}</span>
      <span class="rank-mid"><span class="rank-name">${escapeHtml(r.u.name)}</span>
      <span class="rank-bar"><span style="width:${Math.round(100 * val(r.s) / max)}%"></span></span></span>
      <span class="rank-val">${fmt(r.s)}</span>`;
    box.appendChild(li);
  });
  const card = $('teamPlace');
  card.classList.toggle('hidden', !mine || rows.length < 2);
  if (mine && rows.length >= 2) {
    const diff = ahead ? val(ahead.s) - val(mine.r.s) : 0;
    const unit = metric === 'km' ? 'km' : metric === 'peaks' ? plural(diff, 'szczytu', 'szczytów', 'szczytów') : 'm';
    card.innerHTML = `<span class="place-nr">${mine.place < 10 ? '0' : ''}${mine.place}</span><span class="min-w-0"><strong>Jesteś na ${mine.place}. miejscu</strong>
      <span>${ahead ? `${escapeHtml(ahead.u.name)} jest przed Tobą o ${fmtInt(diff)} ${unit}` : 'Prowadzisz w ekipie'}</span></span>`;
  }
  renderTeamRecent();
}

function renderTeamRecent() {
  const box = $('teamRecent');
  if (!box) return;
  const items = appState.users.flatMap(u => KGP_PEAKS.map(p => ({ u, p, r: getRecord(u.id, p.id) })).filter(x => x.r.completed && x.r.completedDate))
    .sort((a, b) => b.r.completedDate.localeCompare(a.r.completedDate)).slice(0, 5);
  box.innerHTML = items.length ? '' : '<li class="recent-empty">Nikt w ekipie nie ma jeszcze zdobytego szczytu z datą.</li>';
  items.forEach(({ u, p, r }) => {
    const li = document.createElement('li');
    li.className = 'recent-row';
    li.innerHTML = `<span class="recent-dot" aria-hidden="true"></span><span class="recent-txt"><strong>${escapeHtml(u.name)}</strong> na szczycie: ${escapeHtml(p.name)}</span><span class="recent-date">${escapeHtml(formatDatePL(r.completedDate))}</span>`;
    box.appendChild(li);
  });
}

function renderGoals() {
  const box = $('goalList');
  if (!box) return;
  const goals = appState.users.flatMap(u => sanitizeGoals(u.goals).map(g => ({ ...g, owner: u })))
    .sort((a, b) => a.deadline.localeCompare(b.deadline));
  box.innerHTML = '';
  if (!goals.length) { box.innerHTML = '<p class="peak-note">Brak wspólnych celów. Dodaj pierwszy poniżej.</p>'; }
  const today = todayLocalISO();
  goals.forEach(g => {
    const peaks = g.scope === 'all' ? KGP_PEAKS : KGP_PEAKS.filter(p => String(p.region || '').startsWith(g.scope));
    const left = daysBetween(today, g.deadline);
    const all = peaks.filter(p => appState.users.every(u => getRecord(u.id, p.id).completed)).length;
    const card = document.createElement('div');
    card.className = 'goal-card';
    const per = appState.users.map(u => {
      const d = peaks.filter(p => getRecord(u.id, p.id).completed).length;
      return `<div class="goal-row"><span class="rank-name"><span class="rank-dot" style="background:${safeColor(u.color)}"></span>${escapeHtml(u.name)}</span>
        <span class="rank-bar"><span style="width:${Math.round(100 * d / peaks.length)}%"></span></span><span class="rank-val">${d}/${peaks.length}</span></div>`;
    }).join('');
    const done = all === peaks.length;
    card.innerHTML = `<div class="flex flex-wrap items-start justify-between gap-2">
        <div><strong class="goal-title">${escapeHtml(g.title || GOAL_SCOPES[g.scope])}</strong>
        <p class="text-xs text-slate-400">${escapeHtml(GOAL_SCOPES[g.scope])} · do ${escapeHtml(formatDatePL(g.deadline))} · ${done ? '<span class="text-emerald-400 font-semibold">cel osiągnięty</span>' : left >= 0 ? `zostało ${left} ${plural(left, 'dzień', 'dni', 'dni')}` : '<span class="text-amber-400 font-semibold">termin minął</span>'} · dodał(a): ${escapeHtml(g.owner.name)}</p></div>
      </div>
      <div class="mt-2 space-y-1">${per}</div>
      <p class="text-xs text-slate-300 mt-2">Zdobyte przez wszystkich: <strong>${all}/${peaks.length}</strong></p>`;
    if (canEditUser(g.owner.id)) {
      const del = document.createElement('button');
      del.type = 'button'; del.className = 'btn btn-danger mt-1'; del.textContent = 'Usuń cel';
      del.setAttribute('aria-label', `Usuń cel ${g.title || GOAL_SCOPES[g.scope]}`);
      del.onclick = () => removeGoal(g.owner.id, g.id);
      card.appendChild(del);
    }
    box.appendChild(card);
  });
}

async function saveUserGoals(uid, mutate) {
  await withLock(async () => {
    const cur = await idbGet('users', uid);
    if (!cur) return;
    const next = { ...cur, goals: sanitizeGoals(mutate(sanitizeGoals(cur.goals))), updatedAt: nowIso() };
    await idbPut('users', next);
    markDirty('u', uid, next.updatedAt);
  });
  await reloadAllRecords();
  renderGoals();
  scheduleSync();
}

async function addGoal(e) {
  e.preventDefault();
  const uid = myUserId();
  if (!uid || !canEditUser(uid)) return;
  const scope = $('goalScope').value, deadline = $('goalDeadline').value, title = $('goalTitle').value.trim();
  if (!GOAL_SCOPES[scope]) return;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline)) { await uiAlert('Wybierz termin celu.'); $('goalDeadline').focus(); return; }
  await saveUserGoals(uid, gs => gs.concat([{ id: 'goal_' + Date.now() + '_' + rand(4), title: title || `${GOAL_SCOPES[scope]} do ${formatDatePL(deadline)}`, scope, deadline, createdAt: nowIso() }]));
  $('goalTitle').value = '';
  showToast('Dodano wspólny cel.');
}

async function removeGoal(uid, id) {
  if (!(await uiConfirm('Usunąć ten cel?', { okText: 'Usuń', danger: true }))) return;
  await saveUserGoals(uid, gs => gs.filter(g => g.id !== id));
}

function renderTeamExtras() { renderRanking(); renderGoals(); }

const BORDER_PEAKS = new Set(['rysy', 'sniezka', 'babia-gora', 'orlica', 'kowadlo', 'rudawiec', 'lackowa', 'snieznik', 'wielka-sowa', 'skalnik', 'wysoka', 'radziejowa', 'tarnica', 'biskupia-kopa', 'wysoka-kopa']);

function packItems(peak, plan, w) {
  const month = /^\d{4}-\d{2}/.test(plan.date || '') ? +plan.date.slice(5, 7) : (new Date().getMonth() + 1);
  const winter = [11, 12, 1, 2, 3, 4].includes(month);
  const frost = !!(w && !w.error && !w.past && !w.tooFar && w.tmin !== null && w.tmin <= 0);
  const rain = !!(w && !w.error && !w.past && !w.tooFar && ((w.prob !== null && w.prob >= 40) || w.rain >= 1));
  const hours = parseHours(plan.time || bestVariant(peak).time);
  const lvl = peak.diffLevel || 1;
  const items = [];
  const I = (id, label, why) => items.push({ id, label, why });
  I('water', `Woda (min. ${hours >= 6 ? '2' : '1,5'} l)`, hours >= 6 ? 'długa trasa' : '');
  I('food', 'Jedzenie i przekąski', '');
  I('phone', 'Naładowany telefon + powerbank', '');
  I('map', 'Trasa offline (mapa w telefonie)', '');
  I('aid', 'Apteczka (plastry, folia NRC)', '');
  I('rainjacket', 'Kurtka przeciwdeszczowa', rain ? 'opady w prognozie' : '');
  I('layer', 'Dodatkowa ciepła warstwa', peak.height >= 1200 ? 'na szczycie zimniej' : '');
  if (winter || frost || peak.height >= 1400) I('hat', 'Czapka i rękawiczki', frost ? 'mróz w prognozie' : (winter ? 'sezon zimowy' : 'wysoki szczyt'));
  if ((winter && peak.height >= 900) || frost) I('spikes', 'Raczki / nakładki antypoślizgowe', frost ? 'mróz – możliwe oblodzenie' : 'zima na szlaku');
  if (lvl >= 2 || hours >= 4) I('boots', 'Buty trekkingowe za kostkę', '');
  if (lvl >= 3 || hours >= 5) I('poles', 'Kijki trekkingowe', '');
  if (hours >= 6 || winter) I('lamp', 'Czołówka', winter ? 'krótki dzień' : 'długa trasa');
  if (peak.id === 'rysy') I('helmet', 'Kask', 'łańcuchy i spadające kamienie');
  if (lvl >= 4) I('rescue', 'Numer ratunkowy 985 / aplikacja Ratunek', 'trudny szlak');
  if (BORDER_PEAKS.has(peak.id)) I('id', 'Dowód osobisty', 'szlak przy granicy');
  if (!winter || peak.height >= 1500) I('sun', 'Krem z filtrem i okulary', '');
  I('cash', 'Gotówka (schronisko, parking)', '');
  return items;
}

let packToken = 0;

async function renderPackList() {
  const box = $('packList');
  const peak = peakById(appState.activeModalPeakId);
  if (!box || !peak) return;
  const uid = appState.activeUserId;
  const rec = getRecord(uid, peak.id);
  const plan = { ...rec.plan, date: $('planDateInput').value || rec.plan.date, time: $('planTimeInput').value || rec.plan.time };
  const my = ++packToken;
  let w = null;
  if (plan.date) w = await getWeather(peak, plan.date);
  if (my !== packToken) return;
  const items = packItems(peak, plan, w);
  const packed = new Set(Array.isArray(rec.plan.packed) ? rec.plan.packed : []);
  const done = items.filter(i => packed.has(i.id)).length;
  const ro = !canEditUser(uid);
  box.innerHTML = `<div class="flex items-center justify-between gap-2 mb-2"><h3 class="text-sm font-bold text-slate-50">🎒 Lista do zabrania</h3>
    <span class="text-xs text-slate-300" aria-live="polite">${done}/${items.length} spakowane</span></div>
    <p class="text-xs text-slate-400 mb-2">Dopasowana do szczytu, pory roku${w && !w.error && !w.tooFar && !w.past ? ' i prognozy' : ''}.</p>`;
  const ul = document.createElement('ul');
  ul.className = 'pack-grid';
  items.forEach(it => {
    const li = document.createElement('li');
    const id = 'pk_' + it.id;
    li.innerHTML = `<label for="${id}" class="pack-item"><input type="checkbox" id="${id}" ${packed.has(it.id) ? 'checked' : ''} ${ro ? 'disabled' : ''} class="w-5 h-5 accent-emerald-500" />
      <span><span class="pack-label">${escapeHtml(it.label)}</span>${it.why ? `<span class="pack-why">${escapeHtml(it.why)}</span>` : ''}</span></label>`;
    li.querySelector('input').addEventListener('change', (e) => togglePacked(peak.id, it.id, e.target.checked));
    ul.appendChild(li);
  });
  box.appendChild(ul);
}

async function togglePacked(peakId, itemId, on) {
  await updateRecord(appState.activeUserId, peakId, 'plan', r => {
    const s = new Set(Array.isArray(r.plan.packed) ? r.plan.packed : []);
    on ? s.add(itemId) : s.delete(itemId);
    r.plan.packed = [...s];
  });
  renderPackList();
}

function icsEsc(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }

function icsFold(line) {
  const enc = new TextEncoder();
  let out = '', cur = '', len = 0;
  for (const ch of line) {
    const l = enc.encode(ch).length;
    if (len + l > 74) { out += cur + '\r\n '; cur = ''; len = 1; }
    cur += ch; len += l;
  }
  return out + cur;
}

function buildIcs(events) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const L2 = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//KGP Dziennik//PL', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  events.forEach(e => {
    const d = e.date.replace(/-/g, ''), d2 = addDaysIso(e.date, 1).replace(/-/g, '');
    L2.push('BEGIN:VEVENT', `UID:kgp-${e.peak.id}-${d}@kgp-dziennik`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${d2}`,
      `SUMMARY:${icsEsc(`⛰️ KGP: ${e.peak.name} (${e.peak.height} m)`)}`);
    if (e.location) L2.push(`LOCATION:${icsEsc(e.location)}`);
    L2.push(`GEO:${e.peak.lat};${e.peak.lng}`, `DESCRIPTION:${icsEsc(e.desc || '')}`, `URL:${kgpUrl(e.peak)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc('Jutro wyprawa: ' + e.peak.name)}`, 'TRIGGER:-PT6H', 'END:VALARM', 'END:VEVENT');
  });
  L2.push('END:VCALENDAR');
  return L2.map(icsFold).join('\r\n') + '\r\n';
}

function icsEventFor(peak, plan, extra) {
  const v = extra && extra.v;
  const parts = [];
  if (v) parts.push(`Trasa: ${v.name}`);
  if (plan.dist || (v && v.dist)) parts.push(`Dystans: ${plan.dist || v.dist} km`);
  if (plan.ascent || (v && v.ascent)) parts.push(`Podejścia: ${plan.ascent || v.ascent} m`);
  if (plan.time || (v && v.time)) parts.push(`Czas: ${plan.time || v.time}`);
  if (plan.url) parts.push(`Mapa trasy: ${plan.url}`);
  if (plan.notes) parts.push(plan.notes);
  return { peak, date: plan.date, location: plan.start || (v && v.start) || peak.name, desc: parts.join('\n') };
}

function downloadIcs(events, name) {
  downloadBlob(new Blob([buildIcs(events)], { type: 'text/calendar;charset=utf-8' }), name);
  showToast(`Pobrano plik kalendarza (${events.length} ${plural(events.length, 'wyprawa', 'wyprawy', 'wypraw')}). Otwórz go, aby dodać do kalendarza.`);
}

async function exportPlanIcs() {
  const peak = peakById(appState.activeModalPeakId);
  if (!peak) return;
  const plan = { ...getRecord(appState.activeUserId, peak.id).plan, ...readFields(PLAN_FIELDS) };
  if (!plan.date) { await uiAlert('Ustaw najpierw datę wyprawy.'); $('planDateInput').focus(); return; }
  downloadIcs([icsEventFor(peak, plan)], `KGP_${peak.id}_${plan.date}.ics`);
}

async function exportAllPlannedIcs() {
  const uid = appState.activeUserId, today = todayLocalISO();
  const ev = KGP_PEAKS.map(p => ({ p, r: getRecord(uid, p.id) })).filter(x => !x.r.completed && x.r.plan.date && x.r.plan.date >= today)
    .sort((a, b) => a.r.plan.date.localeCompare(b.r.plan.date)).map(x => icsEventFor(x.p, x.r.plan));
  if (!ev.length) { await uiAlert('Nie ma zaplanowanych wypraw z datą od dziś.'); return; }
  downloadIcs(ev, `KGP_wyprawy_${today}.ics`);
}

async function exportTripIcs(ti) {
  const t = plannerTrips[ti];
  if (!t) return;
  if (!t.days[0].date) { await uiAlert('Ustaw datę wyjazdu, żeby dodać wyjazd do kalendarza.'); $('plDate').focus(); return; }
  const ev = t.days.flatMap(d => d.items.map(x => icsEventFor(x.peak, { date: d.date, start: x.v.start }, { v: x.v })));
  downloadIcs(ev, `KGP_wyjazd_${t.days[0].date}.ics`);
}

function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }

function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

async function buildShareImage(uid, peak) {
  const W = 1080, H = 1350;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const rec = getRecord(uid, peak.id);
  const u = appState.users.find(x => x.id === uid);
  const cover = coverPhotoFor(uid, peak.id);
  let img = null;
  if (cover) { const du = await loadPhotoData(cover.id); if (du) { try { img = await loadImg(du); } catch (_) { img = null; } } }
  if (img) {
    const s = Math.max(W / img.width, H / img.height);
    ctx.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0f766e'); g.addColorStop(1, '#0b1120');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath(); ctx.moveTo(0, 900); ctx.lineTo(330, 520); ctx.lineTo(520, 760); ctx.lineTo(760, 430); ctx.lineTo(W, 860); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  }
  const sh = ctx.createLinearGradient(0, H * 0.35, 0, H); sh.addColorStop(0, 'rgba(2,6,23,0)'); sh.addColorStop(1, 'rgba(2,6,23,0.92)');
  ctx.fillStyle = sh; ctx.fillRect(0, 0, W, H);
  const font = (w, px) => `${w} ${px}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  ctx.textBaseline = 'alphabetic';

  ctx.font = font(700, 34);
  const tag = 'KORONA GÓR POLSKICH';
  const tw = ctx.measureText(tag).width;
  ctx.fillStyle = 'rgba(2,6,23,0.65)'; roundRect(ctx, 60, 60, tw + 48, 64, 32); ctx.fill();
  ctx.fillStyle = '#6ee7b7'; ctx.fillText(tag, 84, 104);

  let px = 128;
  ctx.font = font(900, px);
  while (ctx.measureText(peak.name).width > W - 120 && px > 56) { px -= 4; ctx.font = font(900, px); }
  ctx.fillStyle = '#ffffff';
  ctx.fillText(peak.name, 60, 1000);
  ctx.font = font(600, 44); ctx.fillStyle = '#e2e8f0';
  ctx.fillText(`${peak.height} m n.p.m. · ${peak.range}`, 60, 1066);
  ctx.font = font(500, 38); ctx.fillStyle = '#cbd5e1';
  ctx.fillText(`${u ? u.name : ''}${rec.completedDate ? ' · zdobyte ' + formatDatePL(rec.completedDate) : ''}`, 60, 1124);

  const n = KGP_PEAKS.filter(p => getRecord(uid, p.id).completed).length;
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; roundRect(ctx, 60, 1180, W - 360, 22, 11); ctx.fill();
  ctx.fillStyle = '#10b981'; roundRect(ctx, 60, 1180, Math.max(22, (W - 360) * n / PEAK_COUNT), 22, 11); ctx.fill();
  ctx.font = font(900, 92); ctx.fillStyle = '#ffffff'; ctx.textAlign = 'right';
  ctx.fillText(`${n}/${PEAK_COUNT}`, W - 60, 1222);
  ctx.textAlign = 'left';
  ctx.font = font(500, 30); ctx.fillStyle = '#94a3b8';
  ctx.fillText('szczytów Korony Gór Polskich', 60, 1268);
  return new Promise(res => c.toBlob(b => res(b), 'image/png'));
}

async function sharePeakImage() {
  const peak = peakById(appState.activeModalPeakId);
  if (!peak) return;
  const uid = appState.activeUserId;
  if (!getRecord(uid, peak.id).completed) { showToast('Najpierw oznacz szczyt jako zdobyty.'); return; }
  showToast('Przygotowuję obrazek…');
  const blob = await buildShareImage(uid, peak);
  if (!blob) { await uiAlert('Nie udało się przygotować obrazka.'); return; }
  const name = `KGP_${peak.id}.png`;
  const n = KGP_PEAKS.filter(p => getRecord(uid, p.id).completed).length;
  try {
    const file = new File([blob], name, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: `${peak.name} zdobyta!`, text: `${peak.name} (${peak.height} m) – ${n}/${PEAK_COUNT} Korony Gór Polskich ⛰️` });
      return;
    }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  downloadBlob(blob, name);
  showToast('Zapisano obrazek – możesz go wysłać znajomym.');
}

const SUMMIT_RADIUS_KM = 1.5;

function getGeoPrecise() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error('Ta przeglądarka nie udostępnia lokalizacji.')); return; }
    navigator.geolocation.getCurrentPosition(p => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }),
      () => reject(new Error('Nie udało się ustalić położenia. Sprawdź, czy przeglądarka ma dostęp do lokalizacji.')), { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
  });
}

function nearestPeak(pos) {
  return KGP_PEAKS.map(p => ({ p, d: haversineKm(pos.lat, pos.lng, p.lat, p.lng) })).sort((a, b) => a.d - b.d)[0];
}

async function atSummit() {
  const me = myUserId();
  if (!me || !canEditUser(me)) return;
  const btn = $('atSummitBtn');
  btn.disabled = true;
  showToast('Ustalanie położenia…');
  let pos;
  try { pos = await getGeoPrecise(); } catch (e) { btn.disabled = false; await uiAlert(e.message); return; }
  btn.disabled = false;
  const { p, d } = nearestPeak(pos);
  const dTxt = d < 1 ? `${Math.round(d * 1000)} m` : `${d.toFixed(1).replace('.', ',')} km`;
  if (d > SUMMIT_RADIUS_KM) {
    const go = await uiConfirm(`Nie widzę Cię na szczycie Korony. Najbliższy: ${p.name} (${p.height} m) – ${dTxt} stąd.\n\nOtworzyć jego kartę?`, { okText: 'Otwórz kartę' });
    if (go) openPeakModal(p.id, btn);
    return;
  }
  if (appState.activeUserId !== me) { appState.activeUserId = me; await metaSet('activeUserId', me); applyAccountUi(); renderUserSelect(); }
  const rec = getRecord(me, p.id);
  if (!rec.completed) { openSummit(p, dTxt, btn); return; }
  showToast(`${p.name} masz już zdobytą – możesz dodać zdjęcie.`);
  openSummitPhotos(p.id, btn);
}

let summitPeakId = null, summitWith = new Set();

// Ekran „Jestem na szczycie”: potwierdzenie zdobycia z datą i towarzyszami.
function openSummit(peak, dTxt, returnEl) {
  const me = myUserId();
  summitPeakId = peak.id; summitWith = new Set();
  $('summitScene').innerHTML = sceneSvg(peak);
  $('summitMeta').textContent = `${peak.range} | ${peak.height} m n.p.m.`;
  const n = KGP_PEAKS.filter(x => getRecord(me, x.id).completed).length + 1;
  $('summitStamp').innerHTML = `<span>Zdobyty</span><strong>${n < 10 ? '0' : ''}${n} / ${PEAK_COUNT}</strong>`;
  $('summitPeakName').textContent = peak.name;
  $('summitGps').textContent = `GPS: jesteś przy wierzchołku (${dTxt})`;
  $('summitDate').value = todayLocalISO();
  $('summitDate').max = todayLocalISO();
  const others = appState.users.filter(u => u.id !== me);
  $('summitWithBox').classList.toggle('hidden', !others.length);
  const box = $('summitWith');
  box.innerHTML = '';
  others.forEach(u => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.textContent = u.name; b.setAttribute('aria-pressed', 'false');
    b.onclick = () => { const on = !summitWith.has(u.id); if (on) summitWith.add(u.id); else summitWith.delete(u.id); b.setAttribute('aria-pressed', String(on)); };
    box.appendChild(b);
  });
  openOverlayModal('summitModal', returnEl);
}

function closeSummit() { summitPeakId = null; closeOverlayModal('summitModal'); }

async function confirmSummit() {
  const me = myUserId(), peakId = summitPeakId;
  const p = peakById(peakId);
  if (!p || !me) return;
  const date = $('summitDate').value || todayLocalISO();
  const withIds = [...summitWith];
  $('summitOk').disabled = true;
  try {
    await updateRecord(me, peakId, 'core', r => { r.completed = true; r.completedDate = date; r.autoFrom = ''; });
    if (withIds.length) await updateRecord(me, peakId, 'core', r => { r.companions = [...new Set([...r.companions, ...withIds])]; });
    for (const id of withIds) await updateRecord(id, peakId, 'core', r => {
      r.companions = [...new Set([...r.companions, me])];
      if (!r.completed) { r.completed = true; r.completedDate = date; r.autoFrom = me; }
    }, { companion: true });
  } finally { $('summitOk').disabled = false; }
  closeSummit();
  renderUserSelect(); updateStatsPanel(); renderCurrentView();
  const n = KGP_PEAKS.filter(x => getRecord(me, x.id).completed).length;
  showToast(`Gratulacje! ${p.name} – ${n}/${PEAK_COUNT}.`);
  openSummitPhotos(peakId, $('atSummitBtn'));
}

function openSummitPhotos(peakId, btn) {
  openPeakModal(peakId, btn);
  switchModalTab('photos');
  const cam = $('cameraBtn');
  if (cam) { cam.classList.add('pulse-once'); setTimeout(() => cam.focus(), 120); }
}
