/* Training Planner – aplicația (date locale, pagini, ferestre) */
(function () {
'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { toast('Spațiul de stocare e plin. Descarcă o copie și șterge ce nu mai folosești.'); } };

const CATS = { 'Tehnică': '#38bdf8', 'Tactică': '#a78bfa', 'Fizic': '#f87171', 'Coordonare': '#fbbf24', 'Finalizare': '#34d399', 'Tranziție': '#fb923c', 'Încălzire': '#f472b6', 'Joc': '#94a3b8' };
const AGES = { 'U7-U9': '#fbbf24', 'U10-U13': '#38bdf8', 'U14-U16': '#a78bfa', 'U17-U19': '#fb923c', 'Seniori': '#3ddc84' };
const catC = c => CATS[c] || '#94a3b8', ageC = a => AGES[a] || '#3ddc84';
const LUNI = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
const LUN = ['ian', 'feb', 'mar', 'apr', 'mai', 'iun', 'iul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const ZILE = ['Duminică', 'Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă'];
const ZI = ['Du', 'Lu', 'Ma', 'Mi', 'Jo', 'Vi', 'Sâ'];
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parse = s => { const [y, m, d] = (s || '').split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const todayIso = () => iso(new Date());

/* ---------- date ---------- */
let sessions = read('ftp_sessions', []), exercises = read('ftp_exercises', []);
(function migrate() {
  if (!Array.isArray(sessions)) sessions = [];
  if (!Array.isArray(exercises)) exercises = [];
  if (!exercises.length) exercises = Object.keys(TP.seeds).map((n, i) => ({ id: 'seed-' + (i + 1), upd: 1, name: n, category: ['Tehnică', 'Tactică', 'Coordonare'][i], desc: ['Pase și deplasare după pasă. Jucătorul care pasează urmează mingea la conul următor.', 'Menținerea posesiei sub presiune. 5 jucători la margine, 2 la mijloc; cine pierde mingea intră la mijloc.', 'Deplasare și control corporal: scăriță (frecvență), cercuri (sărituri), slalom printre jaloane.'][i] }));
  exercises.forEach((x, i) => {
    if (!x.id) x.id = uid() + i;
    if (!x.diagram && TP.seeds[x.name]) x.diagram = TP.seeds[x.name]();
    if (!x.created) x.created = Date.now() - (exercises.length - i) * 1000;
  });
  sessions.forEach(s => { if (!s.id) s.id = uid(); if (!Array.isArray(s.ex)) s.ex = []; });
  write('ftp_exercises', exercises); write('ftp_sessions', sessions);
})();

/* ---------- sincronizare cu contul: fiecare element are „upd” (ms), ștergerile rămân ca semne în „deleted” ---------- */
let deleted = read('ftp_deleted', {});
const keyOf = x => { const o = Object.assign({}, x); delete o.upd; return canon(o); };
function canon(v) { return JSON.stringify(v, (k, val) => val && typeof val === 'object' && !Array.isArray(val) ? Object.keys(val).sort().reduce((o, kk) => (o[kk] = val[kk], o), {}) : val); }
const snapMap = list => new Map(list.map(x => [x.id, keyOf(x)]));
let lastS = snapMap(sessions), lastE = snapMap(exercises);
function stamp(list, last) {
  const now = Date.now(), seen = new Set();
  list.forEach(x => { seen.add(x.id); const k = keyOf(x); if (last.get(x.id) !== k) { x.upd = now; last.set(x.id, k); } });
  [...last.keys()].forEach(id => { if (!seen.has(id)) { deleted[id] = now; last.delete(id); } });
}
const saveSessions = () => { stamp(sessions, lastS); write('ftp_sessions', sessions); write('ftp_deleted', deleted); Cont.soon(); };
const saveExercises = () => { stamp(exercises, lastE); write('ftp_exercises', exercises); write('ftp_deleted', deleted); Cont.soon(); };
function mergeList(local, cloud, del) {
  const m = new Map();
  cloud.forEach(x => x && x.id && m.set(x.id, x));
  local.forEach(x => { const o = m.get(x.id); if (!o || (x.upd || 0) > (o.upd || 0)) m.set(x.id, x); });
  return [...m.values()].filter(x => !(del[x.id] && del[x.id] >= (x.upd || 0)));
}
/* primește datele din cont, le unește cu cele de pe dispozitiv și întoarce ce trebuie să ajungă în cont */
function mergeCloud(cloud) {
  const del = Object.assign({}, (cloud && cloud.deleted) || {});
  Object.entries(deleted).forEach(([k, v]) => { if (!(del[k] >= v)) del[k] = v; });
  const old = Date.now() - 180 * 864e5; Object.keys(del).forEach(k => { if (del[k] < old) delete del[k]; });
  const S = mergeList(sessions, (cloud && cloud.sessions) || [], del), E = mergeList(exercises, (cloud && cloud.exercises) || [], del);
  if (canon(S) !== canon(sessions) || canon(E) !== canon(exercises)) {
    sessions = S; exercises = E; lastS = snapMap(sessions); lastE = snapMap(exercises);
    write('ftp_sessions', sessions); write('ftp_exercises', exercises); render();
  }
  deleted = del; write('ftp_deleted', deleted);
  return { v: 1, sessions: S, exercises: E, deleted: del };
}
const exById = id => exercises.find(x => x.id === id);

/* ---------- utilitare UI ---------- */
function openDlg(id) { const d = $(id); d.returnValue = ''; d.showModal(); }
document.addEventListener('click', e => { const c = e.target.closest('[data-cancel]'); if (c) { const d = c.closest('dialog'); if (d) d.close('cancel'); } });
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2800); }
function thumb(ex, cls) {
  if (ex && ex.diagram && TP.hasContent(ex.diagram)) return TP.renderSVG(ex.diagram, 0, { cls: cls || '' });
  return `<div class="nodraw"><span>✎ Fără desen</span></div>`;
}
function dateBox(s, muted) {
  const d = parse(s.date);
  return `<div class="datebox${muted ? ' muted' : ''}"><small>${LUN[d.getMonth()]}</small><b>${d.getDate()}</b><span>${ZI[d.getDay()]}${s.time ? ' · ' + esc(s.time) : ''}</span></div>`;
}
const sorted = () => [...sessions].sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
const upcoming = () => sorted().filter(s => s.date >= todayIso());
function exMinutes(s) { return (s.ex || []).reduce((t, e) => t + (+e.min || 0), 0); }

/* ---------- navigare ---------- */
let page = 'dashboard';
function showPage(id, noHash) {
  page = id;
  document.querySelectorAll('.section').forEach(s => s.classList.toggle('active', s.id === id));
  document.querySelectorAll('[data-page]').forEach(b => b.classList.toggle('active', b.dataset.page === id));
  if (id !== 'board') document.body.classList.remove('board-max');
  if (!noHash && location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
  render(); window.scrollTo({ top: 0 });
  if (id === 'board') TP.Board.renderAll();
}
document.querySelectorAll('[data-page]').forEach(b => b.addEventListener('click', () => showPage(b.dataset.page)));
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); showPage(g.dataset.go); } });

