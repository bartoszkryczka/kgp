"""Wspólne narzędzia testów w przeglądarce (Playwright + Chromium).

Sieć zewnętrzna jest podstawiana: backend -> lokalny serwer z Code.gs na atrapie usług Google,
mapa Leaflet -> atrapa API, prognoza Open-Meteo -> stała odpowiedź, kafelki mapy -> blokowane.
"""
import json, subprocess, time, urllib.request, os, glob, random, math
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
PORT = int(os.environ.get('PORT', '8765'))
BASE = f'http://localhost:{PORT}'
LEAFLET_STUB = """(function(){const s=window.__leaflet={markers:[],fit:0,lines:[]};function Lr(){}Lr.prototype.addTo=function(){return this};let g=0;
window.L={map:function(){return{invalidateSize(){},fitBounds(){s.fit++},addLayer(){},on(){},zoomIn(){},zoomOut(){},setView(){}}},tileLayer:function(){return new Lr()},
layerGroup:function(){const l=new Lr();g++;const me=g;l.clearLayers=function(){if(me===2)s.lines=[];else s.markers.length=0};return l},
divIcon:function(o){return o},polyline:function(ll,o){return{ll,opts:o,bindPopup(){return this},addTo(){s.lines.push(this);return this}}},
marker:function(ll,o){return{ll,opts:o,bindPopup(){return this},on(ev,fn){this.handlers=this.handlers||{};this.handlers[ev]=fn;return this},remove(){},addTo(){s.markers.push(this);return this}}},latLngBounds:function(a){return a}};})();"""
WX_CALLS = []
def _wx(url):
    import urllib.parse as up
    d = up.parse_qs(up.urlparse(url).query)['start_date'][0]; WX_CALLS.append(url)
    return json.dumps({'daily': {'time': [d], 'weather_code': [95], 'temperature_2m_max': [4.2], 'temperature_2m_min': [-3.1], 'precipitation_sum': [6.4],
                                 'precipitation_probability_max': [80], 'wind_speed_10m_max': [42.0], 'wind_gusts_10m_max': [78.0]}})

RESULTS = []; PAGES = []
def check(name, cond, detail=''):
    RESULTS.append((name, bool(cond)))
    print(('  ok   ' if cond else '  FAIL ') + name + ('' if cond else f'   -> {detail}'), flush=True)
def summary():
    errs = [e for p in PAGES for e in p.errors]
    check('brak błędów JavaScript w całym przebiegu', not errs, errs[:5])
    bad = [r for r in RESULTS if not r[1]]
    print(f'\nWynik: {len(RESULTS)-len(bad)} OK, {len(bad)} błędów')
    return 1 if bad else 0

def ctl(cmd, **kw): urllib.request.urlopen(urllib.request.Request(BASE + '/_ctl', data=json.dumps({'cmd': cmd, **kw}).encode(), method='POST'))
def state(): return json.load(urllib.request.urlopen(BASE + '/_state'))
def server_db(): return json.loads(state()['db'])
def start_server():
    p = subprocess.Popen(['node', os.path.join(HERE, 'server.js')], stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT, env={**os.environ, 'PORT': str(PORT)})
    for _ in range(100):
        try: urllib.request.urlopen(BASE + '/_state'); return p
        except Exception: time.sleep(0.1)
    raise RuntimeError('serwer testowy nie wystartował')

def _chromium_path():
    if os.environ.get('KGP_CHROMIUM'): return os.environ['KGP_CHROMIUM']
    local = glob.glob('/opt/pw-browsers/chromium_headless_shell-*/*/chrome-headless-shell')
    return local[0] if local else None

