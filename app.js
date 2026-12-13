'use strict';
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
const has = (...r) => r.includes(S.role);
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
function printHtml(html) {
  const pa = $('#printArea'); pa.innerHTML = html;
  const done = () => { pa.innerHTML = ''; window.removeEventListener('afterprint', done) };
  window.addEventListener('afterprint', done);
  setTimeout(() => window.print(), 150);
}
function centerHead(sub) {
  const s = S.settings || {};
  return `<div class="ph">${s.logo ? `<img src="${s.logo}">` : ''}<b>${esc(s.name || 'কোচিং সেন্টার')}</b><div style="font-size:12px">${esc(s.address || '')} ${s.phone ? '· মোবাইল: ' + bn(esc(s.phone)) : ''}</div>${sub ? `<div style="font-size:16px;font-weight:600;margin-top:4px">${sub}</div>` : ''}</div>`;
}
const sigBlock = (l1 = 'গ্রহীতার স্বাক্ষর', l2 = 'অধ্যক্ষ / পরিচালক') => `<div class="sig"><div>${l1}</div><div>${S.settings.sign ? `<img src="${S.settings.sign}">` : ''}${l2}${S.settings.director ? '<br>' + esc(S.settings.director) : ''}</div></div>`;
function printTable(id, name) {
  const t = cleanTable(id);
  printHtml(centerHead(esc(name)) + t.outerHTML + `<div style="font-size:11px;margin-top:8px">প্রিন্টের তারিখ: ${fmtDate(today())}</div>`);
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
async function getAll(name, ...wh) { let q = col(name); wh.forEach(w => q = q.where(...w)); const s = await q.get(); return s.docs.map(d => ({ id: d.id, ...d.data() })) }
const getRange = (name, a, b, f = 'date') => getAll(name, [f, '>=', a], [f, '<=', b]);
const byId = (arr, id) => arr.find(x => x.id === id);
const stu = id => byId(S.students, id) || { name: '(মুছে ফেলা)', id };
const batchName = id => (byId(S.batches, id) || {}).name || '-';
const staffName = id => (byId(S.staff, id) || {}).name || '-';
const activeStudents = () => S.students.filter(s => s.status !== 'inactive');
const werr = c => e => toast('সেভ ব্যর্থ (' + c + '): ' + e.message, 1);

function audit(action, coll, id, note) {
  if (!S.user || S.role === 'student' || coll === 'audit' || coll === 'smsLog') return;
  col('audit').add({ time: TS(), ts: new Date().toISOString(), user: S.user.name, role: S.role, action, coll, docId: id || '', note: note || '' }).catch(() => {});
}
// লেখা কখনো await করা হয় না: অফলাইনে লোকাল ক্যাশে সঙ্গে সঙ্গে সেভ হয়, নেট এলে সিঙ্ক হয়
function save(c, id, data) {
  const ref = id ? col(c).doc(id) : col(c).doc();
  ref.set({ ...data, updatedAt: TS(), updatedBy: S.user.name }, { merge: true }).catch(werr(c));
  audit(id ? 'আপডেট' : 'নতুন', c, ref.id);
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
function fin(rows) { let ch = 0, pd = 0, ds = 0; rows.forEach(r => { if (r.type === 'charge') ch += num(r.amount); else { pd += num(r.amount); ds += num(r.discount) } }); return { ch, pd, ds, due: ch - pd - ds } }
function finMap(ledger) { const m = {}; ledger.forEach(r => (m[r.studentId] = m[r.studentId] || []).push(r)); Object.keys(m).forEach(k => m[k] = fin(m[k])); return m }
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
  ['attendance', '✅', 'হাজিরা', ['admin', 'operator', 'teacher']],
  ['fees', '💰', 'ফি কালেকশন', ['admin', 'accountant', 'operator']],
  ['dues', '📋', 'বকেয়া ও রিমাইন্ডার', ['admin', 'accountant', 'operator']],
  ['expenses', '🧾', 'আয়-ব্যয় ও ভাউচার', ['admin', 'accountant']],
  ['finreport', '📊', 'আর্থিক রিপোর্ট', ['admin', 'accountant']],
  ['staff', '👨‍🏫', 'শিক্ষক / স্টাফ', ['admin']],
  ['payroll', '💵', 'বেতন / পে-রোল', ['admin', 'accountant']],
  ['staffatt', '🕘', 'স্টাফ হাজিরা ও ছুটি', ['admin']],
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
  const yy = today().slice(2, 4);
  const nums = S.students.map(s => +String(s.stdId || '').slice(2)).filter(n => n > 0);
  return yy + String(Math.max(0, ...nums) + 1).padStart(4, '0');
}
function studentForm(s = {}) {
  const isNew = !s.id;
  const body = `<div class="grid">
   ${F('শিক্ষার্থীর নাম *', 'name', s.name, 'text', 'required')}
   ${F('অভিভাবকের নাম', 'guardianName', s.guardianName)}
   ${F('অভিভাবকের মোবাইল *', 'guardianPhone', s.guardianPhone, 'tel', 'required')}
   ${F('শিক্ষার্থীর মোবাইল', 'phone', s.phone, 'tel')}
   ${F('শ্রেণি', 'grade', s.grade)}
   ${F('বিদ্যালয়/কলেজ', 'school', s.school)}
   ${SEL('ব্যাচ *', 'batchId', S.batches.filter(b => b.status !== 'inactive').map(b => [b.id, b.name]), s.batchId, '— বাছাই —', 'required')}
   ${F('রোল', 'roll', s.roll, 'number')}
   ${F('ভর্তির তারিখ', 'admissionDate', s.admissionDate || today(), 'date')}
   ${F('মাসিক ফি', 'monthlyFee', s.monthlyFee ?? '', 'number')}
   ${F('মাসিক ছাড় (টাকা)', 'discount', s.discount ?? 0, 'number')}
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
    const data = { name: d.name.trim(), guardianName: d.guardianName, guardianPhone: d.guardianPhone, phone: d.phone, grade: d.grade, school: d.school, batchId: d.batchId, roll: d.roll, admissionDate: d.admissionDate, monthlyFee: num(d.monthlyFee), discount: num(d.discount), status: d.status, address: d.address, prev: d.prev, photo: d.photo };
    if (isNew) {
      data.stdId = nextStdId();
      const id = save('students', null, data);
      if (num(d.admissionFee) > 0) save('ledger', null, { type: 'charge', studentId: id, head: 'ভর্তি ফি', month: d.admissionDate.slice(0, 7), amount: num(d.admissionFee), date: d.admissionDate });
      toast('ভর্তি সম্পন্ন। আইডি: ' + bn(data.stdId));
    } else save('students', s.id, data);
  }, { wide: true });
  $('#ph', m).onchange = async e => { if (!e.target.files[0]) return; const u = await shrinkImage(e.target.files[0], 240, 300); $('[name=photo]', m).value = u; const v = $('#phv', m); v.src = u; v.style.display = '' };
  const bsel = $('[name=batchId]', m);
  bsel.onchange = () => {
    const b = byId(S.batches, bsel.value); if (!b) return;
    const mf = $('[name=monthlyFee]', m); if (!mf.value) mf.value = b.monthlyFee || '';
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
   <div class="idb">${s.photo ? `<img src="${s.photo}">` : '<div style="width:22mm;height:26mm;border:1px solid #999"></div>'}<div><b style="font-size:13px">${esc(s.name)}</b><br>আইডি: ${bn(s.stdId)}<br>ব্যাচ: ${esc(batchName(s.batchId))} · রোল: ${bn(s.roll || '')}<br>অভিভাবক: ${bn(s.guardianPhone || '')}</div></div>
   <div class="idf">${esc(st.address || '')} ${st.phone ? '· ' + bn(st.phone) : ''}</div></div>`;
}
A.idCard = d => printHtml(`<div class="cardgrid">${idCardHtml(byId(S.students, d.id))}</div>`);
A.idCardsAll = () => {
  const list = S._shown || []; if (!list.length) return toast('তালিকা খালি', 1);
  printHtml(`<div class="cardgrid">${list.map(idCardHtml).join('')}</div>`);
};

P.students = () => {
  main().innerHTML = `<div class="bar">
   <input type="search" id="sq" placeholder="নাম / আইডি / মোবাইল দিয়ে খুঁজুন">
   <select id="sb">${opt(S.batches.map(b => [b.id, b.name]), '', 'সব ব্যাচ')}</select>
   <select id="ss">${opt([['active', 'সক্রিয়'], ['inactive', 'নিষ্ক্রিয়']], 'active', 'সব')}</select>
   ${has('admin', 'operator') ? '<button class="btn pri" data-act="newStudent">+ নতুন ভর্তি</button>' : ''}
   <button class="btn" data-act="idCardsAll">🪪 আইডি কার্ড (তালিকা)</button></div>
   <div id="scount" class="mut" style="margin-bottom:6px"></div><div id="stbl"></div>`;
  const draw = () => {
    const q = $('#sq').value.trim().toLowerCase(), b = $('#sb').value, st = $('#ss').value;
    const list = S.students.filter(s => (!b || s.batchId === b) && (!st || (s.status || 'active') === st) && (!q || [s.name, s.stdId, s.guardianPhone, s.phone].join(' ').toLowerCase().includes(q))).sort((x, y) => (x.batchId || '').localeCompare(y.batchId || '') || byRoll(x, y));
    S._shown = list; $('#scount').textContent = 'মোট: ' + bn(list.length) + ' জন';
    $('#stbl').innerHTML = TBAR('stt', 'শিক্ষার্থী তালিকা') + TB('stt', ['~ছবি', 'আইডি', 'নাম', 'ব্যাচ', 'রোল', 'অভিভাবকের মোবাইল', 'অবস্থা', '~'],
      list.map(s => ['~' + photoImg(s), bn(s.stdId), esc(s.name), esc(batchName(s.batchId)), bn(s.roll || ''), bn(s.guardianPhone || ''), (s.status || 'active') === 'active' ? '<span class="pill g">সক্রিয়</span>' : '<span class="pill">নিষ্ক্রিয়</span>',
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
  const f = fin(led);
  const hist = marks.map(m => { const ex = byId(exams, m.examId); if (!ex) return null; const tot = Object.values(m.scores || {}).reduce((a, v) => a + num(v), 0); const full = (ex.subjects || []).reduce((a, x) => a + num(x.full), 0); return [esc(ex.name), fmtDate(ex.date), bn(tot) + ' / ' + bn(full)] }).filter(Boolean);
  main().innerHTML = `<div class="bar"><button class="btn" data-go="students">← তালিকা</button>${has('admin', 'operator') ? `<button class="btn" data-act="editStudent" data-id="${id}">এডিট</button>` : ''}<button class="btn" data-act="idCard" data-id="${id}">🪪 আইডি কার্ড</button></div>
  <div class="panel" style="display:flex;gap:14px;flex-wrap:wrap">${s.photo ? `<img src="${s.photo}" style="width:100px;height:124px;object-fit:cover;border-radius:8px">` : ''}
   <div><h2 style="margin:0">${esc(s.name)}</h2><div class="mut">আইডি: ${bn(s.stdId)} · ব্যাচ: ${esc(batchName(s.batchId))} · রোল: ${bn(s.roll || '')}</div>
   <div>অভিভাবক: ${esc(s.guardianName || '')} (${bn(s.guardianPhone || '')})</div><div>শিক্ষার্থীর মোবাইল: ${bn(s.phone || '-')}</div><div>শ্রেণি: ${esc(s.grade || '-')} · ${esc(s.school || '')}</div><div>ঠিকানা: ${esc(s.address || '-')}</div><div>পূর্বের একাডেমিক তথ্য: ${esc(s.prev || '-')}</div></div></div>
  <div class="cards"><div class="card"><div class="n">${bn(pct)}%</div><div class="l">উপস্থিতি (${bn(pres)}/${bn(att.length)} দিন)</div></div>
  ${canFin ? `<div class="card ${f.due > 0 ? 'red' : ''}"><div class="n">${money(f.due)}</div><div class="l">বকেয়া</div></div><div class="card"><div class="n">${money(f.pd)}</div><div class="l">মোট জমা</div></div>` : ''}</div>
  <div class="panel"><h3>পরীক্ষার ইতিহাস</h3>${TB('sh1', ['পরীক্ষা', 'তারিখ', 'প্রাপ্ত নম্বর'], hist)}</div>
  <div class="panel"><h3>সাম্প্রতিক হাজিরা</h3>${TB('sh2', ['তারিখ', 'অবস্থা'], att.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30).map(a => [fmtDate(a.date), ATT_L[a.status]]))}</div>
  ${canFin ? `<div class="panel"><h3>ফি লেজার</h3>${TB('sh3', ['তারিখ', 'খাত', 'মাস', 'ধরন', 'পরিমাণ', 'ছাড়'], led.sort((a, b) => b.date.localeCompare(a.date)).map(r => [fmtDate(r.date), esc(r.head), r.month ? monthName(r.month) : '', r.type === 'charge' ? 'ধার্য' : 'জমা', money(r.amount), r.discount ? money(r.discount) : '']))}</div>` : ''}`;
};

/* ================= batches & routine ================= */
function batchForm(b = {}) {
  const days = b.days || [];
  modal(b.id ? 'ব্যাচ সম্পাদনা' : 'নতুন ব্যাচ', `<div class="grid">${F('ব্যাচের নাম *', 'name', b.name, 'text', 'required')}${F('শ্রেণি', 'className', b.className)}${F('বিষয়', 'subject', b.subject)}
   ${SEL('শিক্ষক', 'teacherId', S.staff.filter(x => x.status !== 'inactive').map(x => [x.id, x.name]), b.teacherId, '— নেই —')}${F('ক্লাসরুম', 'room', b.room)}${F('শুরুর সময়', 'startTime', b.startTime, 'time')}${F('শেষের সময়', 'endTime', b.endTime, 'time')}${F('মাসিক ফি', 'monthlyFee', b.monthlyFee ?? '', 'number')}
   ${SEL('অবস্থা', 'status', [['active', 'চালু'], ['inactive', 'বন্ধ']], b.status || 'active')}</div>
   <div class="f"><span>ক্লাসের দিন</span>${DAYS.map(dn => `<label style="margin-right:10px"><input type="checkbox" name="days" value="${dn}" ${days.includes(dn) ? 'checked' : ''}> ${dn}</label>`).join('')}</div>`,
    async (d, f) => { if (!d.name.trim()) throw new Error('নাম দিন'); save('batches', b.id, { teacherName: d.teacherId ? staffName(d.teacherId) : '', name: d.name.trim(), className: d.className, subject: d.subject, teacherId: d.teacherId, room: d.room, startTime: d.startTime, endTime: d.endTime, monthlyFee: num(d.monthlyFee), status: d.status, days: new FormData(f).getAll('days') }) });
}
A.newBatch = () => batchForm(); A.editBatch = d => batchForm(byId(S.batches, d.id));
A.delBatch = d => { remove('batches', d.id, 'ব্যাচ মুছবেন?') };
const t12 = t => { if (!t) return ''; let [h, m] = t.split(':').map(Number); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return bn(h + ':' + String(m).padStart(2, '0')) + ' ' + ap };
A.routineNotice = () => {
  const lines = []; DAYS.forEach(dn => { S.batches.filter(b => b.status !== 'inactive' && (b.days || []).includes(dn)).sort((a, b) => (a.startTime || '').localeCompare(b.startTime || '')).forEach(b => lines.push(`${dn}: ${b.name} ${t12(b.startTime)}-${t12(b.endTime)} ${b.room ? '(' + b.room + ')' : ''}`)) });
  save('notices', null, { title: 'ক্লাস রুটিন', body: lines.join('\n'), audience: 'সবাই', date: today() }); toast('রুটিন নোটিশ বোর্ডে প্রকাশ হয়েছে');
};
P.batches = () => {
  main().innerHTML = `<div class="tabs"><button class="tab on" data-tab="b">ব্যাচ</button><button class="tab" data-tab="r">ক্লাস রুটিন</button></div><div id="tabc"></div>`;
  const batchTab = () => {
    const draw = () => $('#tabc').innerHTML = (has('admin') ? '<div class="bar"><button class="btn pri" data-act="newBatch">+ নতুন ব্যাচ</button></div>' : '') + TBAR('bt', 'ব্যাচ তালিকা') + TB('bt', ['ব্যাচ', 'শ্রেণি', 'বিষয়', 'শিক্ষক', 'রুম', 'দিন', 'সময়', 'মাসিক ফি', 'শিক্ষার্থী', '~'],
      S.batches.map(b => [esc(b.name), esc(b.className || ''), esc(b.subject || ''), esc(btName(b)), esc(b.room || ''), (b.days || []).join(', '), t12(b.startTime) + (b.endTime ? ' - ' + t12(b.endTime) : ''), money(b.monthlyFee), bn(activeStudents().filter(s => s.batchId === b.id).length),
        has('admin') ? `~<button class="btn sm" data-act="editBatch" data-id="${b.id}">এডিট</button> <button class="btn sm red" data-act="delBatch" data-id="${b.id}">✕</button>` : '~']));
    draw(); S.refresh = draw;
  };
  const routineTab = () => {
    S.refresh = null;
    $('#tabc').innerHTML = (has('admin', 'operator') ? '<div class="bar"><button class="btn pri" data-act="routineNotice">📢 নোটিশ বোর্ডে প্রকাশ</button></div>' : '') + TBAR('rt', 'ক্লাস রুটিন') + TB('rt', ['বার', 'সময়', 'ব্যাচ', 'বিষয়', 'শিক্ষক', 'রুম'],
      DAYS.flatMap(dn => S.batches.filter(b => b.status !== 'inactive' && (b.days || []).includes(dn)).sort((a, b) => (a.startTime || '').localeCompare(b.startTime || '')).map(b => [dn, t12(b.startTime) + (b.endTime ? ' - ' + t12(b.endTime) : ''), esc(b.name), esc(b.subject || ''), esc(btName(b)), esc(b.room || '')])));
  };
  tabs(t => t === 'b' ? batchTab() : routineTab()); batchTab();
};

/* ================= attendance ================= */
let AT = null;
P.attendance = () => {
  main().innerHTML = `<div class="tabs"><button class="tab on" data-tab="e">হাজিরা এন্ট্রি</button><button class="tab" data-tab="r">মাসিক রিপোর্ট</button></div><div id="tabc"></div>`;
  tabs(t => t === 'e' ? attEntry() : attReport()); attEntry();
};
function attEntry() {
  $('#tabc').innerHTML = `<div class="bar"><input type="date" id="ad" value="${today()}"><select id="ab">${opt(S.batches.filter(b => b.status !== 'inactive').map(b => [b.id, b.name]), '', '— ব্যাচ —')}</select><button class="btn pri" id="aload">লোড</button></div><div id="alist"></div>`;
  $('#aload').onclick = async () => {
    const d = $('#ad').value, b = $('#ab').value; if (!b || !d) return toast('তারিখ ও ব্যাচ বাছাই করুন', 1);
    const studs = activeStudents().filter(s => s.batchId === b).sort(byRoll);
    const ex = (await getAll('attendance', ['date', '==', d])).filter(x => x.batchId === b);
    const prev = Object.fromEntries(ex.map(x => [x.studentId, x.status]));
    AT = { d, b, prev, studs };
    $('#alist').innerHTML = `<div class="bar"><button class="btn sm" data-act="attAll" data-v="P">সবাই উপস্থিত</button><button class="btn sm" data-act="attAll" data-v="A">সবাই অনুপস্থিত</button><span id="acnt" class="mut"></span></div>
     <div style="border:1px solid var(--b);border-radius:10px;overflow:hidden">${studs.map(s => `<div class="arow"><span>${bn(s.roll || '')} · ${esc(s.name)}</span><div class="seg">${['P', 'A', 'L'].map(k => `<label class="k${k}"><input type="radio" name="s_${s.id}" value="${k}" ${(prev[s.id] || 'P') === k ? 'checked' : ''}>${ATT_L[k]}</label>`).join('')}</div></div>`).join('') || '<div class="arow mut">এই ব্যাচে কোনো শিক্ষার্থী নেই</div>'}</div>
     ${studs.length ? '<div class="acts"><button class="btn pri" data-act="attSave">সেভ করুন</button></div>' : ''}`;
    attCount(); $('#alist').onchange = attCount;
  };
}
function attCount() { const c = { P: 0, A: 0, L: 0 }; $$('#alist input:checked').forEach(i => c[i.value]++); const e = $('#acnt'); if (e) e.textContent = `উপস্থিত ${bn(c.P)} · অনুপস্থিত ${bn(c.A)} · ছুটি ${bn(c.L)}` }
A.attAll = d => { $$('#alist input[type=radio]').forEach(i => i.checked = i.value === d.v); attCount() };
A.attSave = () => {
  const { d, b, prev, studs } = AT; const items = [], newAbs = [];
  studs.forEach(s => { const v = ($(`input[name="s_${s.id}"]:checked`) || {}).value || 'P'; items.push({ id: `${d}_${s.id}`, data: { date: d, studentId: s.id, batchId: b, status: v } }); if (v === 'A' && prev[s.id] !== 'A') newAbs.push(s) });
  saveMany('attendance', items, `${d} · ${batchName(b)}`); toast('হাজিরা সেভ হয়েছে');
  Object.assign(AT.prev, Object.fromEntries(items.map(i => [i.data.studentId, i.data.status])));
  if (newAbs.length && S.settings.autoSmsAbsent && has('admin', 'operator', 'accountant')) {
    const tpl = S.settings.tplAbsent || 'আপনার সন্তান {name} আজ {date} ক্লাসে অনুপস্থিত ছিল। — {center}';
    queueSms(newAbs.map(s => ({ number: s.guardianPhone, name: s.name, message: fill(tpl, { name: s.name, date: fmtDate(d), batch: batchName(b), center: S.settings.name || '' }) })), 'absent');
  } else if (newAbs.length && has('admin', 'operator', 'accountant') && (S.sms || {}).url) {
    if (confirm(`${bn(newAbs.length)} জন অনুপস্থিত। অভিভাবকদের SMS পাঠাবেন?`)) {
      const tpl = S.settings.tplAbsent || 'আপনার সন্তান {name} আজ {date} ক্লাসে অনুপস্থিত ছিল। — {center}';
      queueSms(newAbs.map(s => ({ number: s.guardianPhone, name: s.name, message: fill(tpl, { name: s.name, date: fmtDate(d), batch: batchName(b), center: S.settings.name || '' }) })), 'absent');
    }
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
P.fees = () => {
  main().innerHTML = `<div class="bar"><input type="search" id="fq" placeholder="শিক্ষার্থীর নাম / আইডি / মোবাইল"><button class="btn" data-act="genMonthly">⚙ মাসিক ফি জেনারেট</button><button class="btn" data-act="collRep">📄 আদায় তালিকা</button></div><div id="fres"></div><div id="fa"></div>`;
  $('#fq').oninput = e => {
    const q = e.target.value.trim().toLowerCase(); if (q.length < 1) { $('#fres').innerHTML = ''; return }
    $('#fres').innerHTML = `<div class="panel" style="padding:6px">${S.students.filter(s => [s.name, s.stdId, s.guardianPhone].join(' ').toLowerCase().includes(q)).slice(0, 8).map(s => `<div class="arow" style="cursor:pointer" data-act="pickStu" data-id="${s.id}"><span>${photoImg(s)} ${esc(s.name)} <span class="mut">${bn(s.stdId)} · ${esc(batchName(s.batchId))}</span></span><span class="btn sm">বাছাই</span></div>`).join('') || '<div class="mut">পাওয়া যায়নি</div>'}</div>`;
  };
};
A.pickStu = async d => {
  FS = { sid: d.id, rows: await getAll('ledger', ['studentId', '==', d.id]) };
  $('#fres').innerHTML = ''; $('#fq').value = ''; feeArea();
};
function feeArea() {
  const s = stu(FS.sid), f = fin(FS.rows), canDel = has('admin');
  const rows = [...FS.rows].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  $('#fa').innerHTML = `<div class="panel"><h3>${esc(s.name)} <span class="mut">· ${bn(s.stdId)} · ${esc(batchName(s.batchId))}</span></h3>
   <div class="cards"><div class="card"><div class="n">${money(f.ch)}</div><div class="l">মোট ধার্য</div></div><div class="card"><div class="n">${money(f.pd)}</div><div class="l">মোট জমা</div></div><div class="card"><div class="n">${money(f.ds)}</div><div class="l">মোট ছাড়</div></div><div class="card ${f.due > 0 ? 'red' : ''}"><div class="n">${money(f.due)}</div><div class="l">বকেয়া</div></div></div>
   <form id="pform"><div class="grid">${SEL('খাত', 'head', FEE_HEADS.map(h => [h, h]), 'মাসিক ফি')}${F('মাস', 'month', monthNow(), 'month')}${F('জমার পরিমাণ', 'amount', Math.max(0, f.due), 'number', 'required min="0"')}${F('ছাড় (Discount)', 'discount', 0, 'number')}
   ${SEL('পদ্ধতি', 'method', ['ক্যাশ', 'বিকাশ', 'নগদ', 'ব্যাংক'].map(x => [x, x]), 'ক্যাশ')}${F('তারিখ', 'date', today(), 'date')}${F('নোট', 'note')}</div>
   <button class="btn pri">💾 আদায় করুন ও রসিদ</button> <button type="button" class="btn" data-act="addCharge">+ নতুন ফি ধার্য (কোর্স/পরীক্ষা)</button></form></div>
   <div class="panel"><h3>লেজার</h3>${TB('fl', ['তারিখ', 'রসিদ', 'খাত', 'মাস', 'ধরন', 'পরিমাণ', 'ছাড়', '~'], rows.map(r => [fmtDate(r.date), r.receiptNo || '', esc(r.head), r.month ? monthName(r.month) : '', r.type === 'charge' ? '<span class="pill o">ধার্য</span>' : '<span class="pill g">জমা</span>', money(r.amount), r.discount ? money(r.discount) : '',
     `~${r.type === 'payment' ? `<button class="btn sm" data-act="rcpt" data-id="${r.id}">🖨 রসিদ</button>` : ''}${canDel ? ` <button class="btn sm red" data-act="delLed" data-id="${r.id}">✕</button>` : ''}`]))}</div>`;
  $('#pform').onsubmit = e => {
    e.preventDefault(); const d = fd(e.target);
    if (num(d.amount) <= 0 && num(d.discount) <= 0) return toast('পরিমাণ দিন', 1);
    const row = { type: 'payment', studentId: FS.sid, head: d.head, month: d.month, amount: num(d.amount), discount: num(d.discount), method: d.method, date: d.date, note: d.note, receiptNo: rcptNo(), by: S.user.name };
    row.id = save('ledger', null, row); FS.rows.push(row); feeArea(); printReceipt(row); toast('আদায় সম্পন্ন');
  };
}
function printReceipt(r) {
  const s = stu(r.studentId), f = fin(FS.rows.filter(x => x.studentId === r.studentId));
  printHtml(centerHead('মানি রসিদ') + `<table style="width:100%"><tr><td>রসিদ নং: <b>${esc(r.receiptNo)}</b></td><td style="text-align:right">তারিখ: ${fmtDate(r.date)}</td></tr></table>
   <p>শিক্ষার্থী: <b>${esc(s.name)}</b> · আইডি: ${bn(s.stdId || '')} · ব্যাচ: ${esc(batchName(s.batchId))}</p>
   <table style="width:100%;border:1px solid #000"><tr><th>খাত</th><th>মাস</th><th>পদ্ধতি</th><th>ছাড়</th><th>জমা</th></tr><tr><td>${esc(r.head)}</td><td>${r.month ? monthName(r.month) : ''}</td><td>${esc(r.method || '')}</td><td>${money(r.discount)}</td><td><b>${money(r.amount)}</b></td></tr></table>
   <p>বর্তমান বকেয়া: <b>${money(f.due)}</b> ${r.note ? '· নোট: ' + esc(r.note) : ''}</p>${sigBlock('জমাদানকারী', 'গ্রহণকারী: ' + esc(r.by || ''))}`);
}
A.rcpt = d => printReceipt(FS.rows.find(r => r.id === d.id));
A.delLed = d => { if (remove('ledger', d.id, 'এই এন্ট্রি মুছবেন?')) { FS.rows = FS.rows.filter(r => r.id !== d.id); feeArea() } };
A.addCharge = () => modal('নতুন ফি ধার্য', `${SEL('খাত', 'head', FEE_HEADS.map(h => [h, h]), 'কোর্স ফি')}${F('পরিমাণ', 'amount', '', 'number', 'required')}${F('মাস', 'month', monthNow(), 'month')}${F('নোট', 'note')}`,
  async d => { const row = { type: 'charge', studentId: FS.sid, head: d.head, month: d.month, amount: num(d.amount), date: today(), note: d.note }; row.id = save('ledger', null, row); FS.rows.push(row); feeArea() });
A.genMonthly = () => modal('মাসিক ফি জেনারেট', `<p class="mut">সক্রিয় সব শিক্ষার্থীর জন্য মাসিক ফি (ফি − ছাড়) ধার্য হবে। যাদের আগে থেকেই ধার্য আছে তারা বাদ যাবে।</p>${F('মাস', 'month', monthNow(), 'month', 'required')}`, async d => {
  const ex = await getAll('ledger', ['head', '==', 'মাসিক ফি']); const done = new Set(ex.filter(r => r.type === 'charge' && r.month === d.month).map(r => r.studentId));
  const items = activeStudents().filter(s => !done.has(s.id) && num(s.monthlyFee) - num(s.discount) > 0).map(s => ({ data: { type: 'charge', studentId: s.id, head: 'মাসিক ফি', month: d.month, amount: num(s.monthlyFee) - num(s.discount), date: today(), auto: true } }));
  if (!items.length) { toast('নতুন কোনো ধার্য হয়নি (সবার আগে থেকেই আছে)'); return }
  saveMany('ledger', items, 'মাসিক ফি ' + d.month); toast(bn(items.length) + ' জনের মাসিক ফি ধার্য হয়েছে');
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
  main().innerHTML = `<div class="bar"><select id="db">${opt(S.batches.map(b => [b.id, b.name]), '', 'সব ব্যাচ')}</select><button class="btn pri" data-act="dueSms">📨 দেখানো সবাইকে রিমাইন্ডার SMS</button></div><div id="dout">${loading}</div>`;
  const led = await getAll('ledger'); const fm = finMap(led);
  const draw = () => {
    const b = $('#db').value;
    const list = activeStudents().filter(s => (!b || s.batchId === b) && (fm[s.id] || { due: 0 }).due > 0).map(s => ({ s, f: fm[s.id] })).sort((x, y) => y.f.due - x.f.due);
    S._dues = list; const tot = list.reduce((a, x) => a + x.f.due, 0);
    $('#dout').innerHTML = TBAR('dt', 'বকেয়া তালিকা') + TB('dt', ['আইডি', 'নাম', 'ব্যাচ', 'অভিভাবকের মোবাইল', 'ধার্য', 'জমা+ছাড়', 'বকেয়া', '~'], list.map(({ s, f }) => [bn(s.stdId), esc(s.name), esc(batchName(s.batchId)), bn(s.guardianPhone || ''), money(f.ch), money(f.pd + f.ds), `<b style="color:var(--r)">${money(f.due)}</b>`, `~<button class="btn sm" data-act="dueOne" data-id="${s.id}">SMS</button>`]), `<tfoot><tr><td colspan="6">মোট বকেয়া (${bn(list.length)} জন)</td><td colspan="2">${money(tot)}</td></tr></tfoot>`);
  };
  $('#db').onchange = draw; draw();
};
const dueMsg = (s, due) => fill(S.settings.tplDue || 'প্রিয় অভিভাবক, {name} এর বকেয়া {due} টাকা। অনুগ্রহ করে পরিশোধ করুন। — {center}', { name: s.name, due: bn(Math.round(due)), batch: batchName(s.batchId), center: S.settings.name || '' });
A.dueOne = d => { const x = (S._dues || []).find(y => y.s.id === d.id); if (x && confirm('SMS পাঠাবেন?')) queueSms([{ number: x.s.guardianPhone, name: x.s.name, message: dueMsg(x.s, x.f.due) }], 'due') };
A.dueSms = () => { const l = S._dues || []; if (!l.length) return toast('তালিকা খালি', 1); if (confirm(`${bn(l.length)} জন অভিভাবককে রিমাইন্ডার SMS পাঠাবেন?`)) queueSms(l.map(x => ({ number: x.s.guardianPhone, name: x.s.name, message: dueMsg(x.s, x.f.due) })), 'due') };