/* ---------- randare ---------- */
function render() {
  renderDashboard(); renderCalendar(); renderSessions(); renderLibrary();
}
function renderDashboard() {
  const now = new Date(), t = todayIso();
  $('todayLabel').textContent = `${ZILE[now.getDay()]}, ${now.getDate()} ${LUNI[now.getMonth()]}`;
  const m = t.slice(0, 7), inMonth = sessions.filter(s => s.date.startsWith(m));
  const mins = inMonth.reduce((a, s) => a + (+s.duration || 0), 0);
  const drawn = exercises.filter(x => TP.hasContent(x.diagram)).length;
  $('stats').innerHTML = [
    ['Antrenamente luna asta', inMonth.length, `${upcoming().length} programate de azi încolo`],
    ['Minute planificate', mins, `în ${LUNI[now.getMonth()]}`],
    ['Exerciții în bibliotecă', exercises.length, `${drawn} cu desen`],
    ['Total ședințe', sessions.length, 'de la început']
  ].map(([a, b, c]) => `<div class="stat"><small>${a}</small><b>${b}</b><span>${c}</span></div>`).join('');
  const nx = upcoming()[0];
  if (nx) {
    const exs = (nx.ex || []).map(e => exById(e.id)).filter(Boolean);
    const days = Math.round((parse(nx.date) - parse(t)) / 864e5);
    $('nextPanel').innerHTML = `<div class="panel-head"><h2>Următorul antrenament</h2><span class="tag" style="--c:var(--amber)">${days === 0 ? 'Azi' : days === 1 ? 'Mâine' : 'Peste ' + days + ' zile'}</span></div>
      <div class="next" data-view="${nx.id}" style="cursor:pointer">${dateBox(nx)}<div><h3>${esc(nx.name)}</h3>
      <div class="meta"><span class="tag" style="--c:${ageC(nx.age)}">${esc(nx.age)}</span><span>⏱ ${esc(nx.duration)} min</span>${nx.place ? `<span>📍 ${esc(nx.place)}</span>` : ''}</div>
      ${nx.objective ? `<p class="muted">${esc(nx.objective)}</p>` : ''}
      ${exs.length ? `<div class="thumbs">${exs.map(x => `<div class="th">${thumb(x)}<span>${esc(x.name)}</span></div>`).join('')}</div>` : '<p class="muted" style="font-size:13px">Niciun exercițiu din bibliotecă atașat.</p>'}</div></div>`;
  } else {
    $('nextPanel').innerHTML = `<div class="panel-head"><h2>Următorul antrenament</h2></div><div class="empty"><b>Nimic programat</b>Planifică primul antrenament și adaugă exercițiile din bibliotecă.<div style="margin-top:12px"><button class="btn primary sm" data-act="newSession" type="button">+ Antrenament nou</button></div></div>`;
  }
  const start = new Date(now); start.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  let w = '';
  for (let i = 0; i < 7; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i); const k = iso(d);
    const ss = sorted().filter(s => s.date === k);
    w += `<div class="wd${k === t ? ' today' : ''}" data-day="${k}"><small>${ZI[d.getDay()]}</small><b>${d.getDate()}</b>${ss.map(s => `<span class="pill" style="--c:${ageC(s.age)}" data-view="${s.id}">${esc(s.time || '')} ${esc(s.name)}</span>`).join('')}</div>`;
  }
  $('weekStrip').innerHTML = w;
  const recent = [...exercises].sort((a, b) => (b.updated || b.created || 0) - (a.updated || a.created || 0)).slice(0, 4);
  $('recentEx').innerHTML = recent.map(exCard).join('') || '<div class="empty">Biblioteca e goală.</div>';
}

/* calendar */
let calMonth = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); })();
function renderCalendar() {
  const y = calMonth.getFullYear(), m = calMonth.getMonth(), t = todayIso();
  $('monthTitle').textContent = `${LUNI[m][0].toUpperCase() + LUNI[m].slice(1)} ${y}`;
  const first = new Date(y, m, 1), off = (first.getDay() + 6) % 7, start = new Date(y, m, 1 - off);
  let h = ['Lu', 'Ma', 'Mi', 'Jo', 'Vi', 'Sâ', 'Du'].map(d => `<div class="dow">${d}</div>`).join('');
  const all = sorted();
  for (let i = 0; i < 42; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i); const k = iso(d);
    if (i >= 35 && d.getMonth() !== m) break;
    const ss = all.filter(s => s.date === k);
    h += `<div class="day${d.getMonth() !== m ? ' out' : ''}${k === t ? ' today' : ''}" data-day="${k}"><span class="n">${d.getDate()}</span>${ss.map(s => `<div class="ev" style="--c:${ageC(s.age)}" data-view="${s.id}" title="${esc(s.name)}">${esc(s.time ? s.time + ' ' : '')}${esc(s.name)}</div>`).join('')}</div>`;
  }
  $('calGrid').innerHTML = h;
  const key = `${y}-${String(m + 1).padStart(2, '0')}`, list = all.filter(s => s.date.startsWith(key));
  $('monthListTitle').textContent = `${list.length} ${list.length === 1 ? 'antrenament' : 'antrenamente'} în ${LUNI[m]}`;
  $('monthList').innerHTML = list.map(s => `<div class="list-row" data-view="${s.id}">${dateBox(s, s.date < t)}<div><h3>${esc(s.name)}</h3><div class="meta" style="margin:4px 0 0"><span class="tag" style="--c:${ageC(s.age)}">${esc(s.age)}</span><span>⏱ ${esc(s.duration)} min</span>${(s.ex || []).length ? `<span>${s.ex.length} exerciții</span>` : ''}</div></div></div>`).join('') || '<p class="muted">Nimic planificat. Atinge o zi din calendar.</p>';
}

