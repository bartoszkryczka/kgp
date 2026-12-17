// Atrapa usług Google Apps Script (Dysk, właściwości, blokada, kryptografia) do testów backendu w Node.
const vm = require('vm'), fs = require('fs'), path = require('path'), crypto = require('crypto');
function createEnv({ token = 'secret-token' } = {}) {
  const st = { offset: 0, files: [], folders: [], nextId: 1, lockHeld: 0, props: token === null ? {} : { KGP_TOKEN: token } };
  const now = () => Date.now() + st.offset;
  const wrapFile = (f) => ({ getId: () => f.id, getName: () => f.name, getBlob: () => ({ getDataAsString: () => f.content }),
    setContent: (c) => { f.content = String(c); return wrapFile(f); }, setTrashed: (t) => { f.trashed = !!t; return wrapFile(f); } });
  const mkFile = (name, content, folder) => { const f = { id: 'f' + (st.nextId++), name, content: String(content), trashed: false, folder: folder || null }; st.files.push(f); return wrapFile(f); };
  const iter = (arr) => { let i = 0; return { hasNext: () => i < arr.length, next: () => arr[i++] }; };
  const wrapFolder = (fo) => ({ getId: () => fo.id, createFile: (n, c) => mkFile(n, c, fo.id),
    getFilesByName: (n) => iter(st.files.filter(f => !f.trashed && f.folder === fo.id && f.name === n).map(wrapFile)) });
  const bytes = (b) => [...b].map(x => (x > 127 ? x - 256 : x));
  const buf = (x) => typeof x === 'string' ? Buffer.from(x, 'utf8') : Buffer.from(x.map(b => b & 255));
  class FDate extends Date { constructor(...a) { if (a.length === 0) super(now()); else super(...a); } static now() { return now(); } }
  const ctx = {
    console, JSON, Math, Object, Array, String, Number, Error, Date: FDate, isNaN, parseInt, parseFloat,
    DriveApp: {
      getFilesByName: (n) => iter(st.files.filter(f => !f.trashed && f.name === n).map(wrapFile)),
      createFile: (n, c) => mkFile(n, c, null),
      getFileById: (id) => { const f = st.files.find(x => x.id === id && !x.trashed); if (!f) throw new Error('No item with the given ID'); return wrapFile(f); },
      searchFiles: (q) => { const m = /title contains '([^']*)'/.exec(q); return iter(st.files.filter(f => !f.trashed && f.name.includes(m[1])).map(wrapFile)); },
      getFoldersByName: (n) => iter(st.folders.filter(f => f.name === n).map(wrapFolder)),
      createFolder: (n) => { const f = { id: 'd' + (st.nextId++), name: n }; st.folders.push(f); return wrapFolder(f); }
    },
    MimeType: { PLAIN_TEXT: 'text/plain' },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (s) => ({ s, setMimeType() { return this; }, getContent() { return this.s; } }) },
    LockService: { getScriptLock: () => ({ waitLock() { st.lockHeld++; }, releaseLock() { st.lockHeld--; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in st.props ? st.props[k] : null), setProperty: (k, v) => { st.props[k] = String(v); }, deleteProperty: (k) => { delete st.props[k]; }, getProperties: () => ({ ...st.props }) }) },
    Session: { getScriptTimeZone: () => 'Europe/Warsaw' },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'sha256' },
      newBlob: (s) => ({ getBytes: () => bytes(Buffer.from(String(s), 'utf8')) }),
      computeDigest: (a, s) => bytes(crypto.createHash('sha256').update(String(s), 'utf8').digest()),
      computeHmacSha256Signature: (v, k) => bytes(crypto.createHmac('sha256', buf(k)).update(buf(v)).digest()),
      base64Encode: (b) => Buffer.from(b.map(x => x & 255)).toString('base64'),
      base64EncodeWebSafe: (b) => Buffer.from(b.map(x => x & 255)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
      getUuid: () => crypto.randomUUID(),
      formatDate: (d, tz, fmt) => { const p = (n) => String(n).padStart(2, '0'); const t = new Date(d.getTime() + 3600e3); return fmt.replace('yyyy', t.getUTCFullYear()).replace('MM', p(t.getUTCMonth() + 1)).replace('dd', p(t.getUTCDate())); }
    }
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'backend', 'Code.gs'), 'utf8'), ctx);
  const call = (req) => JSON.parse(ctx.doPost({ postData: { contents: typeof req === 'string' ? req : JSON.stringify(req) } }).getContent());
  return { st, ctx, call, advance: (ms) => { st.offset += ms; },
    dbFile: () => st.files.find(f => f.name === 'KGP_Tracker_Cloud_Database.json' && !f.trashed),
    live: (re) => st.files.filter(f => !f.trashed && re.test(f.name)) };
}
module.exports = { createEnv };
