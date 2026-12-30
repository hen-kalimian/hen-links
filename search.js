// סרגל החיפוש של הקיצורים (חן, 30.12.26): כל דבר בכרטיס אחד עם כל הקישורים שלו. הנתונים מוצפנים ונפתחים רק עם המפתח האישי
import { getSecret, loadEnc } from './common.js';
const box = document.getElementById('find'), inp = document.getElementById('q'), out = document.getElementById('res'), clr = document.getElementById('qx'), wrap = document.getElementById('wrap');
const FIN = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' };
const norm = s => String(s || '').toLowerCase().replace(/[\u0591-\u05C7\u200e\u200f]/g, '').replace(/["'׳״`’]/g, '').replace(/[ךםןףץ]/g, c => FIN[c]).replace(/[^\u05d0-\u05eaa-z0-9]+/g, ' ').trim();
const SYN = { אמהות: 'אימהות', אמא: 'אימהות', adhd: 'קשב', ריכוז: 'קשב', חיתול: 'חיתולימ', חיתולימ: 'גמילה', ספרות: 'מספרימ', מספרימ: 'ספרות', חשבונ: 'מספרימ', קאנבה: 'קנבה', canva: 'קנבה', vimeo: 'וימאו', טאצאט: 'touchchat', touchchat: 'טאצאט', טיניטפ: 'tinytap', אוטיזמ: 'רצפ', נקוד: 'ניקוד', בקורת: 'ביקורת', תזונה: 'אכילה', אוכל: 'אכילה', כעס: 'התפרצויות', הורדה: 'להדפסה', ביטחונ: 'בטחונ', בטחונ: 'ביטחונ' };
// מילים שמתארות סוג של דבר: עוזרות לדירוג, לא חובה שיופיעו
const SOFT = new Set(['של', 'את', 'על', 'עמ', 'איפה', 'כל', 'הכל', 'לי', 'אני', 'רוצה', 'קישור', 'קישורימ', 'לינק', 'הרצאה', 'הרצאת', 'ההרצאה', 'שיעור', 'השיעור', 'סרטונ', 'קובצ', 'הדרכה', 'מצגת', 'נלווה', 'תמונה', 'תמונות', 'מוצר', 'דפ', 'נחיתה', 'קנבה', 'וימאו', 'דרייב', 'מועדונ', 'בלוג', 'קורס', 'תוכנית', 'תכנית', 'משחק']);
const TYPE = { קנבה: 'canva', וימאו: 'vimeo', סרטונ: 'vimeo', מצגת: 'canva', דרייב: 'drive', קובצ: 'file', נלווה: 'file', תמונה: 'image', תמונות: 'image', מוצר: 'product', נחיתה: 'page', הרצאה: 'lesson', הרצאת: 'lesson', ההרצאה: 'lesson', שיעור: 'lesson', משחק: 'game', מועדונ: 'club' };
const KW = { 'הכול במקום אחד': 1.9, 'שיעור': 1.25, 'תוכנית': 1.2, 'מוצר': 1.15, 'מועדון': 1.15, 'רגע בהקלטה': .8, 'קנבה': 1, 'וימאו': 1, 'דף באתר': 1.05, 'דרייב': .75, 'טקסט מוכן': .9, 'קיצור': 1.1, 'כלי': 1.05 };
const CHIP = [['הכול', null], ['שיעורים והרצאות', ['שיעור', 'רגע בהקלטה', 'תוכנית', 'וימאו', 'סרטון ערוך']], ['מועדון', ['מועדון']], ['קנבה', ['קנבה']], ['קבצים בדרייב', ['דרייב']], ['אתר וחנות', ['מוצר', 'דף באתר', 'פגישה', 'בלוג']], ['קיצורים וטקסטים', ['קיצור', 'כלי', 'טקסט מוכן']]];
const pre = w => { const a = [w]; if (w.length > 3 && /^[והבלמשכ]/.test(w)) { a.push(w.slice(1)); if (w.length > 4 && /^[והבלמשכ]/.test(w[1])) a.push(w.slice(2)); } return a; };
const stem = w => w.length > 4 ? w.replace(/(יות|ימ|ות|ית|יה)$/, '') : w.length > 3 ? w.replace(/[התי]$/, '') : w; const stem2 = w => { const s = stem(w); return s.length > 3 ? s.replace(/[התי]$/, '') : s; };
const near = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, e = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { if (a[i + 1] === b[j] && a[i] === b[j + 1]) { i += 2; j += 2; } else { i++; j++; } } } return e + (a.length - i) + (b.length - j) <= 1; };
let I = null, V = null, sel = 0, tries = 0;
function build(items) {
  V = new Map(); const w = (s, f, n) => { for (const t of new Set(norm(s).split(' '))) if (t) { let m = V.get(t); if (!m) V.set(t, m = new Map()); if (!((m.get(n) || 0) >= f)) m.set(n, f); } };
  items.forEach((x, n) => { x.n = norm(x.title); w(x.title, 10, n); w(x.kw, x.k === 'הכול במקום אחד' ? 9 : 4, n); w(x.sub, 3, n); w(x.text, 1.6, n); w(x.links.map(l => l.l).join(' '), 1.2, n); }); I = items;
}
function token(t) { // כל המילים במאגר שמתאימות למילה שהוקלדה, עם ציון
  const forms = pre(t), st = new Set(forms.map(stem2)), syn = SYN[t] || SYN[stem(t)], got = new Map(); let strong = 0;
  const hit = (m, s) => { for (const [n, f] of m) { const v = f * s; if (v > (got.get(n) || 0)) got.set(n, v); } };
  for (const [w, m] of V) { let s = 0; if (w === t) s = 1; else if (t.length > 1 && w.startsWith(t)) s = .85; else { const p = pre(w); if (p.some(x => forms.includes(x) && x.length > 2)) s = .85; else if (t.length > 2 && p.some(x => x.startsWith(t))) s = .7; else if (t.length > 2 && p.some(x => { const q = stem2(x); return q.length > 1 && st.has(q); })) s = .65; else if (syn && w === syn) s = .6; } if (s) { strong++; hit(m, s); } }
  if (!strong && t.length > 3) for (const [w, m] of V) if (w.length > 3 && pre(w).some(x => near(t, x))) hit(m, .45);
  return got;
}
function search(q) {
  const T = [...new Set(norm(q).split(' ').filter(Boolean))]; if (!T.length || !I) return []; const hard = T.filter(t => !SOFT.has(t)), need = hard.length ? hard : T, types = new Set(T.map(t => TYPE[t]).filter(Boolean)), nq = norm(q), sc = new Map(), cov = new Map();
  for (const t of T) { const g = token(t), idf = Math.log(1 + I.length / (g.size + 1)) / 3, must = need.includes(t); for (const [n, s] of g) { sc.set(n, (sc.get(n) || 0) + s * idf * (must ? 1 : .35)); if (must) cov.set(n, (cov.get(n) || 0) + 1); } }
  let best = 0; for (const c of cov.values()) if (c > best) best = c; const min = best === need.length ? best : Math.max(1, best); const r = [];
  for (const [n, c] of cov) { if (c < min) continue; const x = I[n]; let s = sc.get(n) * (KW[x.k] || 1); if (x.n === nq) s *= 2; else if (nq.length > 3 && x.n.includes(nq)) s *= 1.5; else if (nq.length > 3 && norm(x.kw).includes(nq)) s *= x.k === 'הכול במקום אחד' ? 1.6 : 1.1; if (types.size && x.links.some(l => types.has(l.t))) s *= 1.25; s *= 1 + Math.min(x.links.length, 8) * .015; if (/^עותק של|לא בשימוש|^לפני|ישנ/.test(x.title)) s *= .6; r.push([s, x]); }
  return r.sort((a, b) => b[0] - a[0] || (b[1].at || 0) - (a[1].at || 0)).map(x => x[1]);
}
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
async function copy(text, b, back) { try { await navigator.clipboard.writeText(text); } catch (e) { const t = el('textarea'); t.value = text; document.body.append(t); t.select(); try { document.execCommand('copy'); } catch (er) {} t.remove(); } b.textContent = 'הועתק ✓'; b.classList.add('done'); setTimeout(() => { b.textContent = back; b.classList.remove('done'); }, 1400); }
const HEAD = { page: 'דפים באתר', product: 'המוצר', club: 'במועדון', lesson: 'שיעורים ותוכניות', vimeo: 'וימאו', video: 'סרטון', file: 'קבצים', drive: 'קבצים בדרייב', canva: 'קנבה', image: 'תמונות', game: 'משחקים', link: 'קישורים', copy: 'טקסט', manage: 'ניהול' };
const ORDER = ['copy', 'page', 'product', 'lesson', 'club', 'vimeo', 'video', 'file', 'canva', 'drive', 'image', 'game', 'link', 'manage'];
const secretUrl = u => /^[\w.-]+\.html$/.test(u) ? u + '#k=' + getSecret() : u;
function linkRow(l) {
  const d = el('div', 'lk ' + l.t);
  if (l.c) { const b = el('button', 'open', l.l); b.type = 'button'; b.onclick = () => copy(l.c, b, l.l); d.append(b); return d; }
  const a = el('a', 'open', l.l); a.href = secretUrl(l.u); a.target = '_blank'; a.rel = 'noopener'; const c = el('button', 'c', 'העתקה'); c.type = 'button'; c.setAttribute('aria-label', 'העתקת הקישור: ' + l.l); c.onclick = () => copy(l.u.startsWith('http') ? l.u : new URL(l.u, location.href).href, c, 'העתקה'); d.append(a, c); return d;
}
function images(ls) { const g = el('div', 'pics'); ls.forEach(l => { const a = el('a'); a.href = l.u; a.target = '_blank'; a.rel = 'noopener'; const i = el('img'); i.loading = 'lazy'; i.alt = l.l; i.src = l.u.replace(/^(https:\/\/static\.wixstatic\.com\/media\/[^/]+)$/, '$1/v1/fill/w_200,h_200,al_c,q_80/i.jpg'); a.append(i); g.append(a); }); return g; }
function card(x) {
  const c = el('article', 'rc' + (x.k === 'הכול במקום אחד' ? ' fam' : '')), h = el('div', 'rh'), t = el('div', 'rt'); if (x.img) { const i = el('img'); i.src = x.img; i.alt = ''; i.loading = 'lazy'; i.onerror = () => i.remove(); h.append(i); }
  t.append(el('span', 'kd', x.k), el('h3', '', x.title)); if (x.sub) t.append(el('p', '', x.sub)); h.append(t); c.append(h);
  const by = {}; x.links.forEach(l => (by[l.t] = by[l.t] || []).push(l)); const types = ORDER.filter(t => by[t]), many = x.links.length > 4;
  types.forEach(t => { const b = el('div', 'lg'), all = by[t]; if (many) b.append(el('h4', '', HEAD[t]));
    if (t === 'image' && all.length) { b.append(images(all)); c.append(b); return; }
    const lim = t === 'lesson' ? 2 : x.k === 'הכול במקום אחד' ? 4 : 3; all.slice(0, lim).forEach(l => b.append(linkRow(l)));
    if (all.length > lim) { const m = el('button', 'more', 'עוד ' + (all.length - lim)); m.type = 'button'; m.onclick = () => { all.slice(lim).forEach(l => b.append(linkRow(l))); m.remove(); }; b.append(m); } c.append(b); });
  return c;
}
const LIVE = q => [['קנבה', 'https://www.canva.com/search?q=' + q], ['דרייב', 'https://drive.google.com/drive/search?q=' + q], ['וימאו', 'https://vimeo.com/search/library?q=' + q], ['ג׳ימייל', 'https://mail.google.com/mail/u/0/#search/' + q]];
let shown = 12, last = '';
function render() {
  const q = inp.value.trim(); clr.style.display = q ? '' : 'none'; wrap.classList.toggle('searching', !!q); if (q !== last) { shown = 12; last = q; } out.textContent = ''; if (!q) { sel = 0; return; }
  if (!I) { out.append(el('p', 'msg', tries < 0 ? 'החיפוש לא נטען. בדקי את החיבור לאינטרנט ונסי שוב.' : 'טוענת את הכול, עוד רגע...')); return; }
  const all = search(q), chips = el('div', 'chips'); if (sel && !all.some(x => CHIP[sel][1].includes(x.k))) sel = 0;
  CHIP.forEach(([n, ks], i) => { const k = ks ? all.filter(x => ks.includes(x.k)).length : all.length; if (!k && i) return; const b = el('button', i === sel ? 'on' : '', n + ' ' + k); b.type = 'button'; b.setAttribute('aria-pressed', i === sel); b.onclick = () => { sel = i; shown = 12; render(); }; chips.append(b); });
  const r = sel ? all.filter(x => CHIP[sel][1].includes(x.k)) : all; if (all.length) out.append(chips); else out.append(el('p', 'msg', 'לא מצאתי "' + q + '". נסי מילה אחרת, או חפשי ישירות כאן:'));
  r.slice(0, shown).forEach(x => out.append(card(x))); if (r.length > shown) { const m = el('button', 'next', 'להציג עוד תוצאות (' + (r.length - shown) + ')'); m.type = 'button'; m.onclick = () => { shown += 20; render(); }; out.append(m); }
  const lv = el('div', 'live'); lv.append(el('b', '', 'לחפש את זה ישירות ב:')); LIVE(encodeURIComponent(q)).forEach(([n, u]) => { const a = el('a', '', n); a.href = u; a.target = '_blank'; a.rel = 'noopener'; lv.append(a); }); out.append(lv);
}
async function load() { const k = getSecret(); if (!k) return; box.style.display = ''; for (tries = 0; tries < 3; tries++) { try { build((await loadEnc(k, 'search.enc')).items); render(); return; } catch (e) { await new Promise(r => setTimeout(r, 1200)); } } tries = -1; render(); }
let tm; inp.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(render, 120); }); clr.onclick = () => { inp.value = ''; render(); inp.focus(); };
box.addEventListener('submit', e => { e.preventDefault(); if (tries < 0 && !I) load(); render(); inp.blur(); });
load();
window.__find = q => search(q).slice(0, 8).map(x => x.k + ' | ' + x.title + ' | ' + x.links.length);