class Browser:
    def __init__(self):
        self.pw = sync_playwright().start()
        exe = _chromium_path()
        self.b = self.pw.chromium.launch(**({'executable_path': exe} if exe else {}))
    def context(self, **kw):
        kw.setdefault('timezone_id', 'Europe/Warsaw'); kw.setdefault('locale', 'pl-PL'); kw.setdefault('viewport', {'width': 1280, 'height': 900})
        c = self.b.new_context(**kw)
        def gas(route):
            try:
                r = urllib.request.urlopen(urllib.request.Request(BASE + '/gas', data=(route.request.post_data or '').encode(), method='POST'), timeout=30)
                route.fulfill(status=200, body=r.read(), headers={'content-type': 'application/json'})
            except urllib.error.HTTPError as e: route.fulfill(status=e.code, body=e.read())
            except Exception: route.abort('failed')
        c.route('https://script.google.com/**', gas)
        c.route('https://unpkg.com/**', lambda r: r.fulfill(status=200, body=LEAFLET_STUB if r.request.url.endswith('.js') else '',
                headers={'content-type': 'application/javascript' if r.request.url.endswith('.js') else 'text/css'}))
        c.route('https://*.opentopomap.org/**', lambda r: r.abort())
        c.route('https://api.open-meteo.com/**', lambda r: r.fulfill(status=200, body=_wx(r.request.url), headers={'content-type': 'application/json', 'access-control-allow-origin': '*'}))
        return c
    def page(self, c):
        pg = c.new_page(); pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append('pageerror: ' + str(e)))
        pg.on('console', lambda m: pg.errors.append('console.error: ' + m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
        PAGES.append(pg); return pg
    def close(self): self.b.close(); self.pw.stop()

def wait_synced(pg, timeout=15000):
    pg.wait_for_function("() => !syncCtl.running && Object.keys(appState.dirty).length===0 && pendingCount()===0", timeout=timeout); pg.wait_for_timeout(120)
def register(pg, login=None, name='Bartek', claim=None):
    login = login or f'u{random.randint(10**6, 10**7)}'
    pg.goto(BASE + '/'); pg.wait_for_selector('#authScreen:not(.hidden)')
    pg.click('#authTabRegister'); pg.fill('#teamCodeInput', 'secret-token'); pg.click('#registerForm button:has-text("Dalej")'); pg.wait_for_selector('#registerDetails:not(.hidden)')
    if claim: pg.select_option('#claimSelect', label=f'To ja: {claim}')
    else: pg.fill('#regNameInput', name)
    pg.fill('#regLoginInput', login); pg.fill('#regPasswordInput', 'haslo-testowe-1'); pg.fill('#regPassword2Input', 'haslo-testowe-1')
    pg.click('#registerBtn'); pg.wait_for_selector('#appShell:not(.hidden)'); pg.wait_for_selector('#peaksGrid [role=button]'); wait_synced(pg)
    return login
def login(pg, login):
    pg.goto(BASE + '/'); pg.wait_for_selector('#authScreen:not(.hidden)')
    pg.fill('#loginInput', login); pg.fill('#passwordInput', 'haslo-testowe-1'); pg.click('#loginBtn')
    pg.wait_for_selector('#appShell:not(.hidden)'); pg.wait_for_selector('#peaksGrid [role=button]'); wait_synced(pg)
def nav(pg, view): pg.click(f'#appNav .nav-item[data-view={view}]'); pg.wait_for_timeout(150)
def card(pg, name): return pg.locator('#peaksGrid [role=button]', has_text=name).first
def open_peak(pg, name):
    if pg.locator('#gridViewSection.hidden').count(): nav(pg, 'szczyty')
    card(pg, name).click(); pg.wait_for_selector('#peakModal:not(.hidden)'); pg.wait_for_timeout(150)
def close_peak(pg): pg.click('#peakModal button[aria-label="Zamknij kartę szczytu"]'); pg.wait_for_selector('#peakModal', state='hidden'); pg.wait_for_timeout(80)
def tab(pg, n): pg.click({'atlas': '#tab_atlas', 'route': '#tab_route', 'entry': '#tab_watch'}[n]); pg.wait_for_timeout(80)
def rec(pg, peak): return pg.evaluate("(p) => JSON.parse(JSON.stringify(getRecord(appState.activeUserId, p)))", peak)
def menu(pg, text): pg.click('#userMenuBtn'); pg.click(f'#userMenu >> text={text}')
def make_png(path, color=(40, 90, 160)):
    from PIL import Image; Image.new('RGB', (900, 600), color).save(path)
def path_through(points, per_leg=25):
    out = []
    for a, b in zip(points, points[1:]):
        for i in range(per_leg):
            f = i / per_leg; out.append((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f))
    out.append(points[-1]); return out
def write_gpx(path, pts, date='2026-08-12'):
    n = len(pts); rows = []
    for i, (la, lo) in enumerate(pts):
        mm = 8 * 60 + i * 2
        rows.append(f'<trkpt lat="{la:.6f}" lon="{lo:.6f}"><ele>{500 + min(i, n - 1 - i) * 15}</ele><time>{date}T{mm // 60:02d}:{mm % 60:02d}:00Z</time></trkpt>')
    open(path, 'w').write('<?xml version="1.0"?><gpx version="1.1" creator="HealthFit" xmlns="http://www.topografix.com/GPX/1/1"><trk><trkseg>' + ''.join(rows) + '</trkseg></trk></gpx>')
def write_tcx(path, pts, date='2026-05-01'):
    n = len(pts); rows = []
    for i, (la, lo) in enumerate(pts):
        mm = 9 * 60 + i * 2
        rows.append(f'<Trackpoint><Time>{date}T{mm // 60:02d}:{mm % 60:02d}:00Z</Time><Position><LatitudeDegrees>{la:.6f}</LatitudeDegrees><LongitudeDegrees>{lo:.6f}</LongitudeDegrees></Position><AltitudeMeters>{400 + min(i, n - 1 - i) * 10}</AltitudeMeters><HeartRateBpm><Value>130</Value></HeartRateBpm></Trackpoint>')
    open(path, 'w').write('<?xml version="1.0"?><TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"><Activities><Activity Sport="Other"><Lap><Calories>900</Calories><Track>' + ''.join(rows) + '</Track></Lap></Activity></Activities></TrainingCenterDatabase>')
CONTRAST = """(sel) => { const cv=document.createElement('canvas').getContext('2d'); const rgb=c=>{cv.clearRect(0,0,1,1);cv.fillStyle='#000';cv.fillStyle=c;cv.fillRect(0,0,1,1);const d=cv.getImageData(0,0,1,1).data;return[d[0],d[1],d[2],d[3]/255]};
  const over=(t,b)=>[t[0]*t[3]+b[0]*(1-t[3]),t[1]*t[3]+b[1]*(1-t[3]),t[2]*t[3]+b[2]*(1-t[3]),1];
  const hasImg=el=>{for(let e=el;e;e=e.parentElement){if(getComputedStyle(e).backgroundImage!=='none')return true}return false};
  const bg=el=>{const ch=[];for(let e=el;e;e=e.parentElement)ch.push(e);let b=rgb(getComputedStyle(document.body).backgroundColor);for(const e of ch.reverse()){const c=rgb(getComputedStyle(e).backgroundColor);if(c[3]>0)b=over(c,b)}return b};
  const L=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
  const out=[];document.querySelectorAll(sel).forEach(el=>{ if(!el.getClientRects().length) return; if(getComputedStyle(el).visibility==='hidden')return; if(hasImg(el))return; if(![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim().length>1))return; const b=bg(el),f=over(rgb(getComputedStyle(el).color),b);const r=(Math.max(L(f),L(b))+.05)/(Math.min(L(f),L(b))+.05); const big=parseFloat(getComputedStyle(el).fontSize)>=24; if(r<(big?3:4.5)) out.push([el.textContent.trim().slice(0,30),+r.toFixed(2)]);}); return out; }"""
