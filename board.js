/* Training Planner – diagrame și tabla tactică (SVG, fără dependențe) */
(function () {
'use strict';
const TP = window.TP = window.TP || {};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9);
const r1 = v => Math.round(v * 10) / 10;
const clone = o => JSON.parse(JSON.stringify(o));

/* ---------- culori ---------- */
const PAL = { red: '#e63946', blue: '#2563eb', yellow: '#facc15', orange: '#ff7a1a', white: '#f4f6f5', black: '#22262a', purple: '#8b5cf6', pink: '#ec4899', green: '#16a34a', wood: '#c08a4e', teal: '#0ea5a4' };
const PAL_ORDER = ['red', 'blue', 'yellow', 'orange', 'white', 'black', 'purple', 'pink'];
const KIT_ORDER = ['orange', 'yellow', 'red', 'blue', 'white', 'purple', 'pink', 'black'];
const DRAW_COLORS = ['#ffffff', '#ffd21f', '#ff4d4d', '#4d9bff', '#111111', '#ff8a1f'];
function rgb(h) { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
function shade(h, a) { return '#' + rgb(h).map(v => Math.round(a < 0 ? v * (1 + a) : v + (255 - v) * a)).map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join(''); }
function lum(h) { const [r, g, b] = rgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; }
const col = it => PAL[it.c] || it.c || '#ff7a1a';
const SH = 'rgba(0,0,0,.28)';
const FONT = 'font-family="Inter,Segoe UI,Roboto,Helvetica,Arial,sans-serif"';

/* ---------- materiale (vectori) ---------- */
function ballSVG(x, y) {
  return `<g transform="translate(${x} ${y})"><ellipse cx="1.6" cy="2.8" rx="7" ry="6" fill="${SH}"/><circle r="7" fill="#fff" stroke="#1d1d1d" stroke-width="1"/><path d="M0 -2.7L2.6 -.8 1.6 2.2H-1.6L-2.6 -.8Z" fill="#1d1d1d"/><path d="M0 -2.7V-6.8M2.6 -.8L6.6 -2.1M1.6 2.2L3.9 5.8M-1.6 2.2L-3.9 5.8M-2.6 -.8L-6.6 -2.1" stroke="#1d1d1d" stroke-width="1"/></g>`;
}
const ladLen = it => ((it.k || 6) - 1) * 18 + 8;
function goalSVG(w, h, frame, net) {
  const x0 = -w / 2, d = h * 0.35; let s = `<path d="M${x0 + 3} 2 L${-x0 + 3} 2" stroke="${SH}" stroke-width="5" stroke-linecap="round"/>`;
  s += `<path d="M${x0} 0 L${x0 + 4} ${-h - d + 4} L${-x0 - 4} ${-h - d + 4} L${-x0} 0Z" fill="rgba(255,255,255,.13)"/>`;
  let n = '';
  for (let x = x0 + 6; x < -x0 - 2; x += 6) n += `M${x} ${-h} L${x * 0.92} ${-h - d + 4} M${x} ${-h} L${x} 0 `;
  for (let y = -h + 6; y < 0; y += 6) n += `M${x0} ${y} L${-x0} ${y} `;
  n += `M${x0 + 4} ${-h - d + 4} L${-x0 - 4} ${-h - d + 4}`;
  s += `<path d="${n}" stroke="${net}" stroke-width=".8" fill="none"/>`;
  s += `<path d="M${x0} 0 V${-h} H${-x0} V0" fill="none" stroke="rgba(0,0,0,.45)" stroke-width="5.2" stroke-linejoin="round"/>`;
  s += `<path d="M${x0} 0 V${-h} H${-x0} V0" fill="none" stroke="${frame}" stroke-width="3" stroke-linejoin="round"/>`;
  return s;
}
const ITEMS = {
  player: {
    label: 'Jucător', colors: PAL_ORDER, selfRot: true, numbered: true, box: () => [-17, -17, 34, 34],
    draw(it) {
      const c = col(it), t = lum(c) > 0.62 ? '#14181b' : '#fff', r = it.r || 0, n = esc(it.n ?? '');
      const fs = n.length > 2 ? 10.5 : n.length > 1 ? 13.5 : 15.5;
      return `<ellipse cx="2" cy="3.8" rx="15.5" ry="14" fill="${SH}"/>` +
        (r ? `<g transform="rotate(${r})"><path d="M12 -8 L23 0 L12 8Z" fill="#fff" stroke="${shade(c, -0.45)}" stroke-width="1.3"/></g>` : '') +
        `<circle r="15" fill="${c}" stroke="#fff" stroke-width="2.6"/>` +
        `<path d="M-10.6 -10.6 A15 15 0 0 1 10.6 -10.6" fill="none" stroke="#fff" stroke-width="1.4" opacity=".35"/>` +
        `<text y="${r1(fs * 0.36)}" text-anchor="middle" font-size="${fs}" font-weight="800" fill="${t}" ${FONT}>${n}</text>`;
    }
  },
  ball: { label: 'Minge', box: () => [-9, -9, 18, 19], draw: () => ballSVG(0, 0) },
  balls: { label: 'Mingi', box: () => [-15, -14, 31, 27], draw: () => ballSVG(-7, 4) + ballSVG(7, 4) + ballSVG(0, -6) },
  cone: {
    label: 'Con', colors: KIT_ORDER, box: () => [-13, -30, 27, 34],
    draw(it) {
      const c = col(it), dk = shade(c, -0.35);
      return `<ellipse cx="3" cy="1" rx="13" ry="4" fill="${SH}"/>` +
        `<path d="M-12 0 Q-12 -3 -9 -3.6 L9 -3.6 Q12 -3 12 0 Q0 2.6 -12 0Z" fill="${dk}"/>` +
        `<path d="M-8.5 -3 L-1.8 -27 Q0 -29.6 1.8 -27 L8.5 -3 Q0 -0.6 -8.5 -3Z" fill="${c}"/>` +
        `<path d="M-1.8 -27 Q0 -29.6 1.8 -27 L8.5 -3 Q4.5 -1.7 2.2 -1.5Z" fill="${dk}" opacity=".38"/>` +
        `<path d="M-6.1 -11.5 L6.1 -11.5 L4.9 -16 L-4.9 -16Z" fill="#fff" opacity=".92"/>`;
    }
  },
  disc: {
    label: 'Copetă', colors: KIT_ORDER, box: () => [-12, -8, 25, 17],
    draw(it) {
      const c = col(it), dk = shade(c, -0.35), lt = shade(c, 0.25);
      return `<ellipse cx="1.8" cy="2.4" rx="12" ry="7" fill="${SH}"/>` +
        `<ellipse rx="11.5" ry="6.6" fill="${dk}"/><ellipse cy="-.9" rx="11.5" ry="6.2" fill="${c}"/>` +
        `<ellipse cy="-1.9" rx="6.4" ry="3.5" fill="${lt}"/><ellipse cy="-2.3" rx="3" ry="1.6" fill="${dk}"/>`;
    }
  },
  pole: {
    label: 'Jalon', colors: KIT_ORDER, box: () => [-8, -49, 17, 53],
    draw(it) {
      const c = col(it), dk = shade(c, -0.35);
      return `<ellipse cx="4" cy="1.2" rx="8" ry="3" fill="${SH}"/><ellipse rx="6.5" ry="2.7" fill="#2b2f33"/>` +
        `<rect x="-1.8" y="-46" width="3.6" height="46" rx="1.8" fill="${c}"/>` +
        `<rect x="-1.8" y="-36" width="3.6" height="5" fill="#fff" opacity=".92"/><rect x="-1.8" y="-20" width="3.6" height="5" fill="#fff" opacity=".92"/>` +
        `<rect x="-1.8" y="-46" width="1.2" height="46" fill="#fff" opacity=".25"/><circle cy="-46.5" r="2.3" fill="${dk}"/>`;
    }
  },
  hoop: {
    label: 'Cerc', colors: KIT_ORDER, box: () => [-23, -23, 46, 47],
    draw(it) {
      const c = col(it);
      return `<circle cx="1.8" cy="2.8" r="20" fill="none" stroke="${SH}" stroke-width="5"/>` +
        `<circle r="20" fill="#000" fill-opacity="0" stroke="${c}" stroke-width="4.6"/>` +
        `<circle r="20" fill="none" stroke="${shade(c, 0.45)}" stroke-width="1.3" stroke-dasharray="5 10" opacity=".85"/>`;
    }
  },
  ladder: {
    label: 'Scăriță', colors: KIT_ORDER, rungs: true, box: it => { const L = ladLen(it); return [-L / 2 - 3, -20, L + 6, 41]; },
    draw(it) {
      const c = col(it), k = it.k || 6, L = ladLen(it), x0 = -L / 2;
      let s = `<rect x="${x0 + 2}" y="-15" width="${L}" height="35" rx="3" fill="rgba(0,0,0,.16)"/>`;
      s += `<path d="M${x0} -16 H${-x0} M${x0} 16 H${-x0}" stroke="#1f2326" stroke-width="2.6"/>`;
      for (let i = 0; i < k; i++) { const x = x0 + 4 + i * 18; s += `<rect x="${x - 2.7}" y="-18.5" width="5.4" height="37" rx="2" fill="${c}" stroke="${shade(c, -0.4)}" stroke-width=".8"/>`; }
      return s;
    }
  },
  hurdle: {
    label: 'Gărduleț', colors: KIT_ORDER, box: () => [-21, -22, 42, 27],
    draw(it) {
      const c = col(it), dk = shade(c, -0.35);
      return `<ellipse cx="2" cy="1.5" rx="21" ry="3.4" fill="${SH}"/>` +
        `<rect x="-18" y="-17" width="2.8" height="17" rx="1" fill="${dk}"/><rect x="15.2" y="-17" width="2.8" height="17" rx="1" fill="${dk}"/>` +
        `<rect x="-20.5" y="-1.6" width="7.5" height="2.6" rx="1.3" fill="${dk}"/><rect x="13" y="-1.6" width="7.5" height="2.6" rx="1.3" fill="${dk}"/>` +
        `<rect x="-19.5" y="-20" width="39" height="5.2" rx="2.4" fill="${c}"/><rect x="-18" y="-19.3" width="36" height="1.5" rx=".7" fill="#fff" opacity=".35"/>`;
    }
  },
  mannequin: {
    label: 'Manechin', colors: KIT_ORDER, box: () => [-11, -54, 22, 58],
    draw(it) {
      const c = col(it), dk = shade(c, -0.35);
      return `<ellipse cx="4" cy="1.3" rx="10" ry="3.2" fill="${SH}"/><ellipse rx="8.5" ry="3" fill="#2b2f33"/>` +
        `<rect x="-1.4" y="-12" width="2.8" height="12" fill="#3a3f44"/>` +
        `<path d="M-7.5 -41 Q0 -44.5 7.5 -41 L8.8 -25 L5.6 -24.2 L4.6 -10 L.9 -10 L0 -21 L-.9 -10 L-4.6 -10 L-5.6 -24.2 L-8.8 -25Z" fill="${c}" stroke="${dk}" stroke-width="1"/>` +
        `<path d="M1 -43.5 Q6.5 -42.3 7.5 -41 L8.8 -25 L5.6 -24.2 L4.6 -10 L2.5 -10Z" fill="${dk}" opacity=".3"/>` +
        `<circle cy="-48" r="5.2" fill="${c}" stroke="${dk}" stroke-width="1"/>`;
    }
  },
  goal: { label: 'Poartă', colors: ['white', 'orange', 'yellow', 'black'], box: () => [-39, -36, 78, 40], draw: it => goalSVG(74, 25, col(it), 'rgba(255,255,255,.55)') },
  minigoal: { label: 'Poartă mică', colors: ['white', 'orange', 'yellow', 'black', 'red', 'blue'], box: () => [-22, -21, 44, 25], draw: it => goalSVG(40, 15, col(it), 'rgba(255,255,255,.55)') },
  rebounder: {
    label: 'Bancă rebound', colors: ['blue', 'wood', 'red', 'black', 'yellow', 'orange', 'white'], box: () => [-35, -27, 70, 31],
    draw(it) {
      const c = col(it), dk = shade(c, -0.4), lt = shade(c, 0.3);
      let s = `<ellipse cx="3" cy="2" rx="35" ry="4" fill="${SH}"/>` +
        `<path d="M-31 0 L-27 -24 M31 0 L27 -24" stroke="#2b2f33" stroke-width="3" stroke-linecap="round"/>` +
        `<path d="M-33 0 H33" stroke="#2b2f33" stroke-width="3.2" stroke-linecap="round"/>` +
        `<path d="M-30 -3 L-26.5 -24 H26.5 L30 -3Z" fill="${c}" stroke="${dk}" stroke-width="1.4" stroke-linejoin="round"/>`;
      for (let i = 1; i < 4; i++) { const y = -3 - i * 5.25, w = 30 - i * 0.88; s += `<path d="M${r1(-w)} ${r1(y)} H${r1(w)}" stroke="${dk}" stroke-width=".9" opacity=".55"/>`; }
      return s + `<path d="M-26.5 -24 H26.5" stroke="${lt}" stroke-width="1.6" stroke-linecap="round"/>`;
    }
  },
  trx: {
    label: 'TRX', colors: ['yellow', 'black', 'red', 'blue', 'orange'], box: () => [-15, -60, 30, 64],
    draw(it) {
      const c = col(it), st = it.c === 'black' ? '#3a3f44' : c;
      return `<ellipse cx="2" cy="1.5" rx="15" ry="3" fill="${SH}"/>` +
        `<path d="M-9 -58 H9" stroke="#6b7177" stroke-width="3" stroke-linecap="round"/>` +
        `<circle cy="-54" r="2.6" fill="none" stroke="#9aa0a6" stroke-width="1.6"/>` +
        `<path d="M0 -51.5 L-1.5 -44 M0 -51.5 L1.5 -44" stroke="#1f2326" stroke-width="2.6" stroke-linecap="round"/>` +
        `<path d="M-1.5 -44 L-8 -9 M1.5 -44 L8 -9" stroke="${st}" stroke-width="2.6" stroke-linecap="round"/>` +
        `<path d="M-1.5 -44 L-8 -9 M1.5 -44 L8 -9" stroke="#1f2326" stroke-width=".8" stroke-dasharray="3 5" opacity=".6"/>` +
        `<rect x="-12.5" y="-9" width="9" height="4" rx="2" fill="#1f2326"/><rect x="3.5" y="-9" width="9" height="4" rx="2" fill="#1f2326"/>` +
        `<path d="M-12 -5 Q-8 -1 -4 -5 M4 -5 Q8 -1 12 -5" fill="none" stroke="#1f2326" stroke-width="1.6"/>`;
    }
  },
  mat: {
    label: 'Saltea', colors: ['blue', 'purple', 'pink', 'black', 'teal', 'red', 'orange', 'green'], box: () => [-37, -16, 76, 34],
    draw(it) {
      const c = col(it), dk = shade(c, -0.35), lt = shade(c, 0.22);
      let s = `<rect x="-34" y="-12" width="72" height="30" rx="7" fill="${SH}"/>` +
        `<rect x="-36" y="-15" width="72" height="30" rx="7" fill="${c}" stroke="${dk}" stroke-width="1.2"/>` +
        `<rect x="-32" y="-11" width="64" height="22" rx="4.5" fill="none" stroke="${lt}" stroke-width="1" opacity=".7"/>`;
      for (let x = -24; x <= 24; x += 8) s += `<path d="M${x} -10 V10" stroke="${dk}" stroke-width=".8" opacity=".35"/>`;
      return s + `<path d="M28 -15 V15" stroke="${dk}" stroke-width="2" opacity=".35"/>`;
    }
  },
  flag: {
    label: 'Stegulet', colors: KIT_ORDER, box: () => [-5, -40, 20, 44],
    draw(it) {
      const c = col(it);
      return `<ellipse cx="3" cy="1" rx="5" ry="2" fill="${SH}"/><rect x="-1" y="-38" width="2" height="38" fill="#f1f1f1"/><path d="M1 -38 L15 -33 L1 -27Z" fill="${c}"/>`;
    }
  }
};
TP.ITEMS = ITEMS;

/* ---------- materiale din paletă ---------- */
TP.TRAY = [
  { group: 'Jucători', entries: [
    { label: 'Echipa A', t: 'player', p: { c: 'red' }, auto: true },
    { label: 'Echipa B', t: 'player', p: { c: 'blue' }, auto: true },
    { label: 'Portar', t: 'player', p: { c: 'yellow', n: '1' } },
    { label: 'Joker', t: 'player', p: { c: 'purple', n: 'J' } },
    { label: 'Antrenor', t: 'player', p: { c: 'black', n: 'A' } },
    { label: 'Minge', t: 'ball', p: {} },
    { label: 'Mingi', t: 'balls', p: {} }
  ] },
  { group: 'Materiale', entries: [
    { label: 'Con', t: 'cone', p: { c: 'orange' } },
    { label: 'Copetă', t: 'disc', p: { c: 'yellow' } },
    { label: 'Jalon', t: 'pole', p: { c: 'yellow' } },
    { label: 'Cerc', t: 'hoop', p: { c: 'red' } },
    { label: 'Scăriță', t: 'ladder', p: { c: 'yellow', k: 6 } },
    { label: 'Gărduleț', t: 'hurdle', p: { c: 'orange' } },
    { label: 'Manechin', t: 'mannequin', p: { c: 'yellow' } },
    { label: 'Stegulet', t: 'flag', p: { c: 'red' } },
    { label: 'Bancă rebound', t: 'rebounder', p: { c: 'blue' } }
  ] },
  { group: 'Fitness', entries: [
    { label: 'TRX', t: 'trx', p: { c: 'yellow' } },
    { label: 'Saltea', t: 'mat', p: { c: 'blue' } }
  ] },
  { group: 'Porți', entries: [
    { label: 'Poartă', t: 'goal', p: { c: 'white' } },
    { label: 'Poartă mică', t: 'minigoal', p: { c: 'white' } }
  ] }
];

/* ---------- terenuri ---------- */
const PITCHES = {
  full: { label: 'Teren întreg', vb: [-35, -35, 1120, 750], tf: '' },
  fullv: { label: 'Teren vertical', vb: [-35, -35, 750, 1120], tf: 'translate(680 0) rotate(90)' },
  half: { label: 'Jumătate de teren', vb: [-35, -35, 750, 600], tf: 'matrix(0 -1 1 0 0 1050)' },
  third: { label: 'Treime / careu', vb: [-35, -35, 750, 420], tf: 'matrix(0 -1 1 0 0 1050)' },
  blank: { label: 'Suprafață liberă', vb: [0, 0, 600, 400], tf: null }
};
TP.PITCHES = PITCHES;
const FIELD_LINES = (() => {
  const L = 'rgba(255,255,255,.9)';
  return `<g fill="none" stroke="${L}" stroke-width="2.6">` +
    `<rect x="0" y="0" width="1050" height="680"/><path d="M525 0V680"/><circle cx="525" cy="340" r="91.5"/>` +
    `<rect x="0" y="138.4" width="165" height="403.2"/><rect x="885" y="138.4" width="165" height="403.2"/>` +
    `<rect x="0" y="248.4" width="55" height="183.2"/><rect x="995" y="248.4" width="55" height="183.2"/>` +
    `<path d="M165 266.88A91.5 91.5 0 0 1 165 413.12M885 266.88A91.5 91.5 0 0 0 885 413.12"/>` +
    `<path d="M0 10A10 10 0 0 0 10 0M1040 0A10 10 0 0 0 1050 10M1050 670A10 10 0 0 0 1040 680M10 680A10 10 0 0 0 0 670"/>` +
    `</g><g fill="${L}"><circle cx="525" cy="340" r="3.2"/><circle cx="110" cy="340" r="3.2"/><circle cx="940" cy="340" r="3.2"/></g>` +
    `<g fill="rgba(255,255,255,.16)" stroke="#fff" stroke-width="2.6"><rect x="-17" y="303.4" width="17" height="73.2"/><rect x="1050" y="303.4" width="17" height="73.2"/></g>`;
})();
function pitchSVG(key) {
  const P = PITCHES[key] || PITCHES.full, [vx, vy, vw, vh] = P.vb;
  let s = `<rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="#2c8a4d"/>`;
  if (P.tf === null) {
    for (let i = 1; i * 60 < vw; i += 2) s += `<rect x="${vx + i * 60}" y="${vy}" width="60" height="${vh}" fill="#31955a"/>`;
    return s;
  }
  let g = '';
  for (let i = 1; i < 16; i += 2) g += `<rect x="${-50 + i * 75}" y="-80" width="75" height="840" fill="#31955a"/>`;
  return s + `<g transform="${P.tf}">${g}${FIELD_LINES}</g>`;
}

/* ---------- desene: geometrie ---------- */
const STROKE = 3.4, HEAD = 15;
const isZone = d => d.t === 'zone' || d.t === 'ellipse';
const isLine = d => ['pass', 'run', 'dribble', 'line'].includes(d.t);
function qPt(a, q, b, t) { const u = 1 - t; return [u * u * a[0] + 2 * u * t * q[0] + t * t * b[0], u * u * a[1] + 2 * u * t * q[1] + t * t * b[1]]; }
function sampleCurve(d, n = 48) { const [a, b] = d.p, q = d.q || mid(a, b); const out = []; for (let i = 0; i <= n; i++) out.push(qPt(a, q, b, i / n)); return out; }
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function trimEnd(pts, len) {
  const out = pts.slice(); let rem = len;
  while (out.length > 1) {
    const a = out[out.length - 2], b = out[out.length - 1], l = dist(a, b);
    if (l >= rem) { const k = (l - rem) / l; out[out.length - 1] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; return out; }
    rem -= l; out.pop();
  }
  return out;
}
function wavy(pts, amp = 5, wl = 18) {
  if (pts.length < 2) return pts;
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]));
  const total = cum[cum.length - 1], out = []; let j = 0;
  if (total < 6) return pts;
  const straight = Math.min(10, total * 0.2);
  for (let s = 0; s <= total - straight; s += 2.5) {
    while (j < pts.length - 2 && cum[j + 1] < s) j++;
    const a = pts[j], b = pts[j + 1], seg = (cum[j + 1] - cum[j]) || 1, k = (s - cum[j]) / seg;
    const x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k, tx = (b[0] - a[0]) / seg, ty = (b[1] - a[1]) / seg;
    const env = Math.min(1, s / 8, (total - straight - s) / 8 + 0.3);
    const o = amp * Math.sin(2 * Math.PI * s / wl) * Math.max(0, env);
    out.push([x - ty * o, y + tx * o]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}
const poly = pts => 'M' + pts.map(p => r1(p[0]) + ' ' + r1(p[1])).join('L');
function smoothPath(pts) {
  if (pts.length < 3) return poly(pts);
  let s = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) { const m = mid(pts[i], pts[i + 1]); s += `Q${r1(pts[i][0])} ${r1(pts[i][1])} ${r1(m[0])} ${r1(m[1])}`; }
  const l = pts[pts.length - 1]; return s + `L${r1(l[0])} ${r1(l[1])}`;
}
function headPath(tip, from, size = HEAD) {
  const dx = tip[0] - from[0], dy = tip[1] - from[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, w = size * 0.48;
  const bx = tip[0] - ux * size, by = tip[1] - uy * size;
  return `M${r1(tip[0])} ${r1(tip[1])}L${r1(bx - uy * w)} ${r1(by + ux * w)}L${r1(bx + uy * w)} ${r1(by - ux * w)}Z`;
}
function drawBox(d) {
  if (d.t === 'text') { const fs = d.fs || 24, w = Math.max(20, (d.txt || '').length * fs * 0.56); return [d.p[0][0] - 4, d.p[0][1] - fs, w + 8, fs * 1.3]; }
  const pts = isLine(d) ? sampleCurve(d, 16) : d.p;
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x = Math.min(...xs), y = Math.min(...ys); return [x - 6, y - 6, Math.max(...xs) - x + 12, Math.max(...ys) - y + 12];
}
function drawSVG(d, hit) {
  const c = d.c || '#fff', id = hit ? ` data-id="${d.id}" class="dw"` : '';
  let s = '', h = '';
  if (isZone(d)) {
    const [a, b] = d.p, x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), w = Math.abs(a[0] - b[0]), hh = Math.abs(a[1] - b[1]);
    const st = `fill="${c}" fill-opacity=".2" stroke="${c}" stroke-width="2.6" stroke-dasharray="9 6"`;
    s = d.t === 'zone' ? `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(hh)}" rx="6" ${st}/>` : `<ellipse cx="${r1(x + w / 2)}" cy="${r1(y + hh / 2)}" rx="${r1(w / 2)}" ry="${r1(hh / 2)}" ${st}/>`;
  } else if (d.t === 'text') {
    const fs = d.fs || 24;
    s = `<text x="${r1(d.p[0][0])}" y="${r1(d.p[0][1])}" font-size="${fs}" font-weight="800" fill="${c}" stroke="rgba(0,0,0,.6)" stroke-width="4" paint-order="stroke" stroke-linejoin="round" ${FONT}>${esc(d.txt)}</text>`;
    if (hit) { const b = drawBox(d); h = `<rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" fill="#000" fill-opacity="0"/>`; }
  } else if (d.t === 'pen') {
    const p = smoothPath(d.p);
    s = `<path d="${p}" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="${STROKE + 2.4}" stroke-linecap="round" stroke-linejoin="round"/><path d="${p}" fill="none" stroke="${c}" stroke-width="${STROKE}" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (hit) h = `<path d="${p}" fill="none" stroke="#000" stroke-opacity="0" stroke-width="22" stroke-linecap="round"/>`;
  } else if (isLine(d)) {
    let pts = sampleCurve(d);
    const head = d.t !== 'line';
    const tip = pts[pts.length - 1], back = trimEnd(pts, HEAD * 0.9);
    let body = head ? back : pts;
    if (d.t === 'dribble') body = wavy(body);
    const pd = poly(body);
    const dash = d.t === 'run' ? ' stroke-dasharray="11 8"' : '';
    s = `<path d="${pd}" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="${STROKE + 2.4}" stroke-linecap="round" stroke-linejoin="round"${dash}/>` +
      `<path d="${pd}" fill="none" stroke="${c}" stroke-width="${STROKE}" stroke-linecap="${dash ? 'butt' : 'round'}" stroke-linejoin="round"${dash}/>`;
    if (head) { const from = trimEnd(pts, HEAD * 1.2); const hp = headPath(tip, from[from.length - 1]); s += `<path d="${hp}" fill="${c}" stroke="rgba(0,0,0,.35)" stroke-width="1.2" stroke-linejoin="round"/>`; }
    if (hit) h = `<path d="${poly(pts)}" fill="none" stroke="#000" stroke-opacity="0" stroke-width="24" stroke-linecap="round"/>`;
  }
  return `<g${id}>${s}${h}</g>`;
}
function itemSVG(it, hit) {
  const def = ITEMS[it.t]; if (!def) return '';
  const s = it.s || 1, tr = def.selfRot ? `translate(${r1(it.x)} ${r1(it.y)}) scale(${s})` : `translate(${r1(it.x)} ${r1(it.y)}) rotate(${it.r || 0}) scale(${s})`;
  return `<g transform="${tr}"${hit ? ` data-id="${it.id}" class="it"` : ''}>${def.draw(it)}</g>`;
}
function layersSVG(f, hit) {
  return `<g>${f.draws.filter(isZone).map(d => drawSVG(d, hit)).join('')}</g>` +
    `<g>${f.items.map(i => itemSVG(i, hit)).join('')}</g>` +
    `<g>${f.draws.filter(d => !isZone(d)).map(d => drawSVG(d, hit)).join('')}</g>`;
}

/* ---------- model ---------- */
function blank(pitch) { return { v: 2, pitch: pitch || 'full', frames: [{ items: [], draws: [] }] }; }
function normalize(d) {
  if (!d || !Array.isArray(d.frames) || !d.frames.length) return blank(d && d.pitch);
  d.frames.forEach(f => { f.items = Array.isArray(f.items) ? f.items : []; f.draws = Array.isArray(f.draws) ? f.draws : []; });
  if (!PITCHES[d.pitch]) d.pitch = 'full';
  return d;
}
TP.blankDiagram = blank;
TP.hasContent = d => !!(d && d.frames && d.frames.some(f => f.items.length || f.draws.length));
TP.renderSVG = function (d, fi = 0, opts = {}) {
  d = normalize(clone(d || blank()));
  const f = d.frames[Math.min(fi, d.frames.length - 1)], P = PITCHES[d.pitch];
  const vb = d.pitch === 'blank' && opts.fit !== false ? fitBox(d, P.vb) : P.vb;
  const size = opts.w ? ` width="${opts.w}" height="${Math.round(opts.w * vb[3] / vb[2])}"` : '';
  const cid = 'tpc' + uid(), [cx, cy, cw, ch] = P.vb;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.map(r1).join(' ')}"${size} class="${opts.cls || ''}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Diagramă exercițiu"><defs><clipPath id="${cid}"><rect x="${cx}" y="${cy}" width="${cw}" height="${ch}"/></clipPath></defs><g clip-path="url(#${cid})">${pitchSVG(d.pitch)}${layersSVG(f, false)}</g></svg>`;
};
function fitBox(d, vb) {
  const xs = [], ys = [];
  d.frames.forEach(f => {
    f.items.forEach(i => { const b = ITEMS[i.t] ? ITEMS[i.t].box(i) : [-15, -15, 30, 30], k = i.s || 1, rr = Math.max(Math.abs(b[0]), Math.abs(b[1]), b[0] + b[2], b[1] + b[3]) * k; xs.push(i.x - rr, i.x + rr); ys.push(i.y - rr, i.y + rr); });
    f.draws.forEach(x => { const b = drawBox(x); xs.push(b[0], b[0] + b[2]); ys.push(b[1], b[1] + b[3]); });
  });
  if (!xs.length) return vb;
  let x0 = Math.min(...xs) - 26, x1 = Math.max(...xs) + 26, y0 = Math.min(...ys) - 26, y1 = Math.max(...ys) + 26;
  let w = x1 - x0, h = y1 - y0;
  if (w / h < 1.5) { const nw = h * 1.5; x0 -= (nw - w) / 2; w = nw; } else { const nh = w / 1.5; y0 -= (nh - h) / 2; h = nh; }
  if (w > vb[2] || h > vb[3]) return vb;
  x0 = Math.max(vb[0], Math.min(vb[0] + vb[2] - w, x0)); y0 = Math.max(vb[1], Math.min(vb[1] + vb[3] - h, y0));
  return [x0, y0, w, h];
}
TP.itemIcon = function (t, p) {
  const it = Object.assign({ t, x: 0, y: 0, r: 0, s: 1 }, p || {}), pad = 3;
  if (t === 'ladder') it.k = 4;
  const bb = ITEMS[t].box(it);
  return `<svg viewBox="${bb[0] - pad} ${bb[1] - pad} ${bb[2] + pad * 2} ${bb[3] + pad * 2}" aria-hidden="true">${itemSVG(it)}</svg>`;
};

/* ---------- exportul pozei ---------- */
TP.exportPNG = async function (d, fi, title) {
  const W = 1600, nd = normalize(clone(d)), vb = nd.pitch === 'blank' ? fitBox(nd, PITCHES.blank.vb) : PITCHES[nd.pitch].vb, H = Math.round(W * vb[3] / vb[2]), bar = 72;
  const svg = TP.renderSVG(d, fi, { w: W });
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await img.decode();
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H + bar;
  const g = cv.getContext('2d');
  g.fillStyle = '#0d1a15'; g.fillRect(0, 0, W, H + bar);
  g.drawImage(img, 0, 0, W, H);
  g.fillStyle = '#ffffff'; g.font = '800 30px Inter,Segoe UI,Roboto,Arial,sans-serif'; g.textBaseline = 'middle';
  g.fillText(title || 'Exercițiu', 28, H + bar / 2);
  g.fillStyle = '#3ddc84'; g.font = '700 20px Inter,Segoe UI,Roboto,Arial,sans-serif'; g.textAlign = 'right';
  g.fillText('Training Planner', W - 28, H + bar / 2);
  const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
  const name = (title || 'exercitiu').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.png';
  const file = new File([blob], name, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia('(pointer:coarse)').matches) {
    try { await navigator.share({ files: [file], title: title || 'Exercițiu' }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
};

/* ---------- exemple pentru biblioteca inițială ---------- */
function P(x, y, c, n) { return { id: uid(), t: 'player', x, y, r: 0, s: 1, c, n: String(n) }; }
function I(t, x, y, p) { return Object.assign({ id: uid(), t, x, y, r: 0, s: 1 }, p || {}); }
function L(t, a, b, c, q) { return { id: uid(), t, c: c || '#ffffff', p: [a, b], q: q || mid(a, b) }; }
function scaleDiag(d, k) {
  d.frames.forEach(f => { f.items.forEach(i => { i.x = r1(i.x * k); i.y = r1(i.y * k); }); f.draws.forEach(x => { x.p = x.p.map(p => [r1(p[0] * k), r1(p[1] * k)]); if (x.q) x.q = [r1(x.q[0] * k), r1(x.q[1] * k)]; if (x.fs) x.fs = Math.round(x.fs * 0.85); }); });
  return d;
}
const SEEDS = {
  'Pase în triunghi': () => ({ v: 2, pitch: 'blank', frames: [{
    items: [I('disc', 450, 140, { c: 'yellow' }), I('disc', 270, 450, { c: 'yellow' }), I('disc', 630, 450, { c: 'yellow' }),
      P(450, 110, 'red', 1), P(450, 168, 'red', 2), P(240, 470, 'red', 3), P(660, 470, 'red', 4), I('balls', 420, 80)],
    draws: [L('pass', [440, 175], [285, 430], '#ffffff'), L('run', [452, 180], [610, 430], '#ffd21f', [560, 260]), L('pass', [290, 455], [610, 455], '#ffffff'),
      { id: uid(), t: 'text', c: '#ffffff', p: [[660, 250]], txt: 'Pasă și urmează', fs: 22 }]
  }] }),
  'Posesie 5v2': () => ({ v: 2, pitch: 'blank', frames: [{
    items: [I('cone', 250, 135), I('cone', 650, 135), I('cone', 250, 495), I('cone', 650, 495),
      P(250, 300, 'red', 1), P(450, 140, 'red', 2), P(650, 300, 'red', 3), P(330, 480, 'red', 4), P(570, 480, 'red', 5),
      P(420, 300, 'blue', 6), P(500, 360, 'blue', 7), I('ball', 272, 312)],
    draws: [{ id: uid(), t: 'zone', c: '#ffffff', p: [[250, 120], [650, 480]] }, L('pass', [268, 290], [430, 155], '#ffffff', [320, 190]),
      L('run', [420, 285], [270, 300], '#ff4d4d'), L('run', [505, 345], [455, 170], '#ff4d4d')]
  }] }),
  'Coordonare cu jaloane': () => ({ v: 2, pitch: 'blank', frames: [{
    items: [I('ladder', 250, 300, { c: 'yellow', k: 6 }), I('hoop', 420, 230, { c: 'red' }), I('hoop', 470, 300, { c: 'blue' }), I('hoop', 420, 370, { c: 'red' }),
      I('pole', 560, 300, { c: 'yellow' }), I('pole', 620, 300, { c: 'yellow' }), I('pole', 680, 300, { c: 'yellow' }), I('pole', 740, 300, { c: 'yellow' }),
      I('disc', 820, 300, { c: 'orange' }), P(110, 300, 'red', 7), I('cone', 140, 250, { c: 'orange' }), I('cone', 140, 350, { c: 'orange' })],
    draws: [L('run', [130, 300], [190, 300], '#ffffff'), { id: uid(), t: 'pen', c: '#ffd21f', p: [[530, 300], [560, 280], [590, 320], [620, 280], [650, 320], [680, 280], [710, 320], [740, 280], [770, 300], [805, 300]] },
      { id: uid(), t: 'text', c: '#ffffff', p: [[170, 210]], txt: 'Frecvență', fs: 22 }, { id: uid(), t: 'text', c: '#ffffff', p: [[585, 230]], txt: 'Slalom', fs: 22 }]
  }] })
};

TP.seeds = {};
Object.keys(SEEDS).forEach(k => { TP.seeds[k] = () => scaleDiag(SEEDS[k](), 2 / 3); });

/* =====================================================================
   TABLA INTERACTIVĂ
   ===================================================================== */
const TOOL_HINT = {
  move: 'Atinge un element ca să-l selectezi, apoi trage-l. ↻ rotește, ⤡ mărește.',
  pass: 'Pasă: trage de la jucător spre destinație. Punctul din mijloc curbează săgeata.',
  run: 'Alergare fără minge: trage traseul. Punctul din mijloc curbează săgeata.',
  dribble: 'Conducere cu mingea: trage traseul. Punctul din mijloc îl curbează.',
  line: 'Linie: trage între două puncte.',
  pen: 'Creion: desenează liber.',
  zone: 'Zonă: trage pe diagonală.',
  ellipse: 'Zonă ovală: trage pe diagonală.',
  text: 'Text: atinge locul unde vrei să scrii.',
  erase: 'Radieră: atinge sau trage peste elementele de șters.',
  stamp: ''
};
const Board = TP.Board = {
  d: null, fi: 0, tool: 'move', stamp: null, color: '#ffffff', sel: null, drag: null,
  undoS: [], redoS: [], exId: null, name: '', dirty: false, playing: false, hooks: {},

  init(hooks) {
    this.hooks = hooks || {};
    this.svg = document.getElementById('bdSvg');
    const saved = (() => { try { return JSON.parse(localStorage.getItem('ftp_board') || 'null'); } catch { return null; } })();
    const phone = matchMedia('(max-width: 900px) and (orientation: portrait)').matches;
    this.d = normalize(saved && saved.d ? saved.d : blank(phone ? 'fullv' : 'full'));
    this.exId = saved ? saved.exId || null : null; this.name = saved ? saved.name || '' : ''; this.dirty = !!(saved && saved.dirty);
    this.buildTools(); this.buildTray(); this.bind();
    document.getElementById('bdPitch').innerHTML = Object.entries(PITCHES).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('');
    this.renderAll();
  },
  frame() { return this.d.frames[this.fi]; },
  persist() { try { localStorage.setItem('ftp_board', JSON.stringify({ d: this.d, exId: this.exId, name: this.name, dirty: this.dirty })); } catch { } },
  snap() { return JSON.stringify({ d: this.d, fi: this.fi }); },
  commit(snap) { this.undoS.push(snap || this.snap()); if (this.undoS.length > 80) this.undoS.shift(); this.redoS = []; this.dirty = true; },
  undo() { if (!this.undoS.length) return; this.redoS.push(this.snap()); const s = JSON.parse(this.undoS.pop()); this.d = s.d; this.fi = Math.min(s.fi, this.d.frames.length - 1); this.sel = null; this.dirty = true; this.renderAll(); },
  redo() { if (!this.redoS.length) return; this.undoS.push(this.snap()); const s = JSON.parse(this.redoS.pop()); this.d = s.d; this.fi = Math.min(s.fi, this.d.frames.length - 1); this.sel = null; this.dirty = true; this.renderAll(); },

  /* --- încărcare / salvare --- */
  load(diagram, exId, name) {
    this.d = normalize(clone(diagram || blank())); this.fi = 0; this.exId = exId || null; this.name = name || '';
    this.undoS = []; this.redoS = []; this.sel = null; this.dirty = false; this.setTool('move'); this.renderAll();
  },
  reset() { const phone = matchMedia('(max-width: 900px) and (orientation: portrait)').matches; let p = this.d.pitch; if (phone && p === 'full') p = 'fullv'; this.load(blank(p), null, ''); },
  markSaved(exId, name) { this.exId = exId; this.name = name; this.dirty = false; this.renderAll(); },

  /* --- unelte --- */
  buildTools() {
    const ic = {
      move: '<path d="M6 3l13 7-5.5 1.6L11 17z"/>',
      pass: '<path d="M4 20L17.5 6.5"/><path d="M10 5.5h8.5V14" />',
      run: '<path d="M4 20l2.4-2.4M9 15l2.4-2.4M14 10l3.5-3.5" /><path d="M10 5.5h8.5V14"/>',
      dribble: '<path d="M3 18c1.6-3.2 3.4 1.2 5-2s3.4 1.2 5-2 2.6-1.4 4-3.4"/><path d="M13 6.5h6.5V13"/>',
      line: '<path d="M4 20L20 4"/>',
      pen: '<path d="M4 20l1-4.5L16 4.5l3.5 3.5-11 11z"/><path d="M13.5 7l3.5 3.5"/>',
      zone: '<rect x="3.5" y="5.5" width="17" height="13" rx="2" stroke-dasharray="3 2.5"/>',
      ellipse: '<ellipse cx="12" cy="12" rx="9" ry="6.5" stroke-dasharray="3 2.5"/>',
      text: '<path d="M5 6h14M12 6v13M9 19h6"/>',
      erase: '<path d="M8 20h12M4.5 15.5l9-9 6 6-7.5 7.5H8z"/><path d="M9 11l6 6"/>'
    };
    const names = { move: 'Mută', pass: 'Pasă', run: 'Alergare', dribble: 'Conducere', line: 'Linie', pen: 'Creion', zone: 'Zonă', ellipse: 'Oval', text: 'Text', erase: 'Radieră' };
    document.getElementById('bdToolBtns').innerHTML = Object.keys(ic).map(k => `<button type="button" class="tool" data-tool="${k}" title="${names[k]}"><svg viewBox="0 0 24 24">${ic[k]}</svg><span>${names[k]}</span></button>`).join('');
    document.getElementById('bdColors').innerHTML = DRAW_COLORS.map(c => `<button type="button" class="dot" data-color="${c}" style="--c:${c}" title="Culoare"></button>`).join('');
  },
  buildTray() {
    document.getElementById('bdTray').innerHTML = TP.TRAY.map((g, gi) => `<div class="tray-group"><div class="tray-title">${g.group}</div><div class="tray-grid">` +
      g.entries.map((e, i) => `<button type="button" class="tray-item" data-g="${gi}" data-i="${i}" title="${e.label}">${TP.itemIcon(e.t, e.p)}<span>${e.label}</span></button>`).join('') + `</div></div>`).join('');
  },
  setTool(t, stampEntry) {
    this.tool = t; this.stamp = t === 'stamp' ? stampEntry : null;
    if (t !== 'move' && t !== 'stamp') { const s = this.selObj(); if (s && !s.isDraw) this.sel = null; }
    document.querySelectorAll('#bdToolBtns .tool').forEach(b => b.classList.toggle('on', b.dataset.tool === t));
    document.querySelectorAll('#bdTray .tray-item').forEach(b => b.classList.toggle('on', !!(this.stamp && b.dataset.g == this.stamp.gi && b.dataset.i == this.stamp.i)));
    this.svg.dataset.tool = t;
    this.renderHint(); this.render();
  },
  renderHint() {
    const h = document.getElementById('bdHint');
    if (this.tool === 'stamp' && this.stamp) h.innerHTML = `Atinge terenul ca să așezi <b>${this.stamp.e.label}</b> (de câte ori vrei). <button type="button" class="link" data-act="stopStamp">Gata</button>`;
    else h.textContent = TOOL_HINT[this.tool] || '';
  },

  /* --- selecție --- */
  selObj() {
    if (!this.sel) return null; const f = this.frame();
    const it = f.items.find(x => x.id === this.sel); if (it) return { o: it, isDraw: false };
    const d = f.draws.find(x => x.id === this.sel); if (d) return { o: d, isDraw: true };
    return null;
  },
  remove(id) { const f = this.frame(); f.items = f.items.filter(x => x.id !== id); f.draws = f.draws.filter(x => x.id !== id); if (this.sel === id) this.sel = null; },

  /* --- randare --- */
  renderAll() {
    const P = PITCHES[this.d.pitch];
    this.svg.setAttribute('viewBox', P.vb.join(' '));
    const cr = document.getElementById('bdClipRect'); ['x', 'y', 'width', 'height'].forEach((a, i) => cr.setAttribute(a, P.vb[i]));
    document.getElementById('bdPitchLayer').innerHTML = pitchSVG(this.d.pitch);
    document.getElementById('bdPitch').value = this.d.pitch;
    document.querySelectorAll('#bdColors .dot').forEach(b => b.classList.toggle('on', b.dataset.color === this.color));
    this.render(); this.renderFrames(); this.renderMeta();
  },
  render() {
    if (!this.svg) return;
    document.getElementById('bdLayers').innerHTML = layersSVG(this.frame(), true);
    document.getElementById('bdOverlay').innerHTML = this.overlaySVG();
    this.renderSel(); this.persist();
    document.getElementById('bdUndo').disabled = !this.undoS.length;
    document.getElementById('bdRedo').disabled = !this.redoS.length;
    const empty = !this.frame().items.length && !this.frame().draws.length && this.d.frames.length === 1;
    document.getElementById('bdEmpty').hidden = !empty;
  },
  renderMeta() {
    const n = document.getElementById('bdName');
    if (document.activeElement !== n) n.value = this.name;
    document.getElementById('bdState').textContent = this.exId ? (this.dirty ? 'Modificări nesalvate' : 'Salvat în bibliotecă') : (this.dirty ? 'Nesalvat' : 'Tablă nouă');
    document.getElementById('bdState').className = 'bd-state' + (this.dirty ? ' warn' : '');
  },
  renderFrames() {
    const fr = this.d.frames.map((f, i) => `<button type="button" class="fr${i === this.fi ? ' on' : ''}" data-frame="${i}">${i + 1}</button>`).join('');
    document.getElementById('bdFrames').innerHTML = fr + `<button type="button" class="fr add" data-act="addFrame" title="Cadru nou (copiază pozițiile)">+</button>` +
      (this.d.frames.length > 1 ? `<button type="button" class="fr del" data-act="delFrame" title="Șterge cadrul curent">−</button><button type="button" class="fr play" data-act="play" title="Rulează cadrele">▶</button>` : '');
  },
  overlaySVG() {
    const s = this.selObj(); if (!s) return '';
    if (!s.isDraw) {
      const it = s.o, def = ITEMS[it.t], b = def.box(it), sc = it.s || 1, k = 1 / sc;
      const tr = def.selfRot ? `translate(${it.x} ${it.y}) scale(${sc})` : `translate(${it.x} ${it.y}) rotate(${it.r || 0}) scale(${sc})`;
      const hx = b[0] + b[2] / 2, hy = b[1] - 20 * k, ex = b[0] + b[2], ey = b[1] + b[3];
      return `<g transform="${tr}"><rect x="${b[0] - 3 * k}" y="${b[1] - 3 * k}" width="${b[2] + 6 * k}" height="${b[3] + 6 * k}" rx="${4 * k}" fill="none" stroke="#3ddc84" stroke-width="1.8" vector-effect="non-scaling-stroke" stroke-dasharray="6 4"/>` +
        `<line x1="${hx}" y1="${b[1] - 3 * k}" x2="${hx}" y2="${hy}" stroke="#3ddc84" stroke-width="1.6" vector-effect="non-scaling-stroke"/>` +
        `<g data-h="rot" transform="translate(${hx} ${hy}) scale(${k})" class="hdl"><circle r="11" fill="#0d1a15" stroke="#3ddc84" stroke-width="2"/><path d="M-4.5 1.5a4.8 4.8 0 1 0 1.4-4.9M-3.6 -6.2v3.2h3.2" fill="none" stroke="#3ddc84" stroke-width="1.8" stroke-linecap="round"/></g>` +
        `<g data-h="scale" transform="translate(${ex + 3 * k} ${ey + 3 * k}) scale(${k})" class="hdl"><circle r="11" fill="#0d1a15" stroke="#3ddc84" stroke-width="2"/><path d="M-4 -4L4 4M4 -1V4H-1M-4 1V-4H1" fill="none" stroke="#3ddc84" stroke-width="1.8" stroke-linecap="round"/></g></g>`;
    }
    const d = s.o; let o = '';
    const dot = (p, h, dia) => `<g data-h="${h}" class="hdl" transform="translate(${r1(p[0])} ${r1(p[1])})">${dia ? '<rect x="-8" y="-8" width="16" height="16" rx="3" transform="rotate(45)" fill="#3ddc84" stroke="#0d1a15" stroke-width="2.5"/>' : '<circle r="9" fill="#0d1a15" stroke="#3ddc84" stroke-width="3"/>'}<circle r="20" fill="#000" fill-opacity="0"/></g>`;
    if (isLine(d)) { const q = d.q || mid(d.p[0], d.p[1]); o = `<path d="M${d.p[0][0]} ${d.p[0][1]}L${q[0]} ${q[1]}L${d.p[1][0]} ${d.p[1][1]}" fill="none" stroke="#3ddc84" stroke-width="1.2" stroke-dasharray="4 4" opacity=".7"/>` + dot(d.p[0], 'p0') + dot(d.p[1], 'p1') + dot(qPt(d.p[0], q, d.p[1], 0.5), 'q', true); }
    else if (isZone(d)) o = dot(d.p[0], 'p0') + dot(d.p[1], 'p1');
    else { const b = drawBox(d); o = `<rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" rx="5" fill="none" stroke="#3ddc84" stroke-width="1.8" stroke-dasharray="6 4"/>`; }
    return o;
  },
  renderSel() {
    const bar = document.getElementById('bdSel'), s = this.selObj();
    if (!s || this.playing) { bar.hidden = true; bar.innerHTML = ''; return; }
    let h = '';
    if (!s.isDraw) {
      const it = s.o, def = ITEMS[it.t];
      h += `<span class="sel-name">${def.label}</span>`;
      if (def.colors) h += `<span class="sel-colors">${def.colors.map(c => `<button type="button" class="dot sm${it.c === c ? ' on' : ''}" data-icolor="${c}" style="--c:${PAL[c]}"></button>`).join('')}</span>`;
      if (def.numbered) h += `<input class="sel-num" id="bdNum" value="${esc(it.n ?? '')}" maxlength="3" aria-label="Număr / literă">`;
      if (def.rungs) h += `<span class="sel-grp"><button type="button" data-act="rungs-">−</button><small>${it.k || 6} trepte</small><button type="button" data-act="rungs+">+</button></span>`;
      h += `<span class="sel-grp"><button type="button" data-act="rotL" title="Rotește stânga">↺</button><button type="button" data-act="rotR" title="Rotește dreapta">↻</button></span>`;
      h += `<span class="sel-grp"><button type="button" data-act="smaller" title="Mai mic">−</button><small>${Math.round((it.s || 1) * 100)}%</small><button type="button" data-act="bigger" title="Mai mare">+</button></span>`;
    } else {
      const d = s.o;
      h += `<span class="sel-colors">${DRAW_COLORS.map(c => `<button type="button" class="dot sm${d.c === c ? ' on' : ''}" data-dcolor="${c}" style="--c:${c}"></button>`).join('')}</span>`;
      if (isLine(d)) h += `<span class="sel-grp"><button type="button" data-act="cycleLine" title="Schimbă tipul">${{ pass: 'Pasă', run: 'Alergare', dribble: 'Conducere', line: 'Linie' }[d.t]} ⇄</button><button type="button" data-act="flip" title="Inversează sensul">⇆</button><button type="button" data-act="straight" title="Îndreaptă">Drept</button></span>`;
      if (d.t === 'text') h += `<span class="sel-grp"><button type="button" data-act="editText">Editează</button><button type="button" data-act="txt-">A−</button><button type="button" data-act="txt+">A+</button></span>`;
    }
    h += `<span class="sel-grp"><button type="button" data-act="dup" title="Duplică">⧉</button><button type="button" data-act="del" class="del" title="Șterge">🗑</button></span>`;
    bar.innerHTML = h; bar.hidden = false;
    const num = document.getElementById('bdNum');
    if (num) num.addEventListener('input', () => { if (!num._snap) { num._snap = true; this.commit(); } s.o.n = num.value.trim(); document.getElementById('bdLayers').innerHTML = layersSVG(this.frame(), true); this.persist(); this.renderMeta(); });
  },

  /* --- coordonate --- */
  pt(e) {
    const m = this.svg.getScreenCTM().inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    const [vx, vy, vw, vh] = PITCHES[this.d.pitch].vb;
    return [r1(Math.max(vx + 2, Math.min(vx + vw - 2, p.x))), r1(Math.max(vy + 2, Math.min(vy + vh - 2, p.y)))];
  },
  nextNumber(c) {
    const used = new Set(this.frame().items.filter(i => i.t === 'player' && i.c === c).map(i => String(i.n)));
    for (let n = 2; n < 100; n++) if (!used.has(String(n))) return String(n);
    return '';
  },
  addItem(entry, at) {
    const it = Object.assign({ id: uid(), t: entry.t, x: at[0], y: at[1], r: 0, s: 1 }, clone(entry.p));
    if (entry.auto) it.n = this.nextNumber(it.c);
    this.frame().items.push(it); return it;
  },

  /* --- evenimente --- */
  bind() {
    const svg = this.svg;
    document.querySelector('.mtabs').addEventListener('click', e => {
      const b = e.target.closest('[data-mtab]'); if (!b) return;
      document.getElementById('bdBoardWrap').classList.toggle('show-tray', b.dataset.mtab === 'tray');
      document.querySelectorAll('.mtabs button').forEach(x => x.classList.toggle('on', x === b));
    });
    svg.addEventListener('pointerdown', e => this.down(e));
    svg.addEventListener('pointermove', e => this.move(e));
    svg.addEventListener('pointerup', e => this.up(e));
    svg.addEventListener('pointercancel', e => this.up(e));
    svg.addEventListener('dblclick', e => { const g = e.target.closest('[data-id]'); if (!g) return; const s = this.selObj(); if (s && s.isDraw && s.o.t === 'text') this.editText(s.o); });
    document.getElementById('bdToolBtns').addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if (b) this.setTool(b.dataset.tool); });
    document.getElementById('bdColors').addEventListener('click', e => {
      const b = e.target.closest('[data-color]'); if (!b) return; this.color = b.dataset.color;
      document.querySelectorAll('#bdColors .dot').forEach(x => x.classList.toggle('on', x === b));
      const s = this.selObj(); if (s && s.isDraw) { this.commit(); s.o.c = this.color; this.render(); }
      if (this.tool === 'move' || this.tool === 'stamp' || this.tool === 'erase') this.setTool('pass');
    });
    document.getElementById('bdTray').addEventListener('click', e => {
      const b = e.target.closest('.tray-item'); if (!b) return;
      const gi = +b.dataset.g, i = +b.dataset.i, entry = TP.TRAY[gi].entries[i];
      if (this.stamp && this.stamp.gi === gi && this.stamp.i === i) { this.setTool('move'); return; }
      this.sel = null; this.setTool('stamp', { gi, i, e: entry });
      if (matchMedia('(max-width: 900px)').matches) document.querySelector('.stage').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    document.getElementById('bdPitch').addEventListener('change', e => { this.commit(); this.d.pitch = e.target.value; this.clampAll(); this.renderAll(); });
    document.getElementById('bdUndo').addEventListener('click', () => this.undo());
    document.getElementById('bdRedo').addEventListener('click', () => this.redo());
    document.getElementById('bdName').addEventListener('input', e => { this.name = e.target.value; this.dirty = true; this.persist(); this.renderMeta(); });
    document.getElementById('bdPng').addEventListener('click', () => TP.exportPNG(this.d, this.fi, this.name || 'Exercițiu').catch(() => alert('Nu am putut face poza.')));
    document.getElementById('bdBoardWrap').addEventListener('click', e => { const a = e.target.closest('[data-act]'); if (a) this.act(a.dataset.act); const f = e.target.closest('[data-frame]'); if (f) { this.fi = +f.dataset.frame; this.sel = null; this.renderAll(); } });
    document.getElementById('bdSel').addEventListener('click', e => {
      const s = this.selObj(); if (!s) return;
      const ic = e.target.closest('[data-icolor]'), dc = e.target.closest('[data-dcolor]');
      if (ic) { this.commit(); s.o.c = ic.dataset.icolor; this.render(); }
      if (dc) { this.commit(); s.o.c = dc.dataset.dcolor; this.color = dc.dataset.dcolor; this.renderAll(); }
    });
    document.addEventListener('keydown', e => {
      if (!document.getElementById('board').classList.contains('active')) return;
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.querySelector('dialog[open]')) return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? this.redo() : this.undo(); }
      else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); this.redo(); }
      else if ((e.ctrlKey || e.metaKey) && k === 'd') { e.preventDefault(); this.act('dup'); }
      else if ((k === 'delete' || k === 'backspace') && this.sel) { e.preventDefault(); this.act('del'); }
      else if (k === 'escape') { this.sel = null; this.setTool('move'); }
    });
  },
  down(e) {
    if (this.playing || (e.button && e.button > 0)) return;
    const pt = this.pt(e), hEl = e.target.closest('[data-h]'), g = e.target.closest('[data-id]');
    this.svg.setPointerCapture(e.pointerId);
    const snap = this.snap();
    const s = this.selObj();
    if (hEl && s) {
      const o = s.o;
      this.drag = { kind: 'handle', h: hEl.dataset.h, snap, orig: clone(o), start: pt, a0: Math.atan2(pt[1] - (o.y || 0), pt[0] - (o.x || 0)) * 180 / Math.PI, d0: Math.hypot(pt[0] - (o.x || 0), pt[1] - (o.y || 0)) || 1 };
      return;
    }
    if (this.tool === 'move') {
      if (g) { this.sel = g.dataset.id; const so = this.selObj(); this.drag = { kind: 'move', snap, start: pt, orig: clone(so.o) }; this.render(); }
      else { this.sel = null; this.render(); }
      return;
    }
    if (this.tool === 'erase') { this.drag = { kind: 'erase', snap, done: false }; if (g) { this.remove(g.dataset.id); this.drag.done = true; this.commit(snap); this.render(); } return; }
    if (this.tool === 'stamp' && this.stamp) {
      const it = this.addItem(this.stamp.e, pt); this.commit(snap); this.sel = it.id;
      this.drag = { kind: 'move', snap: null, start: pt, orig: clone(it) }; this.render(); return;
    }
    if (this.tool === 'text') { this.drag = null; this.editText(null, pt); return; }
    const d = { id: uid(), t: this.tool, c: this.color, p: this.tool === 'pen' ? [pt] : [pt, pt] };
    this.frame().draws.push(d); this.sel = null;
    this.drag = { kind: 'draw', snap, d, start: pt }; this.render();
  },
  move(e) {
    const dr = this.drag; if (!dr) return;
    const pt = this.pt(e);
    if (dr.kind === 'erase') {
      const el = document.elementFromPoint(e.clientX, e.clientY), g = el && el.closest && el.closest('#bdLayers [data-id]');
      if (g) { if (!dr.done) { this.commit(dr.snap); dr.done = true; } this.remove(g.dataset.id); this.render(); }
      return;
    }
    if (dr.snap && !dr.moved && dist(pt, dr.start) < 2.5) return;
    if (!dr.moved) { dr.moved = true; if (dr.snap && dr.kind !== 'draw') this.commit(dr.snap); }
    const s = this.selObj();
    if (dr.kind === 'move' && s) {
      const dx = pt[0] - dr.start[0], dy = pt[1] - dr.start[1], o = s.o, or = dr.orig;
      if (!s.isDraw) { o.x = r1(or.x + dx); o.y = r1(or.y + dy); }
      else { o.p = or.p.map(p => [r1(p[0] + dx), r1(p[1] + dy)]); if (or.q) o.q = [r1(or.q[0] + dx), r1(or.q[1] + dy)]; }
      this.render(); return;
    }
    if (dr.kind === 'handle' && s) {
      const o = s.o, or = dr.orig;
      if (dr.h === 'rot') { let a = (or.r || 0) + Math.atan2(pt[1] - o.y, pt[0] - o.x) * 180 / Math.PI - dr.a0; a = ((Math.round(a) % 360) + 360) % 360; const sn = Math.round(a / 45) * 45; if (Math.abs(a - sn) < 6) a = sn % 360; o.r = a; }
      else if (dr.h === 'scale') { o.s = Math.max(0.4, Math.min(3, Math.round((or.s || 1) * Math.hypot(pt[0] - o.x, pt[1] - o.y) / dr.d0 * 20) / 20)); }
      else if (dr.h === 'p0' || dr.h === 'p1') {
        const i = dr.h === 'p0' ? 0 : 1; const wasMid = !or.q || dist(or.q, mid(or.p[0], or.p[1])) < 1;
        o.p[i] = pt; if (isLine(o)) o.q = wasMid ? mid(o.p[0], o.p[1]) : or.q;
      } else if (dr.h === 'q') { const a = o.p[0], b = o.p[1]; o.q = [r1(2 * pt[0] - (a[0] + b[0]) / 2), r1(2 * pt[1] - (a[1] + b[1]) / 2)]; }
      this.render(); return;
    }
    if (dr.kind === 'draw') {
      const d = dr.d;
      if (d.t === 'pen') { const last = d.p[d.p.length - 1]; if (dist(last, pt) > 4) d.p.push(pt); }
      else { d.p[1] = pt; if (isLine(d)) d.q = mid(d.p[0], d.p[1]); }
      this.render();
    }
  },
  up(e) {
    const dr = this.drag; this.drag = null;
    try { this.svg.releasePointerCapture(e.pointerId); } catch { }
    if (!dr) return;
    if (dr.kind === 'draw') {
      const d = dr.d, ok = d.t === 'pen' ? d.p.length > 2 : dist(d.p[0], d.p[1]) > 12;
      if (!ok) { this.frame().draws = this.frame().draws.filter(x => x !== d); }
      else { if (d.t === 'pen') d.p = simplify(d.p); this.commit(dr.snap); if (isLine(d)) this.sel = d.id; }
      this.render();
    }
    this.renderMeta();
  },
  clampAll() {
    const [vx, vy, vw, vh] = PITCHES[this.d.pitch].vb, cx = v => Math.max(vx + 10, Math.min(vx + vw - 10, v)), cy = v => Math.max(vy + 10, Math.min(vy + vh - 10, v));
    this.d.frames.forEach(f => { f.items.forEach(i => { i.x = cx(i.x); i.y = cy(i.y); }); f.draws.forEach(d => { d.p = d.p.map(p => [cx(p[0]), cy(p[1])]); if (d.q) d.q = [cx(d.q[0]), cy(d.q[1])]; }); });
  },
  editText(d, at) {
    const dlg = document.getElementById('textDlg'), inp = document.getElementById('textInp');
    inp.value = d ? d.txt : '';
    dlg.returnValue = '';
    dlg.onclose = () => {
      const v = inp.value.trim(); if (dlg.returnValue !== 'ok') return;
      if (d) { if (!v) return; this.commit(); d.txt = v; }
      else if (v) { this.commit(); const nd = { id: uid(), t: 'text', c: this.color, p: [at], txt: v, fs: 24 }; this.frame().draws.push(nd); this.sel = nd.id; this.setTool('move'); }
      this.render();
    };
    dlg.showModal(); setTimeout(() => inp.focus(), 50);
  },
  act(a) {
    const s = this.selObj(), f = this.frame();
    switch (a) {
      case 'stopStamp': this.setTool('move'); return;
      case 'clear': if (!f.items.length && !f.draws.length) return; if (!confirm('Ștergi tot de pe cadrul curent?')) return; this.commit(); f.items = []; f.draws = []; this.sel = null; break;
      case 'addFrame': this.commit(); this.d.frames.splice(this.fi + 1, 0, { items: clone(f.items), draws: [] }); this.fi++; this.sel = null; this.renderAll(); this.toast('Cadru nou: aceleași poziții. Mută jucătorii pentru pasul următor.'); return;
      case 'delFrame': if (this.d.frames.length < 2 || !confirm(`Ștergi cadrul ${this.fi + 1}?`)) return; this.commit(); this.d.frames.splice(this.fi, 1); this.fi = Math.max(0, this.fi - 1); this.sel = null; this.renderAll(); return;
      case 'play': this.play(); return;
      case 'fullscreen': this.toggleMax(); return;
    }
    if (!s) { this.render(); return; }
    const o = s.o;
    switch (a) {
      case 'del': this.commit(); this.remove(o.id); break;
      case 'dup': {
        this.commit(); const c = clone(o); c.id = uid();
        if (s.isDraw) { c.p = c.p.map(p => [p[0] + 24, p[1] + 24]); if (c.q) c.q = [c.q[0] + 24, c.q[1] + 24]; f.draws.push(c); }
        else { c.x += 30; c.y += 24; if (ITEMS[c.t].numbered && /^\d+$/.test(String(c.n))) c.n = this.nextNumber(c.c); f.items.push(c); }
        this.sel = c.id; break;
      }
      case 'rotL': this.commit(); o.r = (((o.r || 0) - 15) % 360 + 360) % 360; break;
      case 'rotR': this.commit(); o.r = ((o.r || 0) + 15) % 360; break;
      case 'smaller': this.commit(); o.s = Math.max(0.4, Math.round(((o.s || 1) - 0.1) * 10) / 10); break;
      case 'bigger': this.commit(); o.s = Math.min(3, Math.round(((o.s || 1) + 0.1) * 10) / 10); break;
      case 'rungs-': this.commit(); o.k = Math.max(2, (o.k || 6) - 1); break;
      case 'rungs+': this.commit(); o.k = Math.min(16, (o.k || 6) + 1); break;
      case 'cycleLine': { this.commit(); const order = ['pass', 'run', 'dribble', 'line']; o.t = order[(order.indexOf(o.t) + 1) % 4]; break; }
      case 'flip': this.commit(); o.p = [o.p[1], o.p[0]]; break;
      case 'straight': this.commit(); o.q = mid(o.p[0], o.p[1]); break;
      case 'editText': this.editText(o); return;
      case 'txt-': this.commit(); o.fs = Math.max(14, (o.fs || 24) - 4); break;
      case 'txt+': this.commit(); o.fs = Math.min(64, (o.fs || 24) + 4); break;
    }
    this.render();
  },
  toast(msg) {
    const t = document.getElementById('bdToast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.remove('show'), 2600);
  },
  toggleMax() {
    const on = document.body.classList.toggle('board-max');
    const w = document.getElementById('bdBoardWrap');
    if (on && w.requestFullscreen && !matchMedia('(pointer:coarse)').matches) w.requestFullscreen().catch(() => { });
    if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => { });
    if (on && screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => { });
  },
  play() {
    if (this.playing || this.d.frames.length < 2) return;
    this.playing = true; this.sel = null; this.renderSel();
    document.getElementById('bdBoardWrap').classList.add('playing');
    const frames = this.d.frames, dur = 1300, hold = 450;
    let i = 0, t0 = null;
    const layer = document.getElementById('bdLayers');
    document.getElementById('bdOverlay').innerHTML = '';
    const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const step = ts => {
      if (!this.playing) return;
      if (t0 === null) t0 = ts;
      const el = ts - t0, A = frames[i], B = frames[i + 1];
      const k = ease(Math.min(1, Math.max(0, (el - hold) / dur)));
      const map = new Map(B.items.map(x => [x.id, x]));
      const items = A.items.map(a => { const b = map.get(a.id); if (!b) return Object.assign({}, a, { _o: 1 - k }); return Object.assign({}, a, { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, r: b.r, n: b.n, c: b.c }); });
      B.items.forEach(b => { if (!A.items.some(a => a.id === b.id)) items.push(Object.assign({}, b, { _o: k })); });
      layer.innerHTML = `<g>${A.draws.filter(isZone).map(d => drawSVG(d)).join('')}</g><g>${items.map(it => it._o !== undefined ? `<g opacity="${r1(it._o)}">${itemSVG(it)}</g>` : itemSVG(it)).join('')}</g><g opacity="${r1(1 - k * 0.6)}">${A.draws.filter(d => !isZone(d)).map(d => drawSVG(d)).join('')}</g>`;
      document.querySelectorAll('#bdFrames .fr[data-frame]').forEach((b, j) => b.classList.toggle('on', j === (k < 1 ? i : i + 1)));
      if (el >= hold + dur) { i++; t0 = ts; if (i >= frames.length - 1) { setTimeout(() => this.stop(frames.length - 1), 700); return; } }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  },
  stop(fi) { this.playing = false; document.getElementById('bdBoardWrap').classList.remove('playing'); this.fi = fi ?? this.fi; this.renderAll(); }
};
function simplify(pts) {
  if (pts.length < 4) return pts;
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) if (dist(out[out.length - 1], pts[i]) > 7) out.push(pts[i]);
  out.push(pts[pts.length - 1]); return out;
}
})();