/* antrenamente */
let sFilter = 'upcoming';
function renderSessions() {
  const t = todayIso();
  let list = sorted();
  if (sFilter === 'upcoming') list = list.filter(s => s.date >= t);
  if (sFilter === 'past') list = list.filter(s => s.date < t).reverse();
  document.querySelectorAll('#sessionFilter .chip').forEach(c => c.classList.toggle('on', c.dataset.sf === sFilter));
  $('sessionList').innerHTML = list.map(s => {
    const exs = (s.ex || []).map(e => exById(e.id)).filter(Boolean);
    return `<div class="scard" data-view="${s.id}">${dateBox(s, s.date < t)}<div style="min-width:0"><h3>${esc(s.name)}</h3>
      <div class="meta" style="margin:4px 0 6px"><span class="tag" style="--c:${ageC(s.age)}">${esc(s.age)}</span><span>⏱ ${esc(s.duration)} min</span>${s.place ? `<span>📍 ${esc(s.place)}</span>` : ''}</div>
      ${s.objective ? `<p class="obj">${esc(s.objective)}</p>` : ''}
      ${exs.length ? `<div class="thumbs">${exs.map(x => `<div class="th">${thumb(x)}<span>${esc(x.name)}</span></div>`).join('')}</div>` : ''}</div>
      <div class="side"><button class="btn sm" data-edit="${s.id}" type="button">Editează</button><button class="btn sm ghost" data-print="${s.id}" type="button">🖨 Imprimă</button></div></div>`;
  }).join('') || `<div class="empty"><b>${sFilter === 'past' ? 'Niciun antrenament trecut' : 'Niciun antrenament planificat'}</b>Creează o ședință și pune în ea exercițiile din bibliotecă.<div style="margin-top:12px"><button class="btn primary sm" data-act="newSession" type="button">+ Antrenament nou</button></div></div>`;
}

/* bibliotecă */
let catF = 'Toate';
function exCard(x) {
  const fr = x.diagram && x.diagram.frames && x.diagram.frames.length > 1 ? `<span class="frames-badge">${x.diagram.frames.length} cadre</span>` : '';
  const meta = [x.duration ? `⏱ ${esc(x.duration)} min` : '', x.players ? `👥 ${esc(x.players)}` : ''].filter(Boolean).join(' · ');
  return `<div class="excard"><div class="pic" data-exview="${x.id}">${thumb(x)}${fr}</div><div class="body">
    <div><span class="tag" style="--c:${catC(x.category)}">${esc(x.category)}</span></div><h3>${esc(x.name)}</h3>
    ${meta ? `<small class="muted">${meta}</small>` : ''}${x.desc ? `<p>${esc(x.desc)}</p>` : ''}
    <div class="acts"><button class="btn sm" data-exboard="${x.id}" type="button">✎ Pe tablă</button><button class="btn sm ghost" data-exedit="${x.id}" type="button">Detalii</button></div></div></div>`;
}
function renderLibrary() {
  const counts = {}; exercises.forEach(x => counts[x.category] = (counts[x.category] || 0) + 1);
  $('catFilter').innerHTML = ['Toate', ...Object.keys(CATS).filter(c => counts[c])].map(c => `<button class="chip${c === catF ? ' on' : ''}" data-cat="${esc(c)}" type="button">${c !== 'Toate' ? `<span class="cdot" style="--c:${catC(c)}"></span>` : ''}${esc(c)}${c !== 'Toate' ? ` ${counts[c]}` : ''}</button>`).join('');
  const q = $('exerciseSearch').value.trim().toLowerCase();
  const list = exercises.filter(x => (catF === 'Toate' || x.category === catF) && (!q || [x.name, x.category, x.desc, x.coach].join(' ').toLowerCase().includes(q)))
    .sort((a, b) => (b.updated || b.created || 0) - (a.updated || a.created || 0));
  $('exerciseGrid').innerHTML = list.map(exCard).join('') || '<div class="empty"><b>Nu am găsit exerciții</b>Schimbă filtrul sau adaugă un exercițiu nou.</div>';
}
$('exerciseSearch').addEventListener('input', renderLibrary);
$('catFilter').addEventListener('click', e => { const c = e.target.closest('[data-cat]'); if (c) { catF = c.dataset.cat; renderLibrary(); } });
$('sessionFilter').addEventListener('click', e => { const c = e.target.closest('[data-sf]'); if (c) { sFilter = c.dataset.sf; renderSessions(); } });

