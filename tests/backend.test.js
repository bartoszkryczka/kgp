// Testy backendu (Code.gs): konta, uprawnienia, synchronizacja, zdjęcia, ślady GPX, migracje.
// Uruchom: node tests/backend.test.js
const assert = require('assert');
const { createEnv } = require('./gas_mock');
let ok = 0, bad = 0;
const T = (n, f) => { try { f(); ok++; console.log('  ok  ', n); } catch (e) { bad++; console.log('  FAIL', n, '\n       ', String(e.message).split('\n')[0]); } };
const TEAM = 'secret-token';
const iso = (e, off = 0) => new Date(Date.now() + e.st.offset + off).toISOString();
function team() {
  const e = createEnv();
  const a = e.call({ action: 'register', teamCode: TEAM, login: 'ala', password: 'haslo1234', name: 'Ala' });
  const o = e.call({ action: 'register', teamCode: TEAM, login: 'ola', password: 'haslo1234', name: 'Ola' });
  return { e, A: a.session, au: a.account.userId, O: o.session, ou: o.account.userId };
}
const wk = (x = {}) => Object.assign({ dist: '', elev: '', time: '', kcal: '', hr: '', trackPoints: [], screenshotPhotoId: '' }, x);
const rec = (e, uid, peak, x = {}) => Object.assign({ key: uid + '__' + peak, userId: uid, peakId: peak, completed: false, completedDate: '', companions: [], autoFrom: '',
  plan: { date: '', start: '', url: '', dist: '', ascent: '', time: '', notes: '' }, workout: wk(), coreAt: iso(e), planAt: iso(e), workoutAt: iso(e), updatedAt: iso(e) }, x);
const sync = (e, S, x) => e.call(Object.assign({ action: 'sync', session: S, sinceRev: 0, users: [], records: [], photos: [], deletedIds: {} }, x));
const track = (n = 50, d = 0) => Array.from({ length: n }, (_, i) => [50.7 + i * 0.001 + d, 15.7 + i * 0.001, 1000 + i]);
const png = 'data:image/jpeg;base64,' + Buffer.from('obraz').toString('base64');

console.log('KONTA I UPRAWNIENIA');
T('rejestracja: pierwsze konto administratorem, zły kod ekipy odrzucony', () => { const e = createEnv(); assert.strictEqual(e.call({ action: 'register', teamCode: 'zly', login: 'x1x', password: 'haslo1234', name: 'X' }).code, 'TEAMCODE'); const r = e.call({ action: 'register', teamCode: TEAM, login: 'ala', password: 'haslo1234', name: 'Ala' }); assert.strictEqual(r.account.role, 'admin'); });
T('logowanie: złe hasło odrzucone, hasło nie jest zapisane jawnie', () => { const { e } = team(); assert.strictEqual(e.call({ action: 'login', login: 'ala', password: 'zle' }).code, 'BADCRED'); assert(e.call({ action: 'login', login: 'ala', password: 'haslo1234' }).ok); assert(!e.dbFile().content.includes('haslo1234')); });
T('sync bez sesji odrzucony', () => { const { e } = team(); assert.strictEqual(e.call({ action: 'sync' }).code, 'SESSION'); });
T('członek nie zmieni cudzego planu (serwer odrzuca i odsyła swoją wersję)', () => { const { e, O, au } = team(); const r = sync(e, O, { records: [rec(e, au, 'rysy', { plan: { start: 'HACK' } })] }); assert.strictEqual(r.rejected.length, 1); assert(!e.dbFile().content.includes('HACK')); });
T('wspólne zdobycie przez towarzysza jest akceptowane', () => { const { e, O, ou, au } = team(); e.advance(1000); const r = sync(e, O, { records: [rec(e, au, 'sleza', { completed: true, completedDate: '2026-06-01', companions: [ou], autoFrom: ou })] }); assert.deepStrictEqual(r.rejected, []); });

