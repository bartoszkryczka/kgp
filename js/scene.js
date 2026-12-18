// Profile gór rysowane w SVG (zamiast zdjęć), grupy pasm, kadr szczytu i przełącznik „Zdjęcia”.
const PEAK_KIND = { rysy: 'jag', wysoka: 'jag', sniezka: 'cone', mogielica: 'cone', lackowa: 'cone', waligora: 'cone', sleza: 'cone', 'szczeliniec-wielki': 'table' };

const PEAK_GROUPS = [
  ['Tatry i Pieniny', ['rysy', 'wysoka']],
  ['Beskidy i Bieszczady', ['babia-gora', 'tarnica', 'turbacz', 'radziejowa', 'skrzyczne', 'mogielica', 'lackowa', 'czupel', 'lubomir']],
  ['Sudety Zachodnie', ['sniezka', 'wysoka-kopa', 'skalnik', 'skopiec']],
  ['Sudety Środkowe', ['orlica', 'wielka-sowa', 'jagodna', 'waligora', 'szczeliniec-wielki', 'chelmiec', 'klodzka-gora', 'sleza']],
  ['Sudety Wschodnie', ['snieznik', 'rudawiec', 'kowadlo', 'biskupia-kopa']],
  ['Góry Świętokrzyskie', ['lysica']]
];

const PEAK_RANK = {};
[...KGP_PEAKS].sort((a, b) => b.height - a.height).forEach((p, i) => { PEAK_RANK[p.id] = i + 1; });

function peakNr(id) { const n = PEAK_RANK[id] || 0; return `${n < 10 ? '0' : ''}${n} / ${KGP_PEAKS.length}`; }

// i – stały indeks szczytu (miejsce w rankingu wysokości minus 1), kind – kształt, h – wysokość w metrach.
function scene(i, kind, h) {
  const rel = Math.max(0, Math.min(1, (h - 600) / 1900)), A = 30 + rel * 48, c = 75 + (i * 37) % 50;
  const w = kind === 'jag' ? 30 : kind === 'cone' ? 28 : kind === 'table' ? 44 : 50;
  const n = kind === 'jag' ? 7 : kind === 'cone' ? 1.2 : 2.5, f = kind === 'jag' ? 0.5 : 0.2;
  function r(c, w, A, n, f, base, ph, flat) {
    let s = 'M0 120';
    for (let x = 0; x <= 200; x += 4) {
      let y = 120 - base - A * Math.exp(-Math.pow((x - c) / w, 2)) - n * Math.sin(x * f + i * 1.7 + ph) - n * 0.5 * Math.sin(x * f * 2.3 + i + ph);
      if (flat) y = Math.max(y, 120 - base - A * 0.7);
      s += ' L' + x + ' ' + y.toFixed(1);
    }
    return s + ' L200 120Z';
  }
  const c2 = c > 100 ? c - 60 : c + 60;
  return { far: r(c2, 60, A * 0.5, 2, 0.13, 50, 2, false), main: r(c, w, A, n, f, 26, 0, kind === 'table'), near: r(c2, 80, 12, 2.5, 0.08, 10, 4, false), front: r(c, 120, 6, 2, 0.05, 0, 7, false), ax: c, ay: 120 - 26 - A };
}

const sceneCache = {};

function peakScene(peak) {
  if (!sceneCache[peak.id]) sceneCache[peak.id] = scene((PEAK_RANK[peak.id] || 1) - 1, PEAK_KIND[peak.id] || 'dome', peak.height);
  return sceneCache[peak.id];
}

const SCENE_FILL = { far: '#7C8370', main: '#3F4D36', near: '#263020', front: '#12150F' };

// layers: które warstwy narysować; extra: dodatkowe elementy SVG (np. linia trasy).
function sceneSvg(peak, layers, extra) {
  const s = peakScene(peak);
  return `<svg class="scene" viewBox="0 0 200 120" preserveAspectRatio="none" aria-hidden="true">${(layers || ['far', 'main', 'near', 'front']).map(k => `<path d="${s[k]}" fill="${SCENE_FILL[k]}"/>`).join('')}${extra || ''}</svg>`;
}

function photosOn() { try { return localStorage.getItem('kgp_photos') !== '0'; } catch (_) { return true; } }

function setPhotosOn(on) { try { localStorage.setItem('kgp_photos', on ? '1' : '0'); } catch (_) { /* */ } }

// Zdjęcie do kadru: okładka szczytu, o ile przełącznik „Zdjęcia” jest włączony.
function framePhotoFor(uid, peakId) { return photosOn() ? coverPhotoFor(uid, peakId) : null; }

// Zawartość kadru: profil góry, a na nim (jeśli jest i wolno) zdjęcie użytkownika. Element nadrzędny dostaje data-cover.
function frameInner(uid, peak, layers) {
  const cover = framePhotoFor(uid, peak.id);
  const img = cover ? (photoUrlCache.has(cover.id) ? `<img alt="" data-loaded="1" src="${photoUrlCache.get(cover.id)}" class="frame-photo" />` : '<img alt="" class="frame-photo frame-wait" />') : '';
  return { html: sceneSvg(peak, layers) + img, cover };
}