/* ---------- antrenament: formular ---------- */
let editingId = null, formEx = [];
const fields = [['sName', 'name'], ['sDate', 'date'], ['sTime', 'time'], ['sAge', 'age'], ['sObjective', 'objective'], ['sDuration', 'duration'], ['sPlace', 'place'], ['sWarmup', 'warmup'], ['sMain', 'main'], ['sCooldown', 'cooldown'], ['sNotes', 'notes']];
function openSession(id, date) {
  const s = id ? sessions.find(x => x.id === id) : null;
  editingId = s ? s.id : null;
  $('sessionForm').reset();
  fields.forEach(([f, k]) => { if (s) $(f).value = s[k] ?? ''; });
  if (!s) { $('sDate').value = date || todayIso(); $('sDuration').value = 90; const last = sorted().slice(-1)[0]; if (last) $('sAge').value = last.age; }
  formEx = s ? JSON.parse(JSON.stringify(s.ex || [])) : [];
  $('sessionFormTitle').textContent = s ? 'Editează antrenamentul' : 'Antrenament nou';
  $('sDelete').hidden = !s;
  renderFormEx();
  openDlg('sessionDlg');
}
function renderFormEx() {
  $('sExList').innerHTML = formEx.map((e, i) => {
    const x = exById(e.id); if (!x) return '';
    return `<div class="sx" data-i="${i}"><div class="ord"><button type="button" data-mv="-1" aria-label="Mai sus">▲</button><button type="button" data-mv="1" aria-label="Mai jos">▼</button></div>${x.diagram && TP.hasContent(x.diagram) ? TP.renderSVG(x.diagram) : '<span class="tag plain">fără desen</span>'}
      <div style="min-width:0"><b>${esc(x.name)}</b><div><span class="tag" style="--c:${catC(x.category)}">${esc(x.category)}</span></div></div>
      <input type="number" min="0" max="120" value="${esc(e.min ?? '')}" placeholder="min" data-min aria-label="Minute"><button type="button" class="rm" data-rm aria-label="Scoate">✕</button></div>`;
  }).join('') + (formEx.length ? `<p class="muted" style="font-size:12.5px;margin:4px 2px 0">Total exerciții: ${formEx.reduce((t, e) => t + (+e.min || 0), 0)} min</p>` : '<p class="muted" style="font-size:13px;margin:0">Adaugă exerciții din bibliotecă: apar cu desenul în fișa de antrenament.</p>');
}
$('sExList').addEventListener('click', e => {
  const row = e.target.closest('.sx'); if (!row) return; const i = +row.dataset.i;
  if (e.target.closest('[data-rm]')) { formEx.splice(i, 1); renderFormEx(); }
  const mv = e.target.closest('[data-mv]'); if (mv) { const j = i + +mv.dataset.mv; if (j >= 0 && j < formEx.length) { [formEx[i], formEx[j]] = [formEx[j], formEx[i]]; renderFormEx(); } }
});
$('sExList').addEventListener('input', e => { if (e.target.matches('[data-min]')) { formEx[+e.target.closest('.sx').dataset.i].min = e.target.value; } });
$('sessionDlg').addEventListener('close', () => {
  if ($('sessionDlg').returnValue !== 'ok') return;
  const item = { id: editingId || uid(), ex: formEx.filter(e => exById(e.id)) };
  fields.forEach(([f, k]) => item[k] = $(f).value.trim());
  if (editingId) sessions = sessions.map(x => x.id === editingId ? item : x); else sessions.push(item);
  saveSessions(); render(); toast(editingId ? 'Antrenament actualizat' : 'Antrenament salvat');
});
$('sessionForm').addEventListener('submit', e => { if (!$('sName').value.trim()) { e.preventDefault(); $('sName').focus(); } });
$('sDelete').addEventListener('click', () => {
  if (!editingId || !confirm('Ștergi acest antrenament?')) return;
  sessions = sessions.filter(x => x.id !== editingId); saveSessions(); $('sessionDlg').close('del'); render(); toast('Antrenament șters');
});

/* alegerea exercițiilor */
let picked = new Set();
function renderPick() {
  const q = $('pickSearch').value.trim().toLowerCase();
  $('pickGrid').innerHTML = exercises.filter(x => !q || (x.name + ' ' + x.category).toLowerCase().includes(q)).map(x =>
    `<div class="pick${picked.has(x.id) ? ' on' : ''}" data-pick="${x.id}">${x.diagram && TP.hasContent(x.diagram) ? TP.renderSVG(x.diagram) : '<div style="aspect-ratio:3/2;display:grid;place-items:center;background:#2c8a4d;font-size:12px">fără desen</div>'}<div>${esc(x.name)}<br><span class="tag" style="--c:${catC(x.category)}">${esc(x.category)}</span></div></div>`).join('') || '<p class="muted">Biblioteca e goală.</p>';
  $('pickCount').textContent = picked.size ? `${picked.size} selectate` : '';
}
$('pickGrid').addEventListener('click', e => { const p = e.target.closest('[data-pick]'); if (!p) return; const id = p.dataset.pick; picked.has(id) ? picked.delete(id) : picked.add(id); renderPick(); });
$('pickSearch').addEventListener('input', renderPick);
$('pickDlg').addEventListener('close', () => {
  if ($('pickDlg').returnValue !== 'ok') return;
  picked.forEach(id => { const x = exById(id); formEx.push({ id, min: x && x.duration ? x.duration : '' }); });
  renderFormEx();
});

