// Kontrola statyczna frontu: składnia, niezdefiniowane nazwy, zdublowane funkcje, brakujące elementy HTML, pozostałości deweloperskie.
// Uruchom: node tests/static-check.js
const fs = require('fs'), path = require('path');
const req = (m) => { try { return require(m); } catch (_) { return require('/opt/oai-docgen/node_modules/' + m); } };
const acorn = req('acorn'), walk = req('acorn-walk');
const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="(?!https?:)([^"]+)"/g)].map(m => m[1]);
const sources = scripts.map(f => ({ f, src: fs.readFileSync(path.join(ROOT, f), 'utf8') }));
const errors = [];
const decl = new Set(('window document navigator localStorage sessionStorage indexedDB console setTimeout clearTimeout setInterval clearInterval fetch ' +
  'AbortController Promise JSON Math Date Object Array String Number Boolean Set Map Error URL Blob FileReader DOMParser Image PointerEvent Event ' +
  'getComputedStyle IntersectionObserver TextEncoder File requestAnimationFrame location history crypto isNaN isFinite parseInt parseFloat undefined ' +
  'NaN Infinity Symbol RegExp encodeURIComponent decodeURIComponent L caches self globalThis TypeError performance createImageBitmap KeyboardEvent').split(' '));
const fnCount = {};
const asts = [];
for (const { f, src } of sources) {
  let ast;
  try { ast = acorn.parse(src, { ecmaVersion: 2022, locations: true }); } catch (e) { errors.push(`${f}: błąd składni – ${e.message}`); continue; }
  asts.push({ f, ast, src });
  const pat = (p) => { if (!p) return; if (p.type === 'Identifier') decl.add(p.name); else if (p.type === 'ObjectPattern') p.properties.forEach(x => pat(x.value || x.argument)); else if (p.type === 'ArrayPattern') p.elements.forEach(pat); else if (p.type === 'AssignmentPattern') pat(p.left); else if (p.type === 'RestElement') pat(p.argument); };
  walk.full(ast, n => { if (n.type === 'FunctionDeclaration' && n.id) decl.add(n.id.name); if (n.type === 'VariableDeclarator') pat(n.id); if (/Function/.test(n.type)) n.params.forEach(pat); if (n.type === 'CatchClause') pat(n.param); });
  for (const n of ast.body) if (n.type === 'FunctionDeclaration') fnCount[n.id.name] = (fnCount[n.id.name] || 0) + 1;
  if (/\bconsole\./.test(src)) errors.push(`${f}: pozostawione console.*`);
  if (/\bdebugger\b/.test(src)) errors.push(`${f}: pozostawione debugger`);
}
for (const { f, ast } of asts) {
  walk.ancestor(ast, { Identifier(n, s, anc) {
    const p = anc[anc.length - 2]; if (!p) return;
    if ((p.type === 'MemberExpression' && p.property === n && !p.computed) || (p.type === 'Property' && p.key === n && !p.computed && !p.shorthand) || p.type === 'MethodDefinition' || p.type === 'LabeledStatement') return;
    if (!decl.has(n.name)) errors.push(`${f}:${n.loc.start.line} niezdefiniowana nazwa: ${n.name}`);
  } });
}
Object.entries(fnCount).filter(([, v]) => v > 1).forEach(([k]) => errors.push(`funkcja zdefiniowana kilka razy: ${k}`));
const all = sources.map(s => s.src).join('\n');
const fns = new Set([...all.matchAll(/function\s+(\w+)/g)].map(m => m[1]));
for (const m of html.matchAll(/on\w+="(?:closeUserMenu\(\); )?(\w+)\(/g)) if (!fns.has(m[1]) && m[1] !== 'if') errors.push(`index.html: obsługa zdarzenia wskazuje na brakującą funkcję ${m[1]}`);
const ids = new Set([...html.matchAll(/id="([^"]+)"/g)].map(m => m[1]));
for (const m of all.matchAll(/\$\('([^']+)'\)/g)) if (!ids.has(m[1]) && !/^(varBtn_|tabContent_|achTab_|achPanel_)/.test(m[1])) errors.push(`brak elementu #${m[1]} w index.html`);
[...html.matchAll(/id="([^"]+)"/g)].map(m => m[1]).filter((v, i, a) => a.indexOf(v) !== i).forEach(d => errors.push(`zdublowane id="${d}"`));
if (/<!--/.test(html)) errors.push('index.html: komentarze HTML');
const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
for (const f of scripts.concat(['css/app.css'])) if (!sw.includes(`'${f}'`)) errors.push(`sw.js: brak pliku ${f} na liście do pracy offline`);
const uniq = [...new Set(errors)];
uniq.forEach(e => console.log('  FAIL', e));
console.log(uniq.length ? `\nKontrola statyczna: ${uniq.length} problemów` : `Kontrola statyczna: OK (${scripts.length} plików JS, ${ids.size} elementów HTML)`);
process.exit(uniq.length ? 1 : 0);