console.log('SYNCHRONIZACJA I ZDJĘCIA');
T('delta: drugi odczyt bez zmian nic nie zwraca', () => { const { e, A, au } = team(); const r1 = sync(e, A, { records: [rec(e, au, 'sleza', { completed: true })] }); const r2 = sync(e, A, { sinceRev: r1.rev }); assert.strictEqual(r2.records.length, 0); });
T('sekcje rekordu scalają się osobno', () => { const { e, A, au } = team(); e.advance(1000); sync(e, A, { records: [rec(e, au, 'tarnica', { plan: { start: 'Wołosate' }, coreAt: iso(e, -9e6), workoutAt: iso(e, -9e6) })] }); e.advance(1000); sync(e, A, { records: [rec(e, au, 'tarnica', { completed: true, planAt: iso(e, -9e6), workoutAt: iso(e, -9e6) })] }); const r = sync(e, A).records[0]; assert(r.completed); assert.strictEqual(r.plan.start, 'Wołosate'); });
T('zdjęcie: metadane, plik na Dysku, odczyt', () => { const { e, A, au } = team(); const r = sync(e, A, { photos: [{ id: 'ph1', userId: au, peakId: 'sleza', kind: 'gallery', caption: '', createdAt: iso(e), updatedAt: iso(e) }] }); assert.deepStrictEqual(r.needPhotos, ['ph1']); assert(e.call({ action: 'putPhoto', session: A, id: 'ph1', dataUrl: png }).ok); assert.strictEqual(e.call({ action: 'getPhoto', session: A, id: 'ph1' }).dataUrl, png); assert(!e.dbFile().content.includes('base64')); });
T('uszkodzona baza: błąd i plik nienadpisany', () => { const { e, A, au } = team(); sync(e, A, { records: [rec(e, au, 'sleza', { completed: true })] }); const f = e.dbFile(); f.content = f.content.slice(0, -20); const before = f.content; assert.strictEqual(sync(e, A).code, 'CORRUPT'); assert.strictEqual(f.content, before); });