/* ---------- fișa antrenamentului ---------- */
function sessionHTML(s) {
  const exs = (s.ex || []).map(e => ({ e, x: exById(e.id) })).filter(o => o.x);
  const sec = (t, v) => v ? `<div class="view-sec"><h4>${t}</h4><p>${esc(v)}</p></div>` : '';
  const d = parse(s.date);
  return `<div class="view-meta"><span class="tag" style="--c:var(--amber)">📅 ${ZILE[d.getDay()]}, ${d.getDate()} ${LUNI[d.getMonth()]} ${d.getFullYear()}${s.time ? ' · ' + esc(s.time) : ''}</span><span class="tag" style="--c:${ageC(s.age)}">${esc(s.age)}</span><span class="tag plain">⏱ ${esc(s.duration)} min</span>${s.place ? `<span class="tag plain">📍 ${esc(s.place)}</span>` : ''}</div>
    ${sec('Obiectiv', s.objective)}${sec('Încălzire', s.warmup)}${sec('Partea principală', s.main)}
    ${exs.length ? `<div class="view-sec"><h4>Exerciții (${exs.length}${exMinutes(s) ? ' · ' + exMinutes(s) + ' min' : ''})</h4></div>` + exs.map(({ e, x }, i) => `<div class="vex"><div>${thumb(x)}</div><div><h3>${i + 1}. ${esc(x.name)}</h3>
      <div class="meta"><span class="tag" style="--c:${catC(x.category)}">${esc(x.category)}</span>${e.min ? `<span>⏱ ${esc(e.min)} min</span>` : ''}${x.players ? `<span>👥 ${esc(x.players)}</span>` : ''}${x.space ? `<span>▭ ${esc(x.space)}</span>` : ''}</div>
      ${x.desc ? `<p>${esc(x.desc)}</p>` : ''}${x.coach ? `<div class="k">Puncte de coaching</div><p>${esc(x.coach)}</p>` : ''}</div></div>`).join('') : ''}
    ${sec('Revenire', s.cooldown)}${sec('Observații', s.notes)}`;
}
let viewing = null;
function viewSession(id) {
  const s = sessions.find(x => x.id === id); if (!s) return; viewing = { type: 's', id };
  $('viewTitle').textContent = s.name; $('viewBody').innerHTML = sessionHTML(s);
  $('viewFoot').innerHTML = `<button class="btn ghost" type="button" data-vact="dupSession">⧉ Duplică</button><span class="grow"></span><button class="btn ghost" type="button" data-vact="print">🖨 Imprimă / PDF</button><button class="btn primary" type="button" data-vact="edit">Editează</button>`;
  openDlg('viewDlg');
}
function printSession(id) {
  const s = sessions.find(x => x.id === id); if (!s) return;
  $('printArea').innerHTML = `<h1>${esc(s.name)}</h1>${sessionHTML(s)}`;
  setTimeout(() => window.print(), 60);
}
function viewExercise(id) {
  const x = exById(id); if (!x) return; viewing = { type: 'e', id };
  $('viewTitle').textContent = x.name;
  const fr = x.diagram && x.diagram.frames ? x.diagram.frames.length : 0;
  $('viewBody').innerHTML = `<div style="margin-bottom:14px">${x.diagram && TP.hasContent(x.diagram) ? TP.renderSVG(x.diagram, 0, { cls: 'big' }) : thumb(x)}</div>
    ${fr > 1 ? `<p class="muted" style="font-size:13px">Exercițiul are ${fr} cadre: deschide-l pe tablă și apasă ▶ ca să le vezi animate.</p>` : ''}
    <div class="view-meta"><span class="tag" style="--c:${catC(x.category)}">${esc(x.category)}</span>${x.duration ? `<span class="tag plain">⏱ ${esc(x.duration)} min</span>` : ''}${x.players ? `<span class="tag plain">👥 ${esc(x.players)}</span>` : ''}${x.space ? `<span class="tag plain">▭ ${esc(x.space)}</span>` : ''}</div>
    ${x.desc ? `<div class="view-sec"><h4>Descriere</h4><p>${esc(x.desc)}</p></div>` : ''}${x.coach ? `<div class="view-sec"><h4>Puncte de coaching</h4><p>${esc(x.coach)}</p></div>` : ''}`;
  $('viewFoot').innerHTML = `<button class="btn danger ghost" type="button" data-vact="delEx">Șterge</button><span class="grow"></span><button class="btn ghost" type="button" data-vact="png">📷 Poză</button><button class="btn ghost" type="button" data-vact="editEx">Detalii</button><button class="btn primary" type="button" data-vact="board">✎ Deschide pe tablă</button>`;
  openDlg('viewDlg');
}
$('viewDlg').addEventListener('click', e => {
  if (e.target.closest('[data-close]')) { $('viewDlg').close(); return; }
  const a = e.target.closest('[data-vact]'); if (!a || !viewing) return;
  const id = viewing.id;
  switch (a.dataset.vact) {
    case 'edit': $('viewDlg').close(); openSession(id); break;
    case 'print': $('viewDlg').close(); printSession(id); break;
    case 'dupSession': { const s = sessions.find(x => x.id === id); $('viewDlg').close(); const c = JSON.parse(JSON.stringify(s)); c.id = uid(); c.name = s.name + ' (copie)'; sessions.push(c); saveSessions(); render(); openSession(c.id); break; }
    case 'board': $('viewDlg').close(); openOnBoard(id); break;
    case 'editEx': $('viewDlg').close(); openExercise(id); break;
    case 'png': { const x = exById(id); if (x && x.diagram) TP.exportPNG(x.diagram, 0, x.name); break; }
    case 'delEx': deleteExercise(id) && $('viewDlg').close(); break;
  }
});
$('viewDlg').addEventListener('click', e => { if (e.target === $('viewDlg')) $('viewDlg').close(); });

/* ---------- exercițiu: formular ---------- */
const catOptions = sel => Object.keys(CATS).map(c => `<option${c === sel ? ' selected' : ''}>${c}</option>`).join('');
let exEditing = null, exDrawAfter = false;
function openExercise(id) {
  const x = id ? exById(id) : null; exEditing = x ? x.id : null; exDrawAfter = false;
  $('exerciseForm').reset();
  $('eCategory').innerHTML = catOptions(x ? x.category : 'Tehnică');
  if (x) { $('eName').value = x.name; $('eDesc').value = x.desc || ''; $('eCoach').value = x.coach || ''; $('eDuration').value = x.duration || ''; $('ePlayers').value = x.players || ''; $('eSpace').value = x.space || ''; }
  $('exPreview').innerHTML = x && x.diagram && TP.hasContent(x.diagram) ? TP.renderSVG(x.diagram) : '';
  $('exFormTitle').textContent = x ? 'Detalii exercițiu' : 'Exercițiu nou';
  $('eDraw').textContent = x && TP.hasContent(x.diagram) ? '✎ Modifică desenul' : '✎ Desenează pe tablă';
  openDlg('exerciseDlg');
}
$('eDraw').addEventListener('click', () => { if (!$('eName').value.trim()) { $('eName').focus(); $('eName').reportValidity(); return; } exDrawAfter = true; $('exerciseDlg').close('ok'); });
$('exerciseDlg').addEventListener('close', () => {
  if ($('exerciseDlg').returnValue !== 'ok') return;
  const data = { name: $('eName').value.trim(), category: $('eCategory').value, desc: $('eDesc').value.trim(), coach: $('eCoach').value.trim(), duration: $('eDuration').value, players: $('ePlayers').value.trim(), space: $('eSpace').value.trim(), updated: Date.now() };
  let x;
  if (exEditing) { x = exById(exEditing); Object.assign(x, data); }
  else { x = Object.assign({ id: uid(), created: Date.now(), diagram: null }, data); exercises.push(x); }
  saveExercises(); render();
  if (TP.Board.exId === x.id) { TP.Board.name = x.name; TP.Board.renderMeta(); TP.Board.persist(); }
  if (exDrawAfter) openOnBoard(x.id); else toast('Exercițiu salvat');
});
function deleteExercise(id) {
  const x = exById(id); if (!x) return false;
  const used = sessions.filter(s => (s.ex || []).some(e => e.id === id)).length;
  if (!confirm(`Ștergi exercițiul „${x.name}”?${used ? `\nApare în ${used} antrenament(e) și va fi scos din ele.` : ''}`)) return false;
  exercises = exercises.filter(e => e.id !== id);
  sessions.forEach(s => s.ex = (s.ex || []).filter(e => e.id !== id));
  if (TP.Board.exId === id) { TP.Board.exId = null; TP.Board.dirty = true; TP.Board.renderMeta(); TP.Board.persist(); }
  saveExercises(); saveSessions(); render(); toast('Exercițiu șters'); return true;
}

