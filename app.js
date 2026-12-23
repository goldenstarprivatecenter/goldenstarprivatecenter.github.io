'use strict';
(window.__parts = window.__parts || []).push('app.js');
/* ================= helpers ================= */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BN = '০১২৩৪৫৬৭৮৯', bn = n => String(n ?? '').replace(/\d/g, d => BN[d]);
const num = v => { const n = parseFloat(v); return isNaN(n) ? 0 : n };
const money = n => '৳' + bn(Math.round(num(n)).toLocaleString('en-US'));
const tzDate = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const today = () => tzDate();
const monthNow = () => today().slice(0, 7);
const fmtDate = d => d ? bn(String(d).split('-').reverse().join('/')) : '';
const MONTHS = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
const monthName = m => { const [y, mo] = m.split('-'); return MONTHS[+mo - 1] + ' ' + bn(y) };
const DAYS = ['শনি', 'রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র'];
const fill = (t, o) => String(t || '').replace(/\{(\w+)\}/g, (m, k) => o[k] ?? m);
const has = (...r) => r.includes(S.role) || (S.role === 'manager' && r.includes('admin')) || (S.role === 'senior_teacher' && r.includes('teacher'));
const isTeacherRole = () => ['teacher', 'senior_teacher', 'operator', 'staff'].includes(S.role);
const LT = r => r.type === 'charge' ? 'ধার্য' : r.type === 'waiver' ? 'মওকুফ' : 'জমা';
const byRoll = (a, b) => (num(a.roll) - num(b.roll)) || String(a.name).localeCompare(b.name);
const opt = (items, sel, blank) => (blank !== undefined ? `<option value="">${esc(blank)}</option>` : '') + items.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(sel) ? ' selected' : ''}>${esc(l)}</option>`).join('');
const F = (label, name, val = '', type = 'text', attr = '') => `<label class="f"><span>${label}</span><input type="${type}" name="${name}" value="${esc(val)}" ${attr}></label>`;
const SEL = (label, name, items, sel, blank, attr = '') => `<label class="f"><span>${label}</span><select name="${name}" ${attr}>${opt(items, sel, blank)}</select></label>`;
const TA = (label, name, val = '', attr = '') => `<label class="f"><span>${label}</span><textarea name="${name}" ${attr}>${esc(val)}</textarea></label>`;
const loading = '<div class="mut" style="padding:30px;text-align:center">লোড হচ্ছে…</div>';
const normPhone = p => { p = String(p || '').replace(/\D/g, ''); if (p.startsWith('01') && p.length === 11) p = '88' + p; return p };

function toast(msg, err) {
  const t = $('#toast'); t.textContent = msg; t.className = err ? 'err' : ''; t.style.display = 'block';
  clearTimeout(toast.t); toast.t = setTimeout(() => t.style.display = 'none', err ? 5000 : 2500);
}
const fd = f => Object.fromEntries(new FormData(f).entries());
function modal(title, body, onSave, { wide = false, saveText = 'সেভ করুন' } = {}) {
  closeModal();
  const m = document.createElement('div'); m.className = 'ov'; m.id = 'modal';
  m.innerHTML = `<div class="dlg${wide ? ' wide' : ''}"><div class="dh"><b>${title}</b><button type="button" class="x" data-x>✕</button></div><form class="db">${body}${onSave ? `<div class="acts"><button class="btn" type="button" data-x>বাতিল</button><button class="btn pri">${saveText}</button></div>` : ''}</form></div>`;
  document.body.appendChild(m);
  m.addEventListener('mousedown', e => { if (e.target === m) closeModal() });
  m.addEventListener('click', e => { if (e.target.dataset.x !== undefined) closeModal() });
  const f = $('form', m);
  f.addEventListener('submit', async e => {
    e.preventDefault();
    if (!onSave) return;
    try { const r = await onSave(fd(f), f); if (r !== false) closeModal(); } catch (err) { toast(err.message, 1) }
  });
  return m;
}
const closeModal = () => { const m = $('#modal'); if (m) m.remove() };

/* table helpers: heads/cells starting with "~" are action cells (hidden in print/CSV) */
const TB = (id, heads, rows, foot = '') => `<div class="tw"><table id="${id}"><thead><tr>${heads.map(h => String(h).startsWith('~') ? `<th class="np">${h.slice(1)}</th>` : `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => String(c).startsWith('~') ? `<td class="np">${String(c).slice(1)}</td>` : `<td>${c}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${heads.length}" class="mut">কোনো তথ্য নেই</td></tr>`}</tbody>${foot}</table></div>`;
const TBAR = (id, name) => `<div class="tbar"><button class="btn sm" data-csv="${id}|${name}">⬇ Excel/CSV</button><button class="btn sm" data-print="${id}|${name}">🖨 প্রিন্ট / PDF</button></div>`;
function cleanTable(id) {
  const t = $('#' + id).cloneNode(true);
  $$('.np', t).forEach(x => x.remove());
  $$('input,select', t).forEach(i => { const s = document.createElement('span'); s.textContent = i.tagName === 'SELECT' ? (i.selectedOptions[0] || {}).text || '' : i.value; i.replaceWith(s) });
  $$('img', t).forEach(i => i.remove());
  return t;
}
function exportCsv(id, name) {
  const t = cleanTable(id);
  const rows = [...t.rows].map(tr => [...tr.cells].map(td => `"${td.textContent.trim().replace(/"/g, '""')}"`).join(','));
  const blob = new Blob(['﻿' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
function download(name, text, type = 'application/json') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
function printHtml(html, name) {
  const pa = $('#printArea'); pa.innerHTML = html;
  /* PDF ফাইলের নাম = পাতা/তালিকার নাম + তারিখ */
  const oldT = document.title, pg = (typeof MENU !== 'undefined' && MENU.find(m => m[0] === S.page)) || [];
  const nm = String(name || pg[2] || '').replace(/[\\/:*?"<>|]/g, ' ').trim(); if (nm) document.title = nm + '_' + today();
  const done = () => { pa.innerHTML = ''; document.title = oldT; window.removeEventListener('afterprint', done) };
  window.addEventListener('afterprint', done);
  setTimeout(() => window.print(), 150);
}
function centerHead(sub) {
  const s = S.settings || {};
  return `<div class="ph">${s.logo ? `<img src="${s.logo}">` : ''}<b>${esc(s.name || 'কোচিং সেন্টার')}</b>${s.slogan ? `<div style="font-size:12px">“${esc(s.slogan)}”</div>` : ''}<div style="font-size:12px">${esc(s.address || '')} ${s.phone ? '· মোবাইল: ' + esc(s.phone) : ''}</div>${sub ? `<div style="font-size:16px;font-weight:600;margin-top:4px">${sub}</div>` : ''}</div>`;
}
const sigBlock = (l1 = 'গ্রহীতার স্বাক্ষর', l2 = 'অধ্যক্ষ / পরিচালক') => `<div class="sig"><div>${l1}</div><div>${S.settings.sign ? `<img src="${S.settings.sign}">` : ''}${l2}${S.settings.director ? '<br>' + esc(S.settings.director) : ''}</div></div>`;
function printTable(id, name) {
  const t = cleanTable(id);
  printHtml(centerHead(esc(name)) + t.outerHTML + `<div style="font-size:11px;margin-top:8px">প্রিন্টের তারিখ: ${fmtDate(today())}</div>`, name);
}
function shrinkImage(file, w, h, q = .75) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => { const im = new Image(); im.onload = () => {
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
      const k = Math.max(w / im.width, h / im.height), nw = im.width * k, nh = im.height * k;
      x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(im, (w - nw) / 2, (h - nh) / 2, nw, nh);
      res(c.toDataURL('image/jpeg', q)) }; im.onerror = rej; im.src = r.result };
    r.onerror = rej; r.readAsDataURL(file);
  });
}
function tabs(fn) { $$('.tab').forEach(b => b.onclick = () => { $$('.tab').forEach(x => x.classList.remove('on')); b.classList.add('on'); fn(b.dataset.tab) }) }

/* ================= firebase ================= */
const cfg = window.FIREBASE_CONFIG || {};
const S = { user: null, role: '', students: [], batches: [], staff: [], settings: {}, sms: {}, page: '', refresh: null };
let auth, db;
const configured = cfg.apiKey && !/YOUR_/.test(cfg.apiKey);
if (configured) {
  firebase.initializeApp(cfg);
  auth = firebase.auth(); db = firebase.firestore();
  db.enablePersistence({ synchronizeTabs: true }).catch(e => console.warn('persistence', e.code));
}
const col = n => db.collection(n);
const TS = () => firebase.firestore.FieldValue.serverTimestamp();
async function getAll(name, ...wh) { try { let q = col(name); wh.forEach(w => q = q.where(...w)); const s = await q.get(); return s.docs.map(d => ({ id: d.id, ...d.data() })) } catch (e) { e.message += ' [' + name + ']'; throw e } }
const getRange = (name, a, b, f = 'date') => getAll(name, [f, '>=', a], [f, '<=', b]);
const byId = (arr, id) => arr.find(x => x.id === id);
const stu = id => byId(S.students, id) || { name: '(মুছে ফেলা)', id };
const batchName = id => (byId(S.batches, id) || {}).name || '-';
const staffName = id => (byId(S.staff, id) || {}).name || '-';
const activeStudents = () => S.students.filter(s => s.status !== 'inactive');
const werr = c => e => toast('সেভ ব্যর্থ (' + c + '): ' + e.message, 1);

function audit(action, coll, id, note) {
  if (!S.user || S.role === 'student' || coll === 'audit' || coll === 'smsLog') return;
  col('audit').add({ time: TS(), ts: new Date().toISOString(), user: S.user.name, uid: S.user.uid || '', login: S.user.loginId || S.user.email || '', role: S.role, action, coll, docId: id || '', note: note || '' }).catch(() => {});
}
// লেখা কখনো await করা হয় না: অফলাইনে লোকাল ক্যাশে সঙ্গে সঙ্গে সেভ হয়, নেট এলে সিঙ্ক হয়
function save(c, id, data) {
  const ref = id ? col(c).doc(id) : col(c).doc();
  ref.set({ ...data, updatedAt: TS(), updatedBy: S.user.name }, { merge: true }).catch(werr(c));
  audit(id ? 'আপডেট' : 'নতুন', c, ref.id, data.name || data.title || data.head || '');
  return ref.id;
}
function saveMany(c, items, label) {
  for (let i = 0; i < items.length; i += 400) {
    const b = db.batch();
    items.slice(i, i + 400).forEach(it => b.set(it.id ? col(c).doc(it.id) : col(c).doc(), { ...it.data, updatedAt: TS(), updatedBy: S.user.name }, { merge: true }));
    b.commit().catch(werr(c));
  }
  audit('একাধিক সেভ', c, '', label || (items.length + 'টি'));
}
function remove(c, id, msg) {
  if (!confirm(msg || 'মুছে ফেলতে চান?')) return false;
  col(c).doc(id).delete().catch(werr(c)); audit('ডিলিট', c, id); return true;
}

/* ================= finance helpers ================= */
function fin(rows) { let ch = 0, pd = 0, ds = 0; rows.forEach(r => { if (r.type === 'charge') ch += num(r.amount); else if (r.type === 'waiver') ds += num(r.amount); else { pd += num(r.amount); ds += num(r.discount) } }); return { ch, pd, ds, due: ch - pd - ds } }
/* মাসিক ফি: আগাম ধার্য হয় না। ভর্তির মাস থেকে চলতি মাস পর্যন্ত (ছুটির মাস বাদে) হিসাবকালে ভার্চুয়াল বকেয়া ধরা হয় */
function virtualCharges(s, rows) {
  const fee = num(s && s.monthlyFee); if (!s || fee <= 0 || !s.admissionDate) return [];
  const have = new Set(rows.filter(r => r.head === 'মাসিক ফি' && r.type === 'charge').map(r => r.month));
  const lm = new Set(s.leaveMonths || []), now = monthNow(), out = [];
  let [y, m] = String(s.admissionDate).slice(0, 7).split('-').map(Number); if (!y || !m) return [];
  for (let i = 0; i < 120; i++) { const k = y + '-' + String(m).padStart(2, '0'); if (k > now) break; if (!have.has(k) && !lm.has(k)) out.push({ type: 'charge', virtual: true, studentId: s.id, head: 'মাসিক ফি', month: k, amount: fee, date: k + '-01' }); if (++m > 12) { m = 1; y++ } }
  return out;
}
const withVirtual = (s, rows) => rows.concat(virtualCharges(s, rows));
function finMap(ledger) { const m = {}; ledger.forEach(r => (m[r.studentId] = m[r.studentId] || []).push(r)); const out = {}; S.students.forEach(s => { if (s.status && s.status !== 'active') return; out[s.id] = fin(withVirtual(s, m[s.id] || [])) }); Object.keys(m).forEach(k => { if (!out[k]) out[k] = fin(m[k]) }); return out }
const rcptNo = () => { const d = new Date(); return 'R' + tzDate(d).replace(/-/g, '').slice(2) + '-' + String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0') + String(d.getSeconds()).padStart(2, '0') + Math.floor(Math.random() * 90 + 10) };

/* ================= SMS ================= */
async function gwSend(item) {
  const g = S.sms || {};
  if (!g.url) throw new Error('SMS গেটওয়ে সেটিং এ দেওয়া হয়নি');
  const url = g.url.replace('{key}', encodeURIComponent(g.key || '')).replace('{sender}', encodeURIComponent(g.sender || '')).replace('{number}', normPhone(item.number)).replace('{message}', encodeURIComponent(item.message));
  await fetch(url, { mode: 'no-cors' });
}
async function sendPending(items) {
  if (!has('admin', 'accountant', 'operator')) return;
  if (!(S.sms || {}).url) { toast('SMS কিউতে আছে। সেটিং এ গেটওয়ে দিলে পাঠানো যাবে', 1); return }
  let ok = 0, bad = 0;
  for (const it of items) {
    try { await gwSend(it); ok++; col('smsLog').doc(it.id).set({ status: 'sent', sentAt: new Date().toISOString() }, { merge: true }).catch(() => {}) }
    catch (e) { bad++; col('smsLog').doc(it.id).set({ status: 'failed', err: e.message }, { merge: true }).catch(() => {}) }
  }
  toast(`SMS: ${bn(ok)}টি পাঠানো হয়েছে${bad ? ', ' + bn(bad) + 'টি ব্যর্থ' : ''}`, bad > 0);
}
async function queueSms(list, type = 'bulk') {
  list = list.filter(x => normPhone(x.number).length >= 11);
  if (!list.length) return toast('কোনো সঠিক মোবাইল নম্বর পাওয়া যায়নি', 1);
  const items = list.map(x => ({ id: col('smsLog').doc().id, number: x.number, message: x.message, name: x.name || '', type, status: 'pending', ts: new Date().toISOString() }));
  saveMany('smsLog', items.map(i => ({ id: i.id, data: i })), 'SMS কিউ');
  if (navigator.onLine) await sendPending(items); else toast('অফলাইন: SMS কিউতে রাখা হয়েছে, ইন্টারনেট এলে পাঠানো যাবে');
}
async function processPending() {
  if (!db || !S.user || !has('admin', 'accountant', 'operator') || !(S.sms || {}).url) return;
  try { const p = await getAll('smsLog', ['status', '==', 'pending']); if (p.length) await sendPending(p) } catch (e) {}
}

/* ================= navigation ================= */
const P = {}, A = {};
const MENU = [
  ['dashboard', '🏠', 'ড্যাশবোর্ড', ['admin', 'accountant', 'operator', 'teacher']],
  ['me', '👤', 'আমার তথ্য', ['student']],
  ['students', '🎓', 'শিক্ষার্থী', ['admin', 'accountant', 'operator', 'teacher']],
  ['batches', '📚', 'ব্যাচ ও রুটিন', ['admin', 'accountant', 'operator', 'teacher']],
  ['attendance', '✅', 'শিক্ষার্থী হাজিরা', ['admin', 'operator', 'teacher']],
  ['fees', '💰', 'ফি কালেকশন', ['admin', 'accountant', 'operator']],
  ['dues', '📋', 'বকেয়া ও রিমাইন্ডার', ['admin', 'accountant', 'operator']],
  ['expenses', '🧾', 'আয়-ব্যয় ও ভাউচার', ['admin', 'accountant']],
  ['incomes', '➕', 'অন্যান্য আয়', ['admin', 'accountant']],
  ['finreport', '📊', 'আর্থিক রিপোর্ট', ['admin', 'accountant']],
  ['staff', '👨‍🏫', 'শিক্ষক / স্টাফ', ['admin']],
  ['payroll', '💵', 'বেতন / পে-রোল', ['admin', 'accountant']],
  ['staffatt', '🕘', 'স্টাফ হাজিরা', ['admin']],
  ['holidays', '🏖', 'কোচিং ছুটি', ['admin']],
  ['exams', '📝', 'পরীক্ষা', ['admin', 'operator', 'teacher']],
  ['marks', '✍️', 'নম্বর এন্ট্রি', ['admin', 'teacher']],
  ['results', '🏆', 'রেজাল্ট', ['admin', 'operator', 'teacher']],
  ['sms', '📨', 'SMS', ['admin', 'accountant', 'operator']],
  ['notices', '📢', 'নোটিশ বোর্ড', ['admin', 'accountant', 'operator', 'teacher', 'student']],
  ['users', '🔐', 'ইউজার ও রোল', ['admin']],
  ['audit', '🗂️', 'অডিট লগ ও ব্যাকআপ', ['admin']],
  ['settings', '⚙️', 'সেটিংস', ['admin']],
];
const main = () => $('#main');
function buildMenu() {
  $('#side').innerHTML = `<div class="brand">🎓 ${esc(S.settings.name || 'কোচিং ম্যানেজমেন্ট')}</div>` + MENU.filter(m => m[3].includes(S.role)).map(m => `<a data-go="${m[0]}" class="${S.page === m[0] ? 'on' : ''}">${m[1]} ${m[2]}</a>`).join('');
}
async function go(page, arg) {
  if (!MENU.find(m => m[0] === page && m[3].includes(S.role)) && page !== 'student') return;
  S.page = page; S.refresh = null; document.body.classList.remove('menu');
  $$('#side a').forEach(a => a.classList.toggle('on', a.dataset.go === page));
  const m = MENU.find(x => x[0] === page); $('#title').textContent = m ? m[2] : 'শিক্ষার্থী প্রোফাইল';
  main().innerHTML = loading; window.scrollTo(0, 0);
  try { await P[page](arg) } catch (e) { console.error(e); main().innerHTML = `<div class="panel">ডেটা লোড করা যায়নি: ${esc(e.message)}<br><span class="mut">অফলাইনে প্রথমবার খুললে কিছু তথ্য না-ও থাকতে পারে।</span></div>` }
}
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g) { go(g.dataset.go); return }
  const el = e.target.closest('[data-act],[data-csv],[data-print]'); if (!el) return;
  if (el.dataset.csv) { const [id, n] = el.dataset.csv.split('|'); return exportCsv(id, n) }
  if (el.dataset.print) { const [id, n] = el.dataset.print.split('|'); return printTable(id, n) }
  const f = A[el.dataset.act];
  if (f) Promise.resolve(f(el.dataset, el)).catch(err => { console.error(err); toast(err.message, 1) });
});

/* ================= students ================= */
function nextStdId() {
  /* আইডি = বছর(২ অঙ্ক) + ৪ অঙ্কের ক্রম। বছর সেটিংসে বদলানো যায়; প্রতি বছরের ক্রম ০০০১ থেকে শুরু */
  const yy = String((S.sms || {}).idYear || '').replace(/\D/g, '').slice(0, 2).padStart(2, '0') !== '00' && (S.sms || {}).idYear ? String(S.sms.idYear).slice(0, 2) : today().slice(2, 4);
  const nums = S.students.map(s => String(s.stdId || '')).filter(id => /^\d{6}$/.test(id) && id.slice(0, 2) === yy).map(id => +id.slice(2));
  return yy + String(Math.max(0, ...nums) + 1).padStart(4, '0');
}
const GRADES = [3, 4, 5, 6, 7, 8, 9, 10], ORDN = { 3: '৩য়', 4: '৪র্থ', 5: '৫ম', 6: '৬ষ্ঠ', 7: '৭ম', 8: '৮ম', 9: '৯ম', 10: '১০ম' };
/* রোল: শ্রেণি×১০০ + ক্রম (৩য়→৩০১, ১০ম→১০০১); ওই শ্রেণির সর্বশেষ রোলের পরেরটি */
const nextRoll = g => { g = num(g); if (!g) return ''; const lo = g * 100; return lo + 1 + Math.max(0, ...S.students.map(x => num(x.roll)).filter(r => r > lo && r < lo + 100).map(r => r - lo)) };
function studentForm(s = {}) {
  const isNew = !s.id;
  const body = `<div class="grid">
   ${F('শিক্ষার্থীর নাম *', 'name', s.name, 'text', 'required')}
   ${F('অভিভাবকের নাম', 'guardianName', s.guardianName)}
   ${F('অভিভাবকের মোবাইল *', 'guardianPhone', s.guardianPhone, 'tel', 'required')}
   ${F('শিক্ষার্থীর মোবাইল', 'phone', s.phone, 'tel')}
   ${SEL('শ্রেণি', 'grade', GRADES.map(g => [String(g), ORDN[g] + ' শ্রেণি']).concat(s.grade && !GRADES.map(String).includes(String(s.grade)) ? [[s.grade, s.grade]] : []), s.grade ? String(s.grade) : '', '— বাছাই —')}
   ${F('বিদ্যালয়/কলেজ', 'school', s.school)}
   ${SEL('ব্যাচ *', 'batchId', S.batches.filter(b => b.status !== 'inactive').map(b => [b.id, b.name]), s.batchId, '— বাছাই —', 'required')}
   ${F('রোল', 'roll', s.roll, 'number')}
   ${F('ভর্তির তারিখ', 'admissionDate', s.admissionDate || today(), 'date')}
   ${F('মাসিক ফি', 'monthlyFee', s.monthlyFee ?? '', 'number')}
   ${isNew ? F('ভর্তি ফি', 'admissionFee', 0, 'number') : ''}
   ${SEL('অবস্থা', 'status', [['active', 'সক্রিয়'], ['inactive', 'নিষ্ক্রিয়']], s.status || 'active')}
  </div>
  ${F('ঠিকানা', 'address', s.address)}
  ${TA('পূর্বের একাডেমিক তথ্য', 'prev', s.prev)}
  <label class="f"><span>ছবি</span><input type="file" id="ph" accept="image/*"></label>
  <input type="hidden" name="photo" value="${esc(s.photo || '')}">
  <img id="phv" class="av" style="width:70px;height:86px;border-radius:6px;${s.photo ? '' : 'display:none'}" src="${esc(s.photo || '')}">`;
  const m = modal(isNew ? 'নতুন ভর্তি' : 'শিক্ষার্থীর তথ্য সম্পাদনা', body, async d => {
    if (!d.name.trim()) throw new Error('নাম দিন');
    const data = { name: d.name.trim(), guardianName: d.guardianName, guardianPhone: d.guardianPhone, phone: d.phone, grade: d.grade, school: d.school, batchId: d.batchId, roll: d.roll, admissionDate: d.admissionDate, monthlyFee: num(d.monthlyFee), status: d.status, address: d.address, prev: d.prev, photo: d.photo };
    if (isNew) {
      data.stdId = nextStdId();
      const id = save('students', null, data);
      if (num(d.admissionFee) > 0) save('ledger', null, { type: 'charge', studentId: id, head: 'ভর্তি ফি', month: d.admissionDate.slice(0, 7), amount: num(d.admissionFee), date: d.admissionDate });
      toast('ভর্তি সম্পন্ন। আইডি: ' + data.stdId);
    } else save('students', s.id, data);
  }, { wide: true });
  $('#ph', m).onchange = async e => { if (!e.target.files[0]) return; const u = await shrinkImage(e.target.files[0], 240, 300); $('[name=photo]', m).value = u; const v = $('#phv', m); v.src = u; v.style.display = '' };
  const gsel = $('[name=grade]', m), rl = $('[name=roll]', m);
  gsel.onchange = () => { if (isNew || !rl.value) rl.value = nextRoll(gsel.value) };
  const bsel = $('[name=batchId]', m);
  bsel.onchange = () => {
    const b = byId(S.batches, bsel.value); if (!b) return;
    
    const r = $('[name=roll]', m); if (!r.value) r.value = Math.max(0, ...S.students.filter(x => x.batchId === b.id).map(x => num(x.roll))) + 1;
  };
}
A.newStudent = () => studentForm();
A.editStudent = d => studentForm(byId(S.students, d.id));
A.delStudent = d => { if (remove('students', d.id, 'এই শিক্ষার্থী মুছে ফেলবেন? (হিসাবের রেকর্ড থেকে যাবে)')) setTimeout(() => S.refresh && S.refresh(), 300) };
A.viewStudent = d => go('student', d.id);

const photoImg = (s, cls = 'av') => s.photo ? `<img class="${cls}" src="${s.photo}">` : `<span class="${cls}"></span>`;
function idCardHtml(s) {
  const st = S.settings;
  return `<div class="idc"><div class="idh">${st.logo ? `<img src="${st.logo}" style="height:16px;width:auto;border:0;vertical-align:middle;margin-right:4px">` : ''}<b>${esc(st.name || 'কোচিং সেন্টার')}</b></div>
   <div class="idb">${s.photo ? `<img src="${s.photo}">` : '<div style="width:22mm;height:26mm;border:1px solid #999"></div>'}<div><b style="font-size:13px">${esc(s.name)}</b><br>আইডি: ${s.stdId}<br>ব্যাচ: ${esc(batchName(s.batchId))} · রোল: ${bn(s.roll || '')}<br>অভিভাবক: ${s.guardianPhone || ''}</div></div>
   <div class="idf">${esc(st.address || '')} ${st.phone ? '· ' + st.phone : ''}</div></div>`;
}
A.idCard = d => printHtml(`<div class="cardgrid">${idCardHtml(byId(S.students, d.id))}</div>`);
A.idCardsAll = () => {
  const list = S._shown || []; if (!list.length) return toast('তালিকা খালি', 1);
  printHtml(`<div class="cardgrid">${list.map(idCardHtml).join('')}</div>`);
};

function shiftModal() {
  const act = S.batches.filter(b => b.status !== 'inactive');
  const m = modal('ব্যাচ পরিবর্তন (শিক্ষার্থী নতুন ব্যাচে সরানো)', `<div class="grid">${SEL('যে ব্যাচ থেকে', 'from', S.batches.map(b => [b.id, b.name]), '', '— বাছাই —', 'required')}${SEL('যে ব্যাচে', 'to', act.map(b => [b.id, b.name]), '', '— বাছাই —', 'required')}</div>
   <label class="f"><span><input type="checkbox" name="roll" checked> নতুন ব্যাচে রোল পুরনো ক্রম অনুযায়ী নতুন করে বসবে</span></label>
   <div id="shl"></div>`, async (d, f) => {
    const ids = new FormData(f).getAll('sid'); if (!ids.length) throw new Error('শিক্ষার্থী বাছাই করুন'); if (d.from === d.to) throw new Error('একই ব্যাচ বাছাই করা হয়েছে');
    const dest = byId(S.batches, d.to); let mx = Math.max(0, ...S.students.filter(s => s.batchId === d.to).map(s => num(s.roll)));
    const list = ids.map(id => byId(S.students, id)).sort(byRoll);
    const items = list.map(s => { const data = { batchId: d.to }; if (d.roll) data.roll = ++mx; return { id: s.id, data } });
    saveMany('students', items, `ব্যাচ পরিবর্তন: ${batchName(d.from)} → ${batchName(d.to)} (${items.length} জন)`); toast(bn(items.length) + ' জন শিক্ষার্থী ' + (dest ? dest.name : '') + ' ব্যাচে সরানো হয়েছে');
  }, { wide: true, saveText: 'সরান' });
  $('[name=from]', m).onchange = e => {
    const l = S.students.filter(s => s.batchId === e.target.value && s.status !== 'inactive').sort(byRoll);
    $('#shl', m).innerHTML = `<div class="bar"><label><input type="checkbox" id="shall" checked> সবাই</label><span class="mut">${bn(l.length)} জন</span></div><div style="max-height:260px;overflow:auto;border:1px solid var(--b);border-radius:8px">${l.map(s => `<label class="arow" style="cursor:pointer"><span><input type="checkbox" name="sid" value="${s.id}" checked> ${bn(s.roll || '')} · ${esc(s.name)} <span class="mut">${s.stdId}</span></span></label>`).join('') || '<div class="arow mut">কোনো শিক্ষার্থী নেই</div>'}</div>`;
    $('#shall', m).onchange = ev => $$('[name=sid]', m).forEach(c => c.checked = ev.target.checked);
  };
}
A.shiftBatch = () => shiftModal();

P.students = () => {
  const lim = isTeacherRole();
  main().innerHTML = `<div class="bar">
   <input type="search" id="sq" placeholder="${lim ? 'নাম / আইডি দিয়ে খুঁজুন' : 'নাম / আইডি / মোবাইল দিয়ে খুঁজুন'}">
   <select id="sb">${opt(S.batches.map(b => [b.id, b.name]), '', 'সব ব্যাচ')}</select>
   <select id="ss">${opt([['active', 'সক্রিয়'], ['inactive', 'নিষ্ক্রিয়']], 'active', 'সব')}</select>
   ${has('admin', 'operator') ? '<button class="btn pri" data-act="newStudent">+ নতুন ভর্তি</button><button class="btn" data-act="shiftBatch">🔀 ব্যাচ পরিবর্তন</button>' : ''}
   ${lim ? '' : '<button class="btn" data-act="idCardsAll">🪪 আইডি কার্ড (তালিকা)</button>'}</div>
   <div id="scount" class="mut" style="margin-bottom:6px"></div><div id="stbl"></div>`;
  const draw = () => {
    const q = $('#sq').value.trim().toLowerCase(), b = $('#sb').value, st = $('#ss').value;
    const list = S.students.filter(s => (!b || s.batchId === b) && (!st || (s.status || 'active') === st) && (!q || [s.name, s.stdId, lim ? '' : s.guardianPhone, lim ? '' : s.phone].join(' ').toLowerCase().includes(q))).sort((x, y) => (x.batchId || '').localeCompare(y.batchId || '') || byRoll(x, y));
    S._shown = list; $('#scount').textContent = 'মোট: ' + bn(list.length) + ' জন';
    $('#stbl').innerHTML = lim ? TB('stt', ['আইডি', 'নাম', 'শ্রেণি', 'ব্যাচ', 'রোল'], list.map(s => [s.stdId, esc(s.name), ORDN[s.grade] ? ORDN[s.grade] + ' শ্রেণি' : esc(s.grade || ''), esc(batchName(s.batchId)), bn(s.roll || '')]))
      : TBAR('stt', 'শিক্ষার্থী তালিকা') + TB('stt', ['~ছবি', 'আইডি', 'নাম', 'শ্রেণি', 'ব্যাচ', 'রোল', 'অভিভাবকের মোবাইল', 'অবস্থা', '~'],
        list.map(s => ['~' + photoImg(s), s.stdId, esc(s.name), ORDN[s.grade] ? ORDN[s.grade] + ' শ্রেণি' : esc(s.grade || ''), esc(batchName(s.batchId)), bn(s.roll || ''), s.guardianPhone || '', (s.status || 'active') === 'active' ? '<span class="pill g">সক্রিয়</span>' : '<span class="pill">নিষ্ক্রিয়</span>',
          `~<button class="btn sm" data-act="viewStudent" data-id="${s.id}">প্রোফাইল</button> ${has('admin', 'operator') ? `<button class="btn sm" data-act="editStudent" data-id="${s.id}">এডিট</button>` : ''} <button class="btn sm" data-act="idCard" data-id="${s.id}">🪪</button>${has('admin') ? ` <button class="btn sm red" data-act="delStudent" data-id="${s.id}">✕</button>` : ''}`]));
  };
  ['sq', 'sb', 'ss'].forEach(i => $('#' + i).oninput = draw); draw(); S.refresh = draw;
};

const ATT_L = { P: 'উপস্থিত', A: 'অনুপস্থিত', L: 'ছুটি' };
P.student = async id => {
  const s = byId(S.students, id); if (!s) { main().innerHTML = '<div class="panel">শিক্ষার্থী পাওয়া যায়নি</div>'; return }
  const canFin = has('admin', 'accountant', 'operator');
  const [att, marks, exams, led] = await Promise.all([getAll('attendance', ['studentId', '==', id]), getAll('marks', ['studentId', '==', id]).catch(() => []), getAll('exams'), canFin ? getAll('ledger', ['studentId', '==', id]) : []]);
  const pres = att.filter(a => a.status === 'P').length, pct = att.length ? Math.round(pres / att.length * 100) : 0;
  const f = fin(canFin ? withVirtual(s, led) : led);
  const hist = marks.map(m => { const ex = byId(exams, m.examId); if (!ex) return null; const tot = Object.values(m.scores || {}).reduce((a, v) => a + num(v), 0); const full = (ex.subjects || []).reduce((a, x) => a + num(x.full), 0); return [esc(ex.name), fmtDate(ex.date), bn(tot) + ' / ' + bn(full)] }).filter(Boolean);
  main().innerHTML = `<div class="bar"><button class="btn" data-go="students">← তালিকা</button>${has('admin', 'operator') ? `<button class="btn" data-act="editStudent" data-id="${id}">এডিট</button>` : ''}<button class="btn" data-act="idCard" data-id="${id}">🪪 আইডি কার্ড</button></div>
  <div class="panel" style="display:flex;gap:14px;flex-wrap:wrap">${s.photo ? `<img src="${s.photo}" style="width:100px;height:124px;object-fit:cover;border-radius:8px">` : ''}
   <div><h2 style="margin:0">${esc(s.name)}</h2><div class="mut">আইডি: ${s.stdId} · ব্যাচ: ${esc(batchName(s.batchId))} · রোল: ${bn(s.roll || '')}</div>
   <div>অভিভাবক: ${esc(s.guardianName || '')} (${s.guardianPhone || ''})</div><div>শিক্ষার্থীর মোবাইল: ${(s.phone || '-')}</div><div>শ্রেণি: ${esc(s.grade || '-')} · ${esc(s.school || '')}</div><div>ঠিকানা: ${esc(s.address || '-')}</div><div>পূর্বের একাডেমিক তথ্য: ${esc(s.prev || '-')}</div></div></div>
  <div class="cards"><div class="card"><div class="n">${bn(pct)}%</div><div class="l">উপস্থিতি (${bn(pres)}/${bn(att.length)} দিন)</div></div>
  ${canFin ? `<div class="card ${f.due > 0 ? 'red' : ''}"><div class="n">${money(f.due)}</div><div class="l">বকেয়া</div></div><div class="card"><div class="n">${money(f.pd)}</div><div class="l">মোট জমা</div></div>` : ''}</div>
  <div class="panel"><h3>পরীক্ষার ইতিহাস</h3>${TB('sh1', ['পরীক্ষা', 'তারিখ', 'প্রাপ্ত নম্বর'], hist)}</div>
  <div class="panel"><h3>সাম্প্রতিক হাজিরা</h3>${TB('sh2', ['তারিখ', 'অবস্থা'], att.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30).map(a => [fmtDate(a.date), ATT_L[a.status]]))}</div>
  ${canFin ? `<div class="panel"><h3>ফি লেজার</h3>${TB('sh3', ['তারিখ', 'খাত', 'মাস', 'ধরন', 'পরিমাণ', 'ছাড়'], led.sort((a, b) => b.date.localeCompare(a.date)).map(r => [fmtDate(r.date), esc(r.head), r.month ? monthName(r.month) : '', LT(r), money(r.amount), r.discount ? money(r.discount) : '']))}</div>` : ''}`;
};

/* ================= batches & routine ================= */
const DAYS_FULL = ['শনিবার', 'রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার'];
const dayOfDate = d => ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'][new Date(d + 'T00:00:00').getDay()];
const isOffDay = (b, d) => !!((((b.routine || {}).days || {})[dayOfDate(d)]) || {}).off;
function batchForm(b = {}) {
  modal(b.id ? 'ব্যাচ সম্পাদনা' : 'নতুন ব্যাচ', `<div class="grid">${F('ব্যাচের নাম * (যেমন: ৩য় (ক))', 'name', b.name, 'text', 'required')}${F('শাখা/শিফট (যেমন: সকাল শাখা)', 'shift', b.shift)}${SEL('অবস্থা', 'status', [['active', 'চালু'], ['inactive', 'বন্ধ']], b.status || 'active')}</div>`,
    async d => { if (!d.name.trim()) throw new Error('নাম দিন'); save('batches', b.id, { name: d.name.trim(), shift: d.shift, status: d.status }) });
}
A.newBatch = () => batchForm(); A.editBatch = d => batchForm(byId(S.batches, d.id));
A.delBatch = d => { remove('batches', d.id, 'ব্যাচ মুছবেন? (শিক্ষার্থীরা থেকে যাবে, শুধু ব্যাচ মুছবে)') };
function routineForm(b) {
  const r = b.routine || {}, days = r.days || {};
  modal('ক্লাস রুটিন: ' + esc(b.name), `<div class="grid">${F('কার্যকর হওয়ার তারিখ', 'from', r.from || today(), 'date')}${F('ক্লাসের সময় (লেখা)', 'time', r.time || 'সকাল ১০:৪০টা - ০১:০০টা পর্যন্ত')}</div>${TA('রুটিনের নিচের নির্দেশনা (ঐচ্ছিক)', 'note', r.note)}
   <p class="mut">প্রতিদিনের ঘরে প্রতি লাইনে একটি করে বিষয় লিখুন (যেমন: গণিত, বাংলা, পরীক্ষা, ক্লাস:- ইংরেজি গ্রামার)। সাপ্তাহিক ছুটির দিনে "ছুটি" টিক দিন।</p>
   ${DAYS_FULL.map((dn, i) => { const x = days[dn] || { off: dn === 'শুক্রবার', cells: [] }; return `<div class="panel" style="padding:8px;margin-bottom:8px"><div class="bar" style="margin-bottom:4px"><b style="min-width:90px">${dn}</b><label><input type="checkbox" name="off${i}" ${x.off ? 'checked' : ''}> ছুটি</label></div><textarea name="cells${i}" rows="2" placeholder="প্রতি লাইনে একটি বিষয়">${esc((x.cells || []).join('\n'))}</textarea></div>` }).join('')}`,
    async d => { const nd = {}; DAYS_FULL.forEach((dn, i) => nd[dn] = { off: !!d['off' + i], cells: String(d['cells' + i] || '').split('\n').map(x => x.trim()).filter(Boolean) }); save('batches', b.id, { routine: { from: d.from, time: d.time, note: d.note, days: nd } }); toast('রুটিন সেভ হয়েছে') }, { wide: true });
}
A.editRoutine = d => routineForm(byId(S.batches, d.id));
const gcd = (a, b) => b ? gcd(b, a % b) : a;
function routineHtml(b, compact) {
  const r = b.routine || {}, days = r.days || {}, st = S.settings || {};
  if (!r.days) return '<div class="mut" style="padding:10px">এই ব্যাচের রুটিন এখনো দেওয়া হয়নি</div>';
  const counts = DAYS_FULL.filter(d => !(days[d] || {}).off).map(d => Math.max(1, ((days[d] || {}).cells || []).length));
  let N = counts.reduce((a, c) => a * c / gcd(a, c), 1); if (!isFinite(N) || N > 60) N = Math.max(1, ...counts);
  const T = 1 + N, ls = Math.max(1, Math.ceil(T / 2)), rs = Math.max(1, T - ls);
  const head = compact ? '' : `<div class="ph">${st.logo ? `<img src="${st.logo}" style="height:60px;float:left">` : ''}<b style="font-size:26px">${esc(st.name || '')}</b>${st.slogan ? `<div style="font-size:13px">“${esc(st.slogan)}”</div>` : ''}<div>${esc(st.address || '')}</div><div style="font-weight:600">${st.director ? 'পরিচালকঃ ' + esc(st.director) : ''}${st.phone ? ' , ' + st.phone : ''}</div></div>`;
  const rows = DAYS_FULL.map(dn => { const x = days[dn] || {}; if (x.off) return `<tr><td>${dn}</td><td colspan="${N}">ছুটি</td></tr>`; const c = (x.cells || []); if (!c.length) return `<tr><td>${dn}</td><td colspan="${N}"></td></tr>`; return `<tr><td>${dn}</td>${c.map(t => `<td colspan="${N / c.length}">${esc(t)}</td>`).join('')}</tr>` }).join('');
  return `${head}<table class="rt"><tr><td colspan="${ls}" style="font-size:16px">এই রুটিন ${fmtDate(r.from)} ইং<br>হতে কার্যকর হবে।</td><td colspan="${rs}" style="font-size:16px"><b>ক্লাস রুটিন</b><br>শ্রেণিঃ- ${esc(b.name)}</td></tr><tr><td>দিন/সময়</td><td colspan="${N}"><b>${esc(r.time || '')}</b></td></tr>${rows}</table>${r.note ? `<div class="rnote" style="margin-top:4px;font-size:${compact ? 12 : 14}px;white-space:pre-line">${esc(r.note)}</div>` : ''}`;
}
A.printRoutine = (d, el) => {
  const id = $('#rbs').value, one = d && d.one; const l = id === 'all' ? S.batches.filter(b => b.status !== 'inactive' && (b.routine || {}).days) : [byId(S.batches, id)].filter(Boolean); if (!l.length) return toast('রুটিন নেই', 1);
  if (one) return printHtml(`<style>@page{size:A4 landscape;margin:8mm}</style>` + l.map(b => `<div class="pb">${routineHtml(b)}</div>`).join(''));
  /* একই ব্যাচের রুটিন একটি A4 পাতায় ৪ কপি (২×২) */
  const css = `<style>@page{size:A4 landscape;margin:6mm}.r4{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:3mm;height:196mm}.r4>div{border:1px dashed #888;padding:2.5mm 3mm;overflow:hidden;box-sizing:border-box;display:flex;flex-direction:column}.r4 .ph{text-align:center;line-height:1.3;margin-bottom:1.5mm}.r4 .ph img{height:13mm!important}.r4 .ph b{font-size:18px!important}.r4 .ph div{font-size:10.5px!important}.r4 table{width:100%;border-collapse:collapse;flex:1}.r4 td,.r4 th{font-size:14px!important;padding:2.5px 3px!important;border:1px solid #000;text-align:center;line-height:1.3}.r4 .rnote{font-size:13.5px!important;line-height:1.45;margin-top:2mm!important}</style>`;
  printHtml(css + l.map(b => { const h = routineHtml(b); return `<div class="pb"><div class="r4">${[1, 2, 3, 4].map(() => `<div>${h}</div>`).join('')}</div></div>` }).join(''));
};
A.routineNotice = () => {
  const b = byId(S.batches, $('#rbs').value); if (!b || !(b.routine || {}).days) return toast('ব্যাচ বাছাই করুন', 1);
  const lines = DAYS_FULL.map(dn => { const x = b.routine.days[dn] || {}; return dn + ': ' + (x.off ? 'ছুটি' : (x.cells || []).join(' | ')) });
  save('notices', null, { title: 'ক্লাস রুটিন - ' + b.name, body: (b.routine.time || '') + '\n' + lines.join('\n'), audience: 'সবাই', date: today() }); toast('রুটিন নোটিশ বোর্ডে প্রকাশ হয়েছে');
};
P.batches = () => {
  const canEdit = has('admin');
  main().innerHTML = `<div class="tabs"><button class="tab ${isTeacherRole() ? '' : 'on'}" data-tab="b" ${isTeacherRole() ? 'hidden' : ''}>ব্যাচ</button><button class="tab ${isTeacherRole() ? 'on' : ''}" data-tab="r">ক্লাস রুটিন</button></div><div id="tabc"></div>`;
  const batchTab = () => {
    const draw = () => $('#tabc').innerHTML = (canEdit ? '<div class="bar"><button class="btn pri" data-act="newBatch">+ নতুন ব্যাচ</button></div>' : '') + TBAR('bt', 'ব্যাচ তালিকা') + TB('bt', ['ব্যাচ', 'শাখা', 'শিক্ষার্থী', 'সাপ্তাহিক ছুটি', '~'],
      S.batches.map(b => [esc(b.name), esc(b.shift || ''), bn(activeStudents().filter(s => s.batchId === b.id).length), DAYS_FULL.filter(d => (((b.routine || {}).days || {})[d] || {}).off).join(', ') || '-',
        canEdit ? `~<button class="btn sm" data-act="editBatch" data-id="${b.id}">এডিট</button> <button class="btn sm" data-act="editRoutine" data-id="${b.id}">📅 রুটিন</button> <button class="btn sm red" data-act="delBatch" data-id="${b.id}">✕</button>` : '~']));
    draw(); S.refresh = draw;
  };
  const routineTab = () => {
    S.refresh = null;
    $('#tabc').innerHTML = `<div class="bar"><select id="rbs">${opt([['all', 'সব ব্যাচ (প্রিন্টের জন্য)'], ...S.batches.filter(b => b.status !== 'inactive').map(b => [b.id, b.name])], '', undefined)}</select>${isTeacherRole() ? '' : '<button class="btn" data-act="printRoutine">🖨 প্রিন্ট (একপাতায় ৪ কপি)</button><button class="btn" data-act="printRoutine" data-one="1">🖨 ১ কপি</button>'}${has('admin', 'operator') ? '<button class="btn" data-act="routineNotice">📢 নোটিশ বোর্ডে</button>' : ''}</div><div id="rview"></div>`;
    const show = () => { const v = $('#rbs').value; const l = v === 'all' ? S.batches.filter(b => b.status !== 'inactive') : [byId(S.batches, v)].filter(Boolean); $('#rview').innerHTML = l.map(b => `<div class="panel" style="overflow-x:auto"><h3>${esc(b.name)}</h3>${routineHtml(b, true)}</div>`).join('') || '<div class="mut">কোনো ব্যাচ নেই</div>' };
    $('#rbs').onchange = show; show();
  };
  tabs(t => t === 'b' ? batchTab() : routineTab()); isTeacherRole() ? routineTab() : batchTab();
};

/* ================= attendance ================= */
let AT = null;
P.attendance = () => {
  main().innerHTML = `<div class="tabs"><button class="tab on" data-tab="e">হাজিরা এন্ট্রি</button><button class="tab" data-tab="r">মাসিক রিপোর্ট</button></div><div id="tabc"></div>`;
  tabs(t => t === 'e' ? attEntry() : attReport()); attEntry();
};
function attEntry() {
  $('#tabc').innerHTML = `<div class="bar"><select id="ab">${opt(S.batches.filter(b => b.status !== 'inactive').map(b => [b.id, b.name]), '', '— ব্যাচ বাছাই —')}</select><input type="date" id="ad" value="${today()}"><button class="btn pri" id="aload">লোড</button></div><div id="alist"></div>`;
  $('#aload').onclick = async () => {
    const d = $('#ad').value; if (!d) return toast('তারিখ দিন', 1); const bsel = $('#ab').value; if (!bsel) return toast('ব্যাচ বাছাই করুন', 1);
    const ex = (await getAll('attendance', ['date', '==', d])).filter(x => x.batchId === bsel); const prev = Object.fromEntries(ex.map(x => [x.studentId, x.status]));
    const groups = S.batches.filter(b => b.id === bsel).map(b => ({ b, studs: activeStudents().filter(s => s.batchId === b.id).sort(byRoll) })).filter(g => g.studs.length)
      .map(g => ({ ...g, off: isOffDay(g.b, d), had: g.studs.some(s => prev[s.id]) }));
    AT = { d, prev, groups };
    $('#alist').innerHTML = (isHol(d) ? `<div class="panel" style="border-color:#e0b252">🏖 এই দিন কোচিং ছুটি${holReason(d) ? ' — ' + esc(holReason(d)) : ''}</div>` : '') + `<div class="mut" style="margin-bottom:8px">${dayOfDate(d)}, ${fmtDate(d)} · <span id="acnt"></span></div>` + groups.map(g => {
      const hide = g.off && !g.had;
      return `<div class="panel" style="padding:0;overflow:hidden"><div class="arow" style="background:#eef4f1;font-weight:600"><span>${esc(g.b.name)} <span class="mut">(${bn(g.studs.length)} জন)</span>${g.off ? ' <span class="pill o">আজ সাপ্তাহিক ছুটি</span>' : ''}</span>
       <span>${hide ? `<button class="btn sm" data-act="attOpen" data-b="${g.b.id}">তবুও হাজিরা নিন</button>` : `<button class="btn sm" data-act="attAll" data-b="${g.b.id}" data-v="P">সবাই উপস্থিত</button> <button class="btn sm" data-act="attAll" data-b="${g.b.id}" data-v="A">সবাই অনুপস্থিত</button>`}</span></div>
       <div id="gb_${g.b.id}" ${hide ? 'hidden' : ''}>${g.studs.map(s => `<div class="arow"><span>${bn(s.roll || '')} · ${esc(s.name)}</span><div class="seg">${['P', 'A', 'L'].map(k => `<label class="k${k}"><input type="radio" name="s_${s.id}" value="${k}" ${(prev[s.id] || 'P') === k ? 'checked' : ''}>${ATT_L[k]}</label>`).join('')}</div></div>`).join('')}</div></div>`;
    }).join('') + (groups.length ? '<div class="acts"><button class="btn pri" data-act="attSave">হাজিরা সেভ করুন</button></div>' : '<div class="panel mut">কোনো শিক্ষার্থী নেই</div>');
    attCount(); $('#alist').onchange = attCount;
  };
}
function attCount() { const c = { P: 0, A: 0, L: 0 }; $$('#alist [id^=gb_]:not([hidden]) input:checked').forEach(i => c[i.value]++); const e = $('#acnt'); if (e) e.textContent = `উপস্থিত ${bn(c.P)} · অনুপস্থিত ${bn(c.A)} · ছুটি ${bn(c.L)}` }
A.attAll = d => { $$(`#gb_${d.b} input[type=radio]`).forEach(i => i.checked = i.value === d.v); attCount() };
A.attOpen = d => { $('#gb_' + d.b).hidden = false; const btn = $(`[data-act=attOpen][data-b="${d.b}"]`); if (btn) btn.remove(); attCount() };
A.attSave = () => {
  const { d, prev, groups } = AT; const items = [], newAbs = [];
  groups.forEach(g => { if ($('#gb_' + g.b.id).hidden) return; g.studs.forEach(s => { const v = ($(`input[name="s_${s.id}"]:checked`) || {}).value || 'P'; items.push({ id: `${d}_${s.id}`, data: { date: d, studentId: s.id, batchId: g.b.id, status: v } }); if (v === 'A' && prev[s.id] !== 'A') newAbs.push(s); prev[s.id] = v }) });
  if (!items.length) return toast('সংরক্ষণের মতো কিছু নেই', 1);
  saveMany('attendance', items, `${d} · ${groups[0].b.name} (${items.length} জন)`); toast('হাজিরা সেভ হয়েছে');
  if (newAbs.length && has('admin', 'operator', 'accountant') && ((S.settings || {}).autoSmsAbsent || ((S.sms || {}).url && confirm(`${bn(newAbs.length)} জন অনুপস্থিত। অভিভাবকদের SMS পাঠাবেন?`)))) {
    const tpl = S.settings.tplAbsent || 'আপনার সন্তান {name} আজ {date} ক্লাসে অনুপস্থিত ছিল। — {center}';
    queueSms(newAbs.map(s => ({ number: s.guardianPhone, name: s.name, message: fill(tpl, { name: s.name, date: fmtDate(d), batch: batchName(s.batchId), center: S.settings.name || '' }) })), 'absent');
  }
};
function attReport() {
  $('#tabc').innerHTML = `<div class="bar"><select id="rb">${opt(S.batches.map(b => [b.id, b.name]), '', '— ব্যাচ —')}</select><input type="month" id="rm" value="${monthNow()}"><button class="btn pri" id="rgo">রিপোর্ট</button></div><div id="rout"></div>`;
  $('#rgo').onclick = async () => {
    const b = $('#rb').value, m = $('#rm').value; if (!b) return toast('ব্যাচ বাছাই করুন', 1);
    const rows = (await getRange('attendance', m + '-01', m + '-31')).filter(x => x.batchId === b);
    const dates = [...new Set(rows.map(r => r.date))].sort(); const map = {}; rows.forEach(r => map[r.studentId + r.date] = r.status);
    const studs = S.students.filter(s => s.batchId === b && s.status !== 'inactive').sort(byRoll);
    const L = { P: 'প', A: 'অ', L: 'ছ' };
    $('#rout').innerHTML = TBAR('rtb', 'মাসিক উপস্থিতি রিপোর্ট - ' + batchName(b) + ' - ' + monthName(m)) + TB('rtb', ['রোল', 'নাম', ...dates.map(d => bn(d.slice(8))), 'উপস্থিত', 'অনুপস্থিত', 'ছুটি', 'হার'],
      studs.map(s => { const c = { P: 0, A: 0, L: 0 }; const cells = dates.map(d => { const v = map[s.id + d]; if (v) c[v]++; return v ? L[v] : '-' }); const tot = c.P + c.A + c.L; return [bn(s.roll || ''), esc(s.name), ...cells, bn(c.P), bn(c.A), bn(c.L), tot ? bn(Math.round(c.P / tot * 100)) + '%' : '-'] }));
  };
}

/* ================= fees ================= */
const FEE_HEADS = ['মাসিক ফি', 'ভর্তি ফি', 'কোর্স ফি', 'পরীক্ষার ফি', 'অন্যান্য'];
let FS = { sid: null, rows: [] };
function unpaidItems(rows) {
  const m = {};
  rows.forEach(r => { const k = r.head + '|' + (r.month || ''); const o = m[k] || (m[k] = { head: r.head, month: r.month || '', due: 0 }); if (r.type === 'charge') o.due += num(r.amount); else if (r.type === 'waiver') o.due -= num(r.amount); else o.due -= num(r.amount) + num(r.discount) });
  return Object.values(m).filter(o => o.due > 0.5).sort((a, b) => a.month.localeCompare(b.month) || a.head.localeCompare(b.head));
}
P.fees = () => {
  main().innerHTML = `<div class="bar"><input type="search" id="fq" placeholder="শিক্ষার্থীর নাম / আইডি / মোবাইল"><button class="btn" data-act="collRep">📄 আদায় তালিকা</button></div><div id="fres"></div><div id="fa"></div>`;
  $('#fq').oninput = e => {
    const q = e.target.value.trim().toLowerCase(); if (q.length < 1) { $('#fres').innerHTML = ''; return }
    $('#fres').innerHTML = `<div class="panel" style="padding:6px">${S.students.filter(s => [s.name, s.stdId, s.guardianPhone].join(' ').toLowerCase().includes(q)).slice(0, 8).map(s => `<div class="arow" style="cursor:pointer" data-act="pickStu" data-id="${s.id}"><span>${photoImg(s)} ${esc(s.name)} <span class="mut">${s.stdId} · ${esc(batchName(s.batchId))}</span></span><span class="btn sm">বাছাই</span></div>`).join('') || '<div class="mut">পাওয়া যায়নি</div>'}</div>`;
  };
};
A.pickStu = async d => {
  FS = { sid: d.id, rows: await getAll('ledger', ['studentId', '==', d.id]) };
  $('#fres').innerHTML = ''; $('#fq').value = ''; feeArea();
};
function lineHtml(l = {}) {
  return `<div class="pline" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:6px;align-items:end;margin-bottom:6px;padding-bottom:6px;border-bottom:1px dashed var(--b)">
   <label class="f" style="margin:0"><span>খাত</span><select name="head">${opt(FEE_HEADS.map(h => [h, h]), l.head || 'মাসিক ফি')}</select></label>
   <label class="f" style="margin:0"><span>মাস</span><input type="month" name="month" value="${esc(l.month ?? monthNow())}"></label>
   <label class="f" style="margin:0"><span>জমা (৳)</span><input type="number" name="amount" min="0" value="${l.amount ?? ''}"></label>
   <label class="f" style="margin:0"><span>ছাড় (৳)</span><input type="number" name="discount" min="0" value="${l.discount ?? 0}"></label>
   <button type="button" class="btn sm red" data-act="delLine" style="margin-bottom:10px">✕</button></div>`;
}
const readLines = () => $$('.pline').map(el => ({ head: $('[name=head]', el).value, month: $('[name=month]', el).value, amount: num($('[name=amount]', el).value), discount: num($('[name=discount]', el).value) }));
function lineTotal() { const l = readLines(); const e = $('#ptot'); if (e) e.textContent = 'মোট জমা: ' + money(l.reduce((a, x) => a + x.amount, 0)) + (l.some(x => x.discount) ? ' · ছাড়: ' + money(l.reduce((a, x) => a + x.discount, 0)) : '') }
A.addLine = () => { $('#plines').insertAdjacentHTML('beforeend', lineHtml({ head: 'মাসিক ফি' })); lineTotal() };
A.delLine = (d, el) => { if ($$('.pline').length > 1) el.closest('.pline').remove(); else $$('input[name=amount]')[0].value = ''; lineTotal() };
A.fillDue = () => { const un = unpaidItems(withVirtual(stu(FS.sid), FS.rows)); if (!un.length) return toast('কোনো বকেয়া নেই'); $('#plines').innerHTML = un.map(u => lineHtml({ head: u.head, month: u.month, amount: u.due })).join(''); lineTotal() };
function feeArea() {
  const s = stu(FS.sid), all = withVirtual(s, FS.rows), f = fin(all), canDel = has('admin'), un = unpaidItems(all);
  const rows = [...FS.rows].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const first = un.find(u => u.head === 'মাসিক ফি') || un[0];
  $('#fa').innerHTML = `<div class="panel"><h3>${esc(s.name)} <span class="mut">· ${s.stdId} · ${esc(batchName(s.batchId))}</span></h3>
   <div class="cards"><div class="card"><div class="n">${money(f.ch)}</div><div class="l">মোট ধার্য</div></div><div class="card"><div class="n">${money(f.pd)}</div><div class="l">মোট জমা</div></div><div class="card"><div class="n">${money(f.ds)}</div><div class="l">ছাড়/মওকুফ</div></div><div class="card ${f.due > 0 ? 'red' : ''}"><div class="n">${money(f.due)}</div><div class="l">বকেয়া</div></div></div>
   ${un.length ? `<div class="mut" style="margin-bottom:8px">বকেয়া: ${un.map(u => esc(u.head) + (u.month ? ' (' + monthName(u.month) + ')' : '') + ' ' + money(u.due)).join(' · ')}</div>` : ''}
   <form id="pform"><div id="plines">${lineHtml(first ? { head: first.head, month: first.month, amount: first.due } : { head: 'মাসিক ফি', month: monthNow(), amount: s.monthlyFee || '' })}</div>
   <div class="bar"><button type="button" class="btn sm" data-act="addLine">+ আরেকটি খাত/মাস যোগ</button>${un.length ? '<button type="button" class="btn sm" data-act="fillDue">সব বকেয়া যোগ করুন</button>' : ''}<b id="ptot" style="margin-left:auto"></b></div>
   <div class="grid">${SEL('পদ্ধতি', 'method', ['ক্যাশ', 'বিকাশ', 'নগদ', 'ব্যাংক'].map(x => [x, x]), 'ক্যাশ')}${F('তারিখ', 'date', today(), 'date')}${F('নোট', 'note')}</div>
   <button class="btn pri">💾 আদায় করুন ও একটি রসিদ</button> <button type="button" class="btn" data-act="addCharge">+ ফি ধার্য (কোর্স/পরীক্ষা)</button> <button type="button" class="btn" data-act="waive">🛑 মওকুফ / ছুটি</button></form></div>
   <div class="panel"><h3>লেজার</h3>${TB('fl', ['তারিখ', 'রসিদ', 'খাত', 'মাস', 'ধরন', 'পরিমাণ', 'ছাড়', '~'], rows.map(r => [fmtDate(r.date), r.receiptNo || '', esc(r.head), r.month ? monthName(r.month) : '', r.type === 'charge' ? '<span class="pill o">ধার্য</span>' : r.type === 'waiver' ? '<span class="pill">মওকুফ</span>' : '<span class="pill g">জমা</span>', money(r.amount), r.discount ? money(r.discount) : '',
     `~${r.type === 'payment' ? `<button class="btn sm" data-act="rcpt" data-no="${esc(r.receiptNo)}">🖨 রসিদ</button>` : ''}${canDel ? ` <button class="btn sm red" data-act="delLed" data-id="${r.id}">✕</button>` : ''}`]))}</div>`;
  $('#pform').oninput = lineTotal; lineTotal();
  $('#pform').onsubmit = e => {
    e.preventDefault(); const lines = readLines().filter(l => l.amount > 0 || l.discount > 0);
    if (!lines.length) return toast('পরিমাণ দিন', 1);
    const g = n => $(`#pform [name=${n}]`).value; const no = rcptNo();
    lines.forEach(l => { const row = { type: 'payment', studentId: FS.sid, head: l.head, month: l.month, amount: l.amount, discount: l.discount, method: g('method'), date: g('date'), note: g('note'), receiptNo: no, by: S.user.name }; row.id = save('ledger', null, row); FS.rows.push(row) });
    feeArea(); printReceipt(no); toast('আদায় সম্পন্ন (' + bn(lines.length) + 'টি খাত, একটি রসিদ)');
  };
}
function printReceipt(no) {
  const lines = FS.rows.filter(r => r.receiptNo === no && r.type === 'payment'); if (!lines.length) return; const r0 = lines[0];
  const s = stu(r0.studentId), f = fin(withVirtual(s, FS.rows.filter(x => x.studentId === r0.studentId))); const tot = lines.reduce((a, r) => a + num(r.amount), 0), ds = lines.reduce((a, r) => a + num(r.discount), 0);
  printHtml(centerHead('মানি রসিদ') + `<table style="width:100%"><tr><td>রসিদ নং: <b>${esc(no)}</b></td><td style="text-align:right">তারিখ: ${fmtDate(r0.date)}</td></tr></table>
   <p>শিক্ষার্থী: <b>${esc(s.name)}</b> · আইডি: ${s.stdId || ''} · ব্যাচ: ${esc(batchName(s.batchId))}</p>
   <table style="width:100%;border:1px solid #000"><tr><th>ক্রম</th><th>খাত</th><th>মাস</th><th>ছাড়</th><th>জমা</th></tr>${lines.map((r, i) => `<tr><td>${bn(i + 1)}</td><td>${esc(r.head)}</td><td>${r.month ? monthName(r.month) : ''}</td><td>${r.discount ? money(r.discount) : ''}</td><td>${money(r.amount)}</td></tr>`).join('')}<tr><th colspan="3">মোট</th><th>${ds ? money(ds) : ''}</th><th>${money(tot)}</th></tr></table>
   <p>পদ্ধতি: ${esc(r0.method || '')} · বর্তমান বকেয়া: <b>${money(f.due)}</b> ${r0.note ? '· নোট: ' + esc(r0.note) : ''}</p>${sigBlock('জমাদানকারী', 'গ্রহণকারী: ' + esc(r0.by || ''))}`);
}
A.rcpt = d => printReceipt(d.no);
A.delLed = d => { if (remove('ledger', d.id, 'এই এন্ট্রি মুছবেন?')) { FS.rows = FS.rows.filter(r => r.id !== d.id); feeArea() } };
A.addCharge = () => modal('নতুন ফি ধার্য', `${SEL('খাত', 'head', FEE_HEADS.map(h => [h, h]), 'কোর্স ফি')}${F('পরিমাণ', 'amount', '', 'number', 'required')}${F('মাস', 'month', monthNow(), 'month')}${F('নোট', 'note')}`,
  async d => { const row = { type: 'charge', studentId: FS.sid, head: d.head, month: d.month, amount: num(d.amount), date: today(), note: d.note }; row.id = save('ledger', null, row); FS.rows.push(row); feeArea() });
A.waive = () => modal('মওকুফ / ছুটি', `<p class="mut">কোনো মাসে শিক্ষার্থী না এলে বা ছাড় দিলে ঐ মাসের বকেয়া মওকুফ করুন।</p>${SEL('খাত', 'head', FEE_HEADS.map(h => [h, h]), 'মাসিক ফি')}${F('মাস', 'month', monthNow(), 'month', 'required')}${F('মওকুফের পরিমাণ (ফাঁকা হলে ঐ মাসের পুরো বকেয়া)', 'amount', '', 'number')}${F('কারণ', 'note', 'ছুটি')}<label class="f"><span><input type="checkbox" name="leave" checked> এই মাস ছুটি হিসেবে চিহ্নিত থাকবে (মাসিক ফি ধার্য হবে না)</span></label>`, async d => {
  const un = unpaidItems(withVirtual(stu(FS.sid), FS.rows)).find(u => u.head === d.head && u.month === d.month); const amt = d.amount !== '' ? num(d.amount) : (un ? un.due : 0);
  if (d.leave) { const lm = [...new Set([...((stu(FS.sid)).leaveMonths || []), d.month])]; save('students', FS.sid, { leaveMonths: lm }) }
  if (amt > 0) { const row = { type: 'waiver', studentId: FS.sid, head: d.head, month: d.month, amount: amt, date: today(), note: d.note || 'মওকুফ' }; row.id = save('ledger', null, row); FS.rows.push(row) }
  else if (!d.leave) throw new Error('মওকুফের মতো কোনো বকেয়া নেই');
  feeArea(); toast('মওকুফ/ছুটি সংরক্ষিত');
});
A.collRep = () => {
  $('#fres').innerHTML = ''; $('#fa').innerHTML = `<div class="panel"><div class="bar"><input type="date" id="c1" value="${today()}"><input type="date" id="c2" value="${today()}"><button class="btn pri" id="cgo">দেখুন</button></div><div id="cout"></div></div>`;
  $('#cgo').onclick = async () => {
    const rows = (await getRange('ledger', $('#c1').value, $('#c2').value)).filter(r => r.type === 'payment').sort((a, b) => a.date.localeCompare(b.date));
    const tot = rows.reduce((a, r) => a + num(r.amount), 0), ds = rows.reduce((a, r) => a + num(r.discount), 0);
    $('#cout').innerHTML = TBAR('ct', 'ফি আদায় তালিকা') + TB('ct', ['তারিখ', 'রসিদ', 'নাম', 'ব্যাচ', 'খাত', 'পদ্ধতি', 'ছাড়', 'জমা'], rows.map(r => { const s = stu(r.studentId); return [fmtDate(r.date), r.receiptNo || '', esc(s.name), esc(batchName(s.batchId)), esc(r.head), esc(r.method || ''), money(r.discount), money(r.amount)] }), `<tfoot><tr><td colspan="6">মোট (${bn(rows.length)}টি)</td><td>${money(ds)}</td><td>${money(tot)}</td></tr></tfoot>`);
  };
};

/* ================= dues ================= */
P.dues = async () => {
  main().innerHTML = `<div class="bar"><select id="db">${opt(S.batches.map(b => [b.id, b.name]), '', 'সব ব্যাচ')}</select><select id="dm">${opt([['1', '১ মাস+ বকেয়া'], ['2', '২ মাস+ বকেয়া'], ['3', '৩ মাস+ বকেয়া']], '', 'সব বকেয়া')}</select><button class="btn pri" data-act="dueSms">📨 দেখানো সবাইকে রিমাইন্ডার SMS</button></div><div id="dout">${loading}</div>`;
  const led = await getAll('ledger'); const by = {}; led.forEach(r => (by[r.studentId] = by[r.studentId] || []).push(r));
  const info = {}; activeStudents().forEach(s => { const rows = withVirtual(s, by[s.id] || []); const f = fin(rows), un = unpaidItems(rows); info[s.id] = { f, un, months: un.filter(u => u.head === 'মাসিক ফি').length } });
  const draw = () => {
    const b = $('#db').value, mm = num($('#dm').value);
    const list = activeStudents().filter(s => (!b || s.batchId === b) && info[s.id] && info[s.id].f.due > 0 && info[s.id].months >= mm).map(s => ({ s, f: info[s.id].f, un: info[s.id].un, months: info[s.id].months })).sort((x, y) => y.f.due - x.f.due);
    S._dues = list; const tot = list.reduce((a, x) => a + x.f.due, 0);
    $('#dout').innerHTML = TBAR('dt', 'বকেয়া তালিকা') + TB('dt', ['আইডি', 'নাম', 'ব্যাচ', 'অভিভাবকের মোবাইল', 'বকেয়ার বিবরণ', 'বকেয়া', '~'], list.map(({ s, f, un }) => [s.stdId, esc(s.name), esc(batchName(s.batchId)), s.guardianPhone || '', `<div style="white-space:normal;max-width:300px">${un.map(u => (u.month ? monthName(u.month) : '') + (u.head !== 'মাসিক ফি' ? ' ' + esc(u.head) : '')).join(', ')}</div>`, `<b style="color:var(--r)">${money(f.due)}</b>`, `~<button class="btn sm" data-act="dueOne" data-id="${s.id}">SMS</button>`]), `<tfoot><tr><td colspan="5">মোট বকেয়া (${bn(list.length)} জন)</td><td colspan="2">${money(tot)}</td></tr></tfoot>`);
  };
  $('#db').onchange = draw; $('#dm').onchange = draw; draw();
};
const dueMsg = (s, due) => fill(S.settings.tplDue || 'প্রিয় অভিভাবক, {name} এর বকেয়া {due} টাকা। অনুগ্রহ করে পরিশোধ করুন। — {center}', { name: s.name, due: bn(Math.round(due)), batch: batchName(s.batchId), center: S.settings.name || '' });
A.dueOne = d => { const x = (S._dues || []).find(y => y.s.id === d.id); if (x && confirm('SMS পাঠাবেন?')) queueSms([{ number: x.s.guardianPhone, name: x.s.name, message: dueMsg(x.s, x.f.due) }], 'due') };
A.dueSms = () => { const l = S._dues || []; if (!l.length) return toast('তালিকা খালি', 1); if (confirm(`${bn(l.length)} জন অভিভাবককে রিমাইন্ডার SMS পাঠাবেন?`)) queueSms(l.map(x => ({ number: x.s.guardianPhone, name: x.s.name, message: dueMsg(x.s, x.f.due) })), 'due') };