console.log('ŚLADY GPX W OSOBNYCH PLIKACH');
T('ślad trafia do osobnego pliku; w bazie tylko odnośnik', () => {
  const { e, A, au } = team(); sync(e, A, { records: [rec(e, au, 'sniezka', { completed: true, workout: wk({ dist: '12', trackPoints: track() }) })] });
  const db = JSON.parse(e.dbFile().content); const w = db.records[0].workout;
  assert(!w.trackPoints, 'baza nie może zawierać punktów'); assert(w.trackFile && w.trackHash);
  assert.strictEqual(e.live(/^KGP_track_/).length, 1); assert.strictEqual(e.st.folders.find(f => f.name === 'KGP_Tracker_Tracks').name, 'KGP_Tracker_Tracks');
});
T('odpowiedź zawiera pełny ślad, bez wewnętrznych pól', () => { const { e, A, au } = team(); const t = track(); sync(e, A, { records: [rec(e, au, 'sniezka', { workout: wk({ trackPoints: t }) })] }); const r = sync(e, A).records[0]; assert.deepStrictEqual(r.workout.trackPoints, t); assert(!('trackFile' in r.workout) && !('trackHash' in r.workout)); });
T('ponowne wysłanie tego samego śladu: bez zmian w bazie i bez nowego pliku', () => {
  const { e, A, au } = team(); const t = track(); const one = rec(e, au, 'sniezka', { workout: wk({ trackPoints: t }) }); const copy = () => JSON.parse(JSON.stringify(one));
  const r1 = sync(e, A, { records: [copy()] });
  const content = e.dbFile().content; const r2 = sync(e, A, { sinceRev: r1.rev, records: [copy()] });
  assert.strictEqual(r2.rev, r1.rev); assert.strictEqual(e.dbFile().content, content); assert.strictEqual(e.live(/^KGP_track_/).length, 1);
});
T('zmiana śladu: nowy plik, stary w koszu', () => { const { e, A, au } = team(); sync(e, A, { records: [rec(e, au, 'sniezka', { workout: wk({ trackPoints: track() }) })] }); e.advance(2000); sync(e, A, { records: [rec(e, au, 'sniezka', { workout: wk({ trackPoints: track(60, 0.01) }), workoutAt: iso(e), updatedAt: iso(e) })] }); assert.strictEqual(e.live(/^KGP_track_/).length, 1); assert.strictEqual(sync(e, A).records[0].workout.trackPoints.length, 60); });
T('usunięcie śladu (pusty trening): plik w koszu', () => { const { e, A, au } = team(); sync(e, A, { records: [rec(e, au, 'sniezka', { workout: wk({ trackPoints: track() }) })] }); e.advance(2000); sync(e, A, { records: [rec(e, au, 'sniezka', { workout: wk(), workoutAt: iso(e), updatedAt: iso(e) })] }); assert.strictEqual(e.live(/^KGP_track_/).length, 0); assert.deepStrictEqual(sync(e, A).records[0].workout.trackPoints, []); });
T('usunięcie rekordu (tombstone): plik śladu w koszu', () => { const { e, A, au } = team(); sync(e, A, { records: [rec(e, au, 'sniezka', { workout: wk({ trackPoints: track() }) })] }); e.advance(2000); sync(e, A, { deletedIds: { [au + '__sniezka']: iso(e) } }); assert.strictEqual(e.live(/^KGP_track_/).length, 0); });
T('starsza zmiana nie nadpisuje nowszego śladu', () => { const { e, A, au } = team(); e.advance(5000); sync(e, A, { records: [rec(e, au, 'sniezka', { workout: wk({ trackPoints: track(70) }), workoutAt: iso(e), updatedAt: iso(e) })] }); sync(e, A, { records: [rec(e, au, 'sniezka', { workout: wk({ trackPoints: track(30) }), workoutAt: iso(e, -4000), updatedAt: iso(e, -4000) })] }); assert.strictEqual(sync(e, A).records[0].workout.trackPoints.length, 70); });
T('klient nie podsunie cudzego pliku jako śladu (trackFile ignorowany)', () => { const { e, A, au } = team(); sync(e, A, { records: [rec(e, au, 'sniezka', { workout: wk({ trackFile: 'f1', trackHash: 'x' }) })] }); const w = JSON.parse(e.dbFile().content).records[0].workout; assert(!w.trackFile && !w.trackHash); });
T('towarzysz z pobranym śladem nie zostaje odrzucony (ślad się nie zmienia)', () => { const { e, A, au, O, ou } = team(); const t = track(); sync(e, A, { records: [rec(e, au, 'sniezka', { workout: wk({ trackPoints: t }), workoutAt: iso(e) })] }); e.advance(1000); const r = sync(e, O, { records: [rec(e, au, 'sniezka', { completed: true, completedDate: '2026-06-01', companions: [ou], autoFrom: ou, coreAt: iso(e), updatedAt: iso(e), workout: wk({ trackPoints: t }), workoutAt: iso(e, -500) })] }); assert.deepStrictEqual(r.rejected, []); });
T('odrzucony cudzy rekord wraca do klienta z pełnym śladem', () => { const { e, A, au, O } = team(); const t = track(); sync(e, A, { records: [rec(e, au, 'sniezka', { workout: wk({ trackPoints: t }) })] }); e.advance(1000); const r = sync(e, O, { records: [rec(e, au, 'sniezka', { plan: { start: 'X' }, planAt: iso(e) })] }); assert.deepStrictEqual(r.rejected[0].item.workout.trackPoints, t); });
T('migracja bazy v5: ślady przeniesione do plików, kopia „premigration-v5”, odczyt bez zmian', () => {
  const e = createEnv(); const t = track(); const now = new Date().toISOString();
  e.st.files.push({ id: 'seed', name: 'KGP_Tracker_Cloud_Database.json', trashed: false, content: JSON.stringify({ app: 'KoronaGorPolskich_Tracker_Atlas', version: 5, rev: 3, users: [{ id: 'u1', name: 'Ala', color: '#10b981', createdAt: now, updatedAt: now }],
    records: [{ key: 'u1__sniezka', userId: 'u1', peakId: 'sniezka', completed: true, completedDate: '2026-08-14', companions: [], plan: {}, workout: { dist: '12', trackPoints: t }, updatedAt: now, srvRev: 3 }, { key: 'u1__sleza', userId: 'u1', peakId: 'sleza', completed: true, workout: { trackPoints: [] }, updatedAt: now, srvRev: 3 }], photos: [], deletedIds: {}, accounts: [] }) });
  const a = e.call({ action: 'register', teamCode: TEAM, login: 'ala', password: 'haslo1234', claimUserId: 'u1' }); assert(a.ok, a.error);
  const db = JSON.parse(e.dbFile().content); assert.strictEqual(db.version, 6); assert(!e.dbFile().content.includes('"trackPoints"'));
  assert(e.st.files.some(f => /premigration-v5/.test(f.name)));
  const r = sync(e, a.session); assert.deepStrictEqual(r.records.find(x => x.peakId === 'sniezka').workout.trackPoints, t);
});
T('import kopii (administrator): ślady zapisane jako pliki, stare w koszu', () => { const { e, A, au } = team(); sync(e, A, { records: [rec(e, au, 'sniezka', { workout: wk({ trackPoints: track() }) })] }); const r = e.call({ action: 'replaceAll', session: A, users: [{ id: au, name: 'Ala', color: '#10b981', createdAt: iso(e), updatedAt: iso(e) }], records: [rec(e, au, 'rysy', { completed: true, workout: wk({ trackPoints: track(40, 0.5) }) })], photos: [] }); assert(r.ok, r.error); assert.strictEqual(e.live(/^KGP_track_/).length, 1); assert.strictEqual(r.records[0].workout.trackPoints.length, 40); assert(!e.dbFile().content.includes('"trackPoints"')); });
T('api = 7 w odpowiedziach', () => { const { e, A } = team(); assert.strictEqual(e.call({ action: 'ping' }).api, 7); assert.strictEqual(sync(e, A).api, 7); });
T('blokada zawsze zwalniana', () => { const { e, A } = team(); sync(e, A); e.call({ action: 'nope', session: A }); assert.strictEqual(e.st.lockHeld, 0); });

console.log(`\nWynik: ${ok} OK, ${bad} błędów`);
process.exit(bad ? 1 : 0);