/* ---------- tabla ↔ bibliotecă ---------- */
function boardBusy() { const B = TP.Board; return B.dirty && TP.hasContent(B.d); }
function openOnBoard(id) {
  const x = exById(id); if (!x) return;
  const B = TP.Board;
  if (B.exId !== id && boardBusy() && !confirm('Pe tablă ai un desen nesalvat. Îl înlocuiești?')) { showPage('board'); return; }
  if (B.exId !== id || !B.dirty) B.load(x.diagram || TP.blankDiagram(), x.id, x.name);
  showPage('board');
}
function newBoard() {
  if (boardBusy() && !confirm('Pe tablă ai un desen nesalvat. Începi o tablă nouă?')) return;
  TP.Board.reset(); showPage('board');
}
let saveMode = 'update';
$('bdSave').addEventListener('click', () => {
  const B = TP.Board;
  if (!TP.hasContent(B.d)) { toast('Tabla e goală. Pune materiale sau desenează ceva întâi.'); return; }
  const x = B.exId ? exById(B.exId) : null;
  saveMode = x ? 'update' : 'new';
  $('saveMode').hidden = !x;
  document.querySelectorAll('#saveMode button').forEach(b => b.classList.toggle('on', b.dataset.mode === saveMode));
  $('svCategory').innerHTML = catOptions(x ? x.category : 'Tactică');
  $('svName').value = B.name || (x ? x.name : '');
  $('svDesc').value = x ? x.desc || '' : '';
  $('savePreview').innerHTML = TP.renderSVG(B.d, B.fi);
  openDlg('saveDlg');
  if (!$('svName').value) setTimeout(() => $('svName').focus(), 50);
});
$('saveMode').addEventListener('click', e => {
  const b = e.target.closest('[data-mode]'); if (!b) return; saveMode = b.dataset.mode;
  document.querySelectorAll('#saveMode button').forEach(x => x.classList.toggle('on', x === b));
  if (saveMode === 'new') { $('svName').value = ($('svName').value || '') + ' (variantă)'; $('svName').select(); }
});
$('saveDlg').addEventListener('close', () => {
  if ($('saveDlg').returnValue !== 'ok') return;
  const B = TP.Board, name = $('svName').value.trim() || 'Exercițiu', d = JSON.parse(JSON.stringify(B.d));
  let x = saveMode === 'update' && B.exId ? exById(B.exId) : null;
  if (x) Object.assign(x, { name, category: $('svCategory').value, desc: $('svDesc').value.trim(), diagram: d, updated: Date.now() });
  else { x = { id: uid(), name, category: $('svCategory').value, desc: $('svDesc').value.trim(), diagram: d, created: Date.now(), updated: Date.now() }; exercises.push(x); }
  saveExercises(); B.markSaved(x.id, name); render(); B.toast('Salvat în bibliotecă: ' + name);
});
$('saveForm').addEventListener('submit', e => { if (!$('svName').value.trim()) { e.preventDefault(); $('svName').focus(); } });

/* ---------- acțiuni globale ---------- */
document.addEventListener('click', e => {
  const t = e.target;
  const view = t.closest('[data-view]');
  const edit = t.closest('[data-edit]'), pr = t.closest('[data-print]');
  if (edit) { openSession(edit.dataset.edit); return; }
  if (pr) { printSession(pr.dataset.print); return; }
  if (view && !t.closest('dialog')) { e.stopPropagation(); viewSession(view.dataset.view); return; }
  const day = t.closest('[data-day]'); if (day) { openSession(null, day.dataset.day); return; }
  const exv = t.closest('[data-exview]'); if (exv) { viewExercise(exv.dataset.exview); return; }
  const exb = t.closest('[data-exboard]'); if (exb) { openOnBoard(exb.dataset.exboard); return; }
  const exe = t.closest('[data-exedit]'); if (exe) { openExercise(exe.dataset.exedit); return; }
  const a = t.closest('[data-act]'); if (!a) return;
  switch (a.dataset.act) {
    case 'newSession': openSession(null, page === 'calendar' ? null : null); break;
    case 'newBoard': newBoard(); break;
    case 'newBoardBtn': if (!boardBusy() || confirm('Desenul nu e salvat. Începi o tablă nouă?')) { TP.Board.reset(); TP.Board.toast('Tablă nouă'); } break;
    case 'newExercise': openExercise(null); break;
    case 'pickExercises': picked = new Set(); $('pickSearch').value = ''; renderPick(); openDlg('pickDlg'); break;
    case 'prevMonth': calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1); renderCalendar(); break;
    case 'nextMonth': calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1); renderCalendar(); break;
    case 'thisMonth': { const d = new Date(); calMonth = new Date(d.getFullYear(), d.getMonth(), 1); renderCalendar(); break; }
    case 'exportData': {
      const blob = new Blob([JSON.stringify({ app: 'training-planner', version: 2, exported: new Date().toISOString(), sessions, exercises }, null, 1)], { type: 'application/json' });
      const a2 = document.createElement('a'); a2.href = URL.createObjectURL(blob); a2.download = `training-planner-copie-${todayIso()}.json`; document.body.appendChild(a2); a2.click(); setTimeout(() => { URL.revokeObjectURL(a2.href); a2.remove(); }, 1000);
      toast('Copia a fost descărcată'); break;
    }
  }
});
$('importFile').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (!Array.isArray(data.sessions) || !Array.isArray(data.exercises)) throw new Error('format');
    if (!confirm(`Copia are ${data.sessions.length} antrenamente și ${data.exercises.length} exerciții.\nÎnlocuiești datele de pe acest dispozitiv?`)) return;
    exercises.forEach(x => { deleted[x.id] = Date.now(); }); sessions.forEach(x => { deleted[x.id] = Date.now(); });
    sessions = data.sessions; exercises = data.exercises;
    exercises.forEach(x => { if (!x.id) x.id = uid(); }); sessions.forEach(s => { if (!s.id) s.id = uid(); if (!Array.isArray(s.ex)) s.ex = []; });
    sessions.forEach(x => { x.upd = Date.now(); delete deleted[x.id]; }); exercises.forEach(x => { x.upd = Date.now(); delete deleted[x.id]; });
    lastS = snapMap(sessions); lastE = snapMap(exercises); saveSessions(); saveExercises(); render(); toast('Datele au fost încărcate');
  } catch { alert('Fișierul nu pare o copie Training Planner.'); }
});


