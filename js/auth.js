// Logowanie, zakładanie konta, wylogowanie, menu konta.
function authMsg(text, kind) {
  const el = $('authMsg');
  if (!text) { el.classList.add('hidden'); el.textContent = ''; return; }
  el.textContent = text;
  el.className = 'text-sm rounded-xl px-3 py-2 ' + (kind === 'ok' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300');
}

function showAuthScreen(message) {
  closeUserMenu();
  ['peakModal', 'backupModal', 'lightboxModal', 'exportModal', 'importModal'].forEach(id => { if (!$(id).classList.contains('hidden')) closeOverlayModal(id); });
  $('appShell').classList.add('hidden');
  $('authScreen').classList.remove('hidden');
  $('serverUrlInput').value = appState.cloudUrl || CLOUD_URL_DEFAULT;
  $('serverSettings').classList.toggle('hidden', !/[?&]serwer\b/.test(location.search) && !(appState.cloudUrl && appState.cloudUrl !== CLOUD_URL_DEFAULT));
  if (appState.account && appState.account.login) $('loginInput').value = appState.account.login;
  authMsg(message || '', 'err');
  setAuthTab('login');
  setTimeout(() => ($('loginInput').value ? $('passwordInput') : $('loginInput')).focus(), 50);
}

function setAuthTab(tab) {
  const login = tab === 'login';
  $('loginForm').classList.toggle('hidden', !login);
  $('registerForm').classList.toggle('hidden', login);
  $('authTabLogin').setAttribute('aria-selected', String(login)); $('authTabLogin').tabIndex = login ? 0 : -1;
  $('authTabRegister').setAttribute('aria-selected', String(!login)); $('authTabRegister').tabIndex = login ? -1 : 0;
}

document.addEventListener('keydown', (e) => {
  if (!e.target.matches || !e.target.matches('#authScreen [role="tab"]')) return;
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  e.preventDefault();
  const reg = e.target.id === 'authTabLogin';
  setAuthTab(reg ? 'register' : 'login');
  $(reg ? 'authTabRegister' : 'authTabLogin').focus();
});

async function saveServerUrl() {
  const url = $('serverUrlInput').value.trim();
  if (!/^https:\/\/script\.google\.com\//i.test(url)) { authMsg('Adres serwera powinien zaczynać się od https://script.google.com/', 'err'); return; }
  appState.cloudUrl = url;
  await metaSet('cloudUrl', url === CLOUD_URL_DEFAULT ? '' : url);
  authMsg('Zapisano adres serwera.', 'ok');
}

function setBusy(btnId, busy, label) {
  const b = $(btnId);
  if (busy) { b.dataset.label = b.textContent; b.textContent = label || 'Chwila…'; b.disabled = true; }
  else { b.textContent = b.dataset.label || b.textContent; b.disabled = false; }
}

async function completeLogin(r) {
  const prev = await metaGet('lastLogin', '');
  if (prev && prev !== r.account.login) await wipeLocalData();
  appState.session = r.session;
  appState.account = r.account;
  await metaSet('session', r.session);
  await metaSet('account', r.account);
  await metaSet('lastLogin', r.account.login);
  if (prev !== r.account.login) { await metaSet('activeUserId', r.account.userId); }
  $('passwordInput').value = ''; $('regPasswordInput').value = ''; $('regPassword2Input').value = ''; $('teamCodeInput').value = '';
  authMsg('');
  await enterApp();
  const s = await syncNow();
  if (s && s.ok) {
    if (!appState.users.some(u => u.id === appState.activeUserId)) appState.activeUserId = r.account.userId;
    await metaSet('activeUserId', appState.activeUserId);
    refreshAfterDataChange();
  }
}

async function submitLogin(e) {
  e.preventDefault();
  const login = $('loginInput').value.trim().toLowerCase(), password = $('passwordInput').value;
  if (!login || !password) { authMsg('Wpisz login i hasło.', 'err'); return; }
  setBusy('loginBtn', true, 'Logowanie…');
  try {
    const r = await gas({ action: 'login', login, password }, 30000);
    await completeLogin(r);
  } catch (err) { authMsg(err.message, 'err'); $('passwordInput').select(); }
  finally { setBusy('loginBtn', false); }
}

let registerDiaries = [];

async function loadDiariesForRegister() {
  const code = $('teamCodeInput').value.trim();
  if (!code) { authMsg('Wpisz kod ekipy.', 'err'); return; }
  try {
    const r = await gas({ action: 'listDiaries', teamCode: code }, 30000);
    registerDiaries = r.diaries.filter(d => !d.claimed);
    const sel = $('claimSelect');
    sel.innerHTML = '';
    const add = (v, t) => { const o = document.createElement('option'); o.value = v; o.textContent = t; sel.appendChild(o); };
    add('', '➕ Nowy dziennik');
    registerDiaries.forEach(d => add(d.id, `To ja: ${d.name}`));
    $('claimBox').classList.toggle('hidden', registerDiaries.length === 0);
    $('registerDetails').classList.remove('hidden');
    updateRegisterMode();
    authMsg(registerDiaries.length ? 'Kod poprawny. Jeśli masz już dziennik w ekipie, wybierz go z listy.' : 'Kod poprawny. Uzupełnij dane konta.', 'ok');
    (registerDiaries.length ? sel : $('regNameInput')).focus();
  } catch (err) { authMsg(err.message, 'err'); }
}

function updateRegisterMode() {
  const claim = $('claimSelect').value;
  $('newDiaryBox').classList.toggle('hidden', !!claim);
}

async function submitRegister(e) {
  e.preventDefault();
  if ($('registerDetails').classList.contains('hidden')) { await loadDiariesForRegister(); return; }
  const teamCode = $('teamCodeInput').value.trim();
  const login = $('regLoginInput').value.trim().toLowerCase();
  const password = $('regPasswordInput').value, password2 = $('regPassword2Input').value;
  const claimUserId = $('claimSelect').value || '';
  const name = $('regNameInput').value.trim();
  if (!/^[a-z0-9._-]{3,30}$/.test(login)) { authMsg('Login: 3–30 znaków, małe litery bez polskich znaków, cyfry, kropka, myślnik lub podkreślenie.', 'err'); $('regLoginInput').focus(); return; }
  if (password.length < 8) { authMsg('Hasło musi mieć co najmniej 8 znaków.', 'err'); $('regPasswordInput').focus(); return; }
  if (password !== password2) { authMsg('Hasła nie są takie same.', 'err'); $('regPassword2Input').focus(); return; }
  if (!claimUserId && !name) { authMsg('Podaj imię lub pseudonim.', 'err'); $('regNameInput').focus(); return; }
  setBusy('registerBtn', true, 'Zakładanie konta…');
  try {
    const r = await gas({ action: 'register', teamCode, login, password, claimUserId, name, color: safeColor($('regColorInput').value) }, 30000);
    await completeLogin(r);
    showToast('Konto założone. Witaj w ekipie!');
  } catch (err) { authMsg(err.message, 'err'); }
  finally { setBusy('registerBtn', false); }
}

let sessionExpiredShown = false;

async function handleSessionExpired(message) {
  if (sessionExpiredShown) return;
  sessionExpiredShown = true;
  appState.session = '';
  await metaSet('session', '');
  clearTimeout(syncCtl.timer);
  showAuthScreen((message || 'Sesja wygasła') + ' Twoje niezapisane zmiany zostaną wysłane po zalogowaniu.');
  setTimeout(() => { sessionExpiredShown = false; }, 1000);
}

async function wipeLocalData() {
  await idbBatch(['users', 'records', 'photos', 'photoData', 'meta'], async (tx) => {
    for (const s of ['users', 'records', 'photos', 'photoData']) await tx.clear(s);
    for (const k of ['dirty', 'deletedIds', 'lastRev', 'lastSyncAt', 'activeUserId', 'claimed', 'account', 'session']) await tx.del('meta', k);
  });
  appState.dirty = {}; appState.deletedIds = {}; appState.lastRev = 0; appState.lastSyncAt = null; appState.claimed = new Set();
  photoUrlCache.clear();
  await reloadAllRecords();
}

async function logout() {
  await flushAutosave();
  if (pendingCount() > 0 && cloudReady()) await syncNow();
  if (pendingCount() > 0 && !(await uiConfirm(`Masz ${pendingCount()} zmian(y), które nie zostały jeszcze zapisane na serwerze (brak połączenia). Po wylogowaniu przepadną. Wylogować mimo to?`, { okText: 'Wyloguj', danger: true }))) return;
  const s = appState.session;
  clearTimeout(syncCtl.timer);
  try { if (s) await gas({ action: 'logout' }, 8000); } catch (_) {  }
  await wipeLocalData();
  await metaSet('lastLogin', '');
  appState.session = ''; appState.account = null;
  document.body.classList.remove('is-admin');
  showAuthScreen();
  $('loginInput').value = '';
  showToast('Wylogowano.');
}

async function changeMyPassword() {
  const oldPassword = await uiDialog({ title: 'Zmień hasło', message: 'Obecne hasło:', input: true, inputType: 'password', cancel: true });
  if (oldPassword === null) return;
  const newPassword = await uiDialog({ title: 'Zmień hasło', message: 'Nowe hasło (min. 8 znaków):', input: true, inputType: 'password', cancel: true });
  if (newPassword === null) return;
  if (newPassword.length < 8) { await uiAlert('Nowe hasło musi mieć co najmniej 8 znaków.'); return; }
  const again = await uiDialog({ title: 'Zmień hasło', message: 'Powtórz nowe hasło:', input: true, inputType: 'password', cancel: true });
  if (again === null) return;
  if (again !== newPassword) { await uiAlert('Hasła nie są takie same.'); return; }
  try {
    const r = await gas({ action: 'changePassword', oldPassword, newPassword }, 30000);
    appState.session = r.session; await metaSet('session', r.session);
    showToast('Hasło zmienione. Na innych urządzeniach zaloguj się ponownie.');
  } catch (e) { await uiAlert(e.message); }
}

async function adminResetPassword(userId) {
  const u = appState.users.find(x => x.id === userId);
  const pw = await uiDialog({ title: 'Nowe hasło', message: `Ustaw nowe hasło dla „${u ? u.name : ''}” (min. 8 znaków). Przekaż je tej osobie – po zalogowaniu może je zmienić.`, input: true, inputType: 'text', cancel: true });
  if (pw === null) return;
  if (pw.length < 8) { await uiAlert('Hasło musi mieć co najmniej 8 znaków.'); return; }
  try { const r = await gas({ action: 'resetPassword', userId, newPassword: pw }, 30000); showToast(`Ustawiono nowe hasło dla loginu ${r.login}.`); }
  catch (e) { await uiAlert(e.message); }
}

function toggleUserMenu() {
  const m = $('userMenu'), open = m.classList.contains('hidden');
  m.classList.toggle('hidden', !open);
  $('userMenuBtn').setAttribute('aria-expanded', String(open));
  if (open) {
    $('themeToggleBtn').textContent = document.documentElement.classList.contains('light') ? '🌙 Motyw ciemny' : '☀️ Motyw jasny';
    setTimeout(() => m.querySelector('[role="menuitem"]').focus(), 20);
  }
}

function closeUserMenu() {
  const m = $('userMenu');
  if (!m || m.classList.contains('hidden')) return;
  m.classList.add('hidden');
  $('userMenuBtn').setAttribute('aria-expanded', 'false');
}

document.addEventListener('keydown', (e) => {
  const m = $('userMenu');
  if (!m || m.classList.contains('hidden')) return;
  const items = [...m.querySelectorAll('[role="menuitem"]')];
  const i = items.indexOf(document.activeElement);
  if (e.key === 'Escape') { e.preventDefault(); closeUserMenu(); $('userMenuBtn').focus(); }
  else if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
  else if (e.key === 'Tab') closeUserMenu();
});