/* ================= Cont (Supabase, același cont ca la celelalte aplicații de pe aplicatii-utile.ro) =================
   Antrenamentele și exercițiile (cu desenele) se salvează în cont și se văd pe orice dispozitiv.
   Fără cont, aplicația merge ca înainte, cu datele doar pe acest dispozitiv. Planurile nu sunt pornite: toți au „test”. */
const PERIOADA_TEST = true; /* la lansarea planurilor → false */
const SUPA_URL = 'https://ukyrcbgwecsgnkuheidz.supabase.co', SUPA_KEY = 'sb_publishable_k6327JR6f2rKWwf7gwsucA_TDZPy68U';
const Cont = window.TPCont = (() => {
  let sb = null, user = null, busy = false, again = false, timer = null, stare = '', info = null, mode = 'login';
  const net = m => /fetch|network|Failed to|Load failed/i.test(String(m || ''));
  function tr(m) {
    m = String(m || '');
    if (/Invalid login credentials/i.test(m)) return 'E-mail sau parolă greșită.';
    if (/already registered|already exists/i.test(m)) return 'Există deja un cont cu acest e-mail. Apasă „Intră”.';
    if (/Email not confirmed/i.test(m)) return 'Confirmă întâi adresa de e-mail (verifică și Spam).';
    if (/at least 6|Password should be/i.test(m)) return 'Parola trebuie să aibă cel puțin 6 caractere.';
    if (/rate limit|too many/i.test(m)) return 'Prea multe încercări. Mai încearcă peste câteva minute.';
    if (/invalid.*email|valid email/i.test(m)) return 'Adresa de e-mail nu pare corectă.';
    if (/prea mari/i.test(m)) return 'Datele sunt prea mari pentru cont. Șterge exercițiile pe care nu le mai folosești.';
    if (net(m)) return 'Nu mă pot conecta. Verifică internetul.';
    return 'A apărut o problemă: ' + m;
  }
  const STARE = { lucru: '⟳ se salvează în cont', ok: '✓ salvat în cont', offline: '● fără internet, salvez mai târziu', eroare: '⚠ nesalvat în cont' };
  function renderTop() {
    const b = $('acctBtn'), l = $('acctLbl'), st = $('appStatus');
    if (!b) return;
    b.classList.toggle('in', !!user);
    l.textContent = user ? (user.email || 'Cont').split('@')[0] : 'Intră în cont';
    if (user) { st.textContent = STARE[stare] || '✓ cont conectat'; st.className = 'status' + (stare === 'ok' ? ' ok' : stare === 'eroare' || stare === 'offline' ? ' warn' : ''); }
    else { st.textContent = 'Date doar pe acest dispozitiv'; st.className = 'status'; }
    if ($('acctDlg').open) renderBody();
  }
  function setStare(s) { stare = s; renderTop(); }
  function msg(t, ok) { const el = $('acctMsg'); if (el) { el.textContent = t; el.className = 'acct-msg ' + (ok ? 'ok' : 'err'); } else toast(t); }
  function renderBody() {
    const body = $('acctBody');
    if (!sb) { $('acctTitle').textContent = 'Contul tău'; body.innerHTML = `<p class="muted">Se încarcă… Dacă nu apare nimic, verifică internetul.</p>`; return; }
    if (mode === 'parola') {
      $('acctTitle').textContent = 'Parolă nouă';
      body.innerHTML = `<label>Parola nouă (minim 6 caractere)<input id="aNew" type="password" autocomplete="new-password"></label>
        <button class="btn primary" style="width:100%" type="button" data-acct="savePw">Salvează parola</button><p class="acct-msg" id="acctMsg"></p>`;
      return;
    }
    if (!user) {
      $('acctTitle').textContent = 'Intră în cont';
      body.innerHTML = `<p class="muted" style="font-size:13.5px;margin-top:0">Cu un cont, antrenamentele și exercițiile desenate se salvează și le vezi pe telefon, tabletă sau calculator.</p>
        <label>E-mail<input id="aEm" type="email" autocomplete="email" inputmode="email"></label>
        <label>Parolă<input id="aPw" type="password" autocomplete="current-password" placeholder="minim 6 caractere"></label>
        <div class="acct-row"><button class="btn primary" type="button" data-acct="in">Intră</button><button class="btn" type="button" data-acct="new">Cont nou</button></div>
        <button class="link" type="button" data-acct="forgot" style="margin-top:8px">Am uitat parola</button>
        <p class="acct-msg" id="acctMsg"></p>
        <p class="acct-note">Același cont merge și la celelalte aplicații de pe aplicatii-utile.ro. Fără cont, aplicația merge în continuare, cu datele doar pe acest dispozitiv.</p>`;
      return;
    }
    $('acctTitle').textContent = 'Contul tău';
    const plan = info && info.plan && info.plan !== 'test' ? info.plan : null;
    body.innerHTML = `<div class="acct-card"><b>${esc(user.email || '')}</b><span>${plan ? 'Plan: ' + esc(plan) + (info.valabil_pana ? ' · până la ' + esc(new Date(info.valabil_pana).toLocaleDateString('ro-RO')) : '') : PERIOADA_TEST ? 'Perioadă de test: totul e gratuit' : 'Plan gratuit'}</span></div>
      <p style="margin:0 0 4px"><b>${esc(STARE[stare] || 'Cont conectat')}</b></p>
      <p class="muted" style="font-size:13px">${sessions.length} antrenamente și ${exercises.length} exerciții în cont. Se salvează singure după fiecare modificare.</p>
      <div class="acct-row"><button class="btn" type="button" data-acct="sync">⟳ Sincronizează acum</button><button class="btn ghost" type="button" data-acct="out">Ieși din cont</button></div>
      <p class="acct-msg" id="acctMsg"></p>
      <p class="acct-note">Dacă ieși din cont, datele rămân și pe acest dispozitiv.</p>`;
  }
  const val = () => ({ em: (($('aEm') || {}).value || '').trim(), pw: ($('aPw') || {}).value || '' });
  async function act(a) {
    if (!sb) return;
    const v = val();
    if (a === 'in') {
      if (!v.em || !v.pw) return msg('Scrie e-mailul și parola.');
      msg('Se verifică…', true);
      const { data, error } = await sb.auth.signInWithPassword({ email: v.em, password: v.pw });
      if (error) return msg(tr(error.message));
      await enter(data.user, true);
    } else if (a === 'new') {
      if (!v.em || v.pw.length < 6) return msg('Scrie e-mailul și o parolă de minim 6 caractere.');
      msg('Se creează contul…', true);
      const { data, error } = await sb.auth.signUp({ email: v.em, password: v.pw, options: { emailRedirectTo: location.origin } });
      if (error) return msg(tr(error.message));
      if (data.session) await enter(data.user, true);
      else msg('Ți-am trimis un e-mail de confirmare. Apasă linkul din el (verifică și Spam), apoi intră aici.', true);
    } else if (a === 'forgot') {
      if (!v.em) return msg('Scrie întâi adresa de e-mail.');
      const { error } = await sb.auth.resetPasswordForEmail(v.em, { redirectTo: location.origin });
      msg(error ? tr(error.message) : 'Ți-am trimis pe e-mail un link pentru parolă nouă.', !error);
    } else if (a === 'savePw') {
      const pw = ($('aNew') || {}).value || '';
      if (pw.length < 6) return msg('Parola trebuie să aibă cel puțin 6 caractere.');
      const { error } = await sb.auth.updateUser({ password: pw });
      if (error) return msg(tr(error.message));
      mode = 'login'; renderBody(); toast('Parola a fost schimbată.');
    } else if (a === 'sync') { await sync(); msg(stare === 'ok' ? 'Totul e salvat în cont.' : STARE[stare] || '', stare === 'ok'); }
    else if (a === 'out') { await sb.auth.signOut(); user = null; info = null; stare = ''; renderTop(); renderBody(); toast('Ai ieșit din cont. Datele rămân pe acest dispozitiv.'); }
  }
  async function enter(u, fromForm) {
    const first = !user; user = u; renderTop();
    try { const r = await sb.rpc('tp_info'); if (!r.error) info = r.data; } catch (e) { }
    await sync();
    if (fromForm) { renderBody(); if (stare === 'ok') toast('Ai intrat în cont. Datele se salvează în cont.'); }
    else if (first && stare === 'ok') renderTop();
  }
  async function init() {
    if (sb || !window.supabase || !window.supabase.createClient) return;
    sb = window.supabase.createClient(SUPA_URL, SUPA_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'tp-auth' } });
    sb.auth.onAuthStateChange((ev, ses) => {
      if (ev === 'PASSWORD_RECOVERY') setTimeout(() => { mode = 'parola'; openAcct(); }, 300);
      if (ev === 'SIGNED_IN' && ses && !user) enter(ses.user);
      if (ev === 'SIGNED_OUT') { user = null; renderTop(); }
    });
    let ses = null; try { ses = (await sb.auth.getSession()).data.session; } catch (e) { }
    if (ses) await enter(ses.user); else renderTop();
    if (/^#(access_token|error|type=)/.test(location.hash)) history.replaceState(null, '', location.pathname + '#dashboard');
  }
  async function sync() {
    if (!sb || !user) return;
    if (!navigator.onLine) { setStare('offline'); return; }
    if (busy) { again = true; return; }
    busy = true; setStare('lucru');
    try {
      const r = await sb.from('tp_date').select('data').eq('user_id', user.id).maybeSingle();
      if (r.error) throw r.error;
      const cloud = (r.data && r.data.data) || null;
      const out = mergeCloud(cloud || {});
      if (!cloud || canon(out) !== canon({ v: 1, sessions: cloud.sessions || [], exercises: cloud.exercises || [], deleted: cloud.deleted || {} })) {
        const u = await sb.from('tp_date').upsert({ user_id: user.id, data: out });
        if (u.error) throw u.error;
      }
      setStare('ok');
    } catch (e) { console.error('sync', e); setStare(net(e.message) ? 'offline' : 'eroare'); if (!net(e.message) && $('acctDlg').open) msg(tr(e.message)); }
    finally { busy = false; if (again) { again = false; setTimeout(sync, 500); } }
  }
  function soon() { if (!user) return; clearTimeout(timer); timer = setTimeout(sync, 2500); }
  function openAcct() { renderBody(); const d = $('acctDlg'); if (!d.open) d.showModal(); }
  $('acctBtn').addEventListener('click', () => { if (mode !== 'parola') mode = 'login'; openAcct(); });
  $('acctBody').addEventListener('click', e => { const b = e.target.closest('[data-acct]'); if (b) act(b.dataset.acct); });
  $('acctBody').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); act(e.target.id === 'aNew' ? 'savePw' : 'in'); } });
  addEventListener('online', () => sync());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sync(); });
  setInterval(() => { if (document.visibilityState === 'visible') sync(); }, 60000);
  return { init, sync, soon, renderTop, get user() { return user; } };
})();

/* ---------- pornire ---------- */
TP.Board.init();
const start = (location.hash || '').slice(1);
showPage(['dashboard', 'calendar', 'sessions', 'library', 'board'].includes(start) ? start : 'dashboard', true);
window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h && h !== page && $(h)) showPage(h, true); });
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => { }));
}
Cont.renderTop();
if (window.supabase) Cont.init();
})();
