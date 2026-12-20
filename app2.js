'use strict';
(window.__parts = window.__parts || []).push('app2.js');
/* ================= dashboard ================= */
P.dashboard = async () => {
  const t = today(), m = monthNow(), fn = has('admin', 'accountant', 'operator');
  const sf = has('admin', 'accountant'); const [att, exams, notices, led, satt, exT, spT, inT] = await Promise.all([getAll('attendance', ['date', '==', t]), getAll('exams'), getAll('notices'), fn ? getAll('ledger') : [], sf ? getAll('staffAtt', ['date', '==', t]) : [], sf ? getAll('expenses', ['date', '==', t]) : [], sf ? getAll('salaryPayments', ['date', '==', t]) : [], sf ? getAll('incomes', ['date', '==', t]) : []]);
  const todayExp = exT.reduce((a, r) => a + num(r.amount), 0) + spT.reduce((a, r) => a + num(r.amount), 0), todayOth = inT.filter(r => !r.loan).reduce((a, r) => a + num(r.amount), 0), hol = isHol(t);
  const pres = att.filter(a => a.status === 'P').length, abs = att.filter(a => a.status === 'A').length, lev = att.filter(a => a.status === 'L').length;
  const sP = satt.filter(a => a.status === 'P').length, sA = satt.filter(a => a.status === 'A').length, sL = satt.filter(a => a.status === 'L').length, nStaff = S.staff.filter(x => x.status !== 'inactive').length;
  const pays = led.filter(r => r.type === 'payment');
  const todayFee = pays.filter(r => r.date === t).reduce((a, r) => a + num(r.amount), 0);
  const monthFee = pays.filter(r => (r.date || '').startsWith(m)).reduce((a, r) => a + num(r.amount), 0);
  const act = new Set(activeStudents().map(s => s.id));
  const fm = finMap(led); const due = Object.entries(fm).filter(([id]) => act.has(id)).reduce((a, [, f]) => a + Math.max(0, f.due), 0);
  const up = exams.filter(e => e.date >= t).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
  const nt = notices.sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 4);
  main().innerHTML = (hol ? `<div class="panel" style="border-color:#e0b252">🏖 আজ কোচিং ছুটি${holReason(t) ? ' — ' + esc(holReason(t)) : ''}</div>` : '') + `<div class="cards">
   <div class="card"><div class="n">${bn(act.size)}</div><div class="l">মোট সক্রিয় শিক্ষার্থী</div></div>
   <div class="card"><div class="n">${bn(nStaff)}</div><div class="l">মোট সক্রিয় শিক্ষক/স্টাফ</div></div>
   <div class="card"><div class="n">${bn(pres)}</div><div class="l">আজ উপস্থিত</div></div>
   <div class="card ${abs ? 'red' : ''}"><div class="n">${bn(abs)}</div><div class="l">আজ অনুপস্থিত</div></div>
   <div class="card"><div class="n">${bn(lev)}</div><div class="l">আজ ছুটিতে (শিক্ষার্থী)</div></div>
   <div class="card"><div class="n">${bn(hol ? 0 : activeStudents().filter(x => !att.some(y => y.studentId === x.id) && !(byId(S.batches, x.batchId) && isOffDay(byId(S.batches, x.batchId), t))).length)}</div><div class="l">আজ হাজিরা নেওয়া হয়নি</div></div>
   ${sf ? `<div class="card"><div class="n">${bn(sP)}/${bn(nStaff)}</div><div class="l">আজ শিক্ষক/স্টাফ উপস্থিত</div></div><div class="card ${sA ? 'red' : ''}"><div class="n">${bn(sA)}</div><div class="l">শিক্ষক/স্টাফ অনুপস্থিত</div></div><div class="card"><div class="n">${bn(sL)}</div><div class="l">শিক্ষক/স্টাফ ছুটিতে</div></div><div class="card"><div class="n">${bn(hol ? 0 : Math.max(0, nStaff - satt.length))}</div><div class="l">স্টাফ হাজিরা বাকি</div></div>` : ''}
   ${fn ? `<div class="card"><div class="n">${money(todayFee)}</div><div class="l">আজকের ফি কালেকশন</div></div>${sf ? `<div class="card"><div class="n">${money(todayOth)}</div><div class="l">আজকের অন্যান্য আয়</div></div><div class="card red"><div class="n">${money(todayExp)}</div><div class="l">আজকের খরচ (বেতনসহ)</div></div>` : ''}<div class="card"><div class="n">${money(monthFee)}</div><div class="l">এ মাসের কালেকশন</div></div><div class="card red"><div class="n">${money(due)}</div><div class="l">মোট বকেয়া</div></div>` : ''}
   <div class="card"><div class="n">${bn(S.batches.filter(b => b.status !== 'inactive').length)}</div><div class="l">চালু ব্যাচ</div></div></div>
   <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px">
   <div class="panel"><h3>আসন্ন পরীক্ষা</h3>${TB('dx', ['পরীক্ষা', 'তারিখ', 'ব্যাচ'], up.map(e => [esc(e.name), fmtDate(e.date), e.batchId ? esc(batchName(e.batchId)) : 'সব']))}</div>
   <div class="panel"><h3>সাম্প্রতিক নোটিশ</h3>${nt.map(n => `<div style="margin-bottom:8px"><b>${esc(n.title)}</b> <span class="mut">${fmtDate(n.date)}</span><div style="white-space:pre-line">${esc(n.body)}</div></div>`).join('') || '<span class="mut">কোনো নোটিশ নেই</span>'}</div></div>
   ${has('admin') && Date.now() - num(localStorage.getItem('lastBackup')) > 7 * 864e5 ? '<div class="panel" style="border-color:#e0b252">⚠ ৭ দিনের বেশি হলো ব্যাকআপ নেওয়া হয়নি। <button class="btn sm" data-go="audit">ব্যাকআপ নিন</button></div>' : ''}`;
};

/* ================= expenses ================= */
const EXP_CATS = ['বাড়িভাড়া', 'প্রিন্টিং ও স্টেশনারি', 'ইউটিলিটি বিল', 'মার্কেটিং', 'মেরামত', 'ঋণ পরিশোধ', 'অন্যান্য'];
P.expenses = () => {
  main().innerHTML = `<div class="bar"><input type="month" id="em" value="${monthNow()}"><button class="btn pri" data-act="newExp">+ নতুন খরচ / ভাউচার</button></div><div id="eout">${loading}</div>`;
  const draw = async () => {
    const m = $('#em').value; const rows = (await getRange('expenses', m + '-01', m + '-31')).sort((a, b) => a.date.localeCompare(b.date)); S._exp = rows;
    const tot = rows.reduce((a, r) => a + num(r.amount), 0); const byCat = {}; rows.forEach(r => byCat[r.category] = (byCat[r.category] || 0) + num(r.amount));
    $('#eout').innerHTML = `<div class="cards">${Object.entries(byCat).map(([k, v]) => `<div class="card"><div class="n">${money(v)}</div><div class="l">${esc(k)}</div></div>`).join('')}<div class="card red"><div class="n">${money(tot)}</div><div class="l">মোট খরচ</div></div></div>` + TBAR('et', 'খরচ তালিকা - ' + monthName(m)) +
      TB('et', ['তারিখ', 'ভাউচার', 'খাত', 'প্রাপক', 'বিবরণ', 'পরিমাণ', '~'], rows.map(r => [fmtDate(r.date), r.voucherNo || '', esc(r.category), esc(r.payee || ''), esc(r.note || ''), money(r.amount), `~<button class="btn sm" data-act="voucher" data-id="${r.id}">🖨</button> <button class="btn sm" data-act="editExp" data-id="${r.id}">এডিট</button>${has('admin') ? ` <button class="btn sm red" data-act="delExp" data-id="${r.id}">✕</button>` : ''}`]), `<tfoot><tr><td colspan="5">মোট</td><td colspan="2">${money(tot)}</td></tr></tfoot>`);
  };
  $('#em').onchange = draw; draw(); S.refresh = draw;
};
function expForm(e = {}) {
  modal(e.id ? 'খরচ সম্পাদনা' : 'নতুন খরচ / ভাউচার', `<div class="grid">${F('তারিখ', 'date', e.date || today(), 'date', 'required')}${SEL('খাত', 'category', EXP_CATS.map(c => [c, c]), e.category)}${F('পরিমাণ *', 'amount', e.amount ?? '', 'number', 'required')}${F('প্রাপক', 'payee', e.payee)}</div>${F('বিবরণ', 'note', e.note)}`,
    async d => { const data = { date: d.date, category: d.category, amount: num(d.amount), payee: d.payee, note: d.note }; if (!e.id) data.voucherNo = 'V' + d.date.replace(/-/g, '').slice(2) + '-' + Math.floor(Math.random() * 9000 + 1000); save('expenses', e.id, data); setTimeout(() => S.refresh && S.refresh(), 600) });
}
A.newExp = () => expForm(); A.editExp = d => expForm(S._exp.find(x => x.id === d.id));
A.delExp = d => { if (remove('expenses', d.id)) setTimeout(() => S.refresh && S.refresh(), 600) };
A.voucher = d => { const e = S._exp.find(x => x.id === d.id); printHtml(centerHead('খরচের ভাউচার') + `<p>ভাউচার নং: <b>${esc(e.voucherNo || '')}</b> &nbsp; তারিখ: ${fmtDate(e.date)}</p><table style="width:100%;border:1px solid #000"><tr><th>খাত</th><th>প্রাপক</th><th>বিবরণ</th><th>পরিমাণ</th></tr><tr><td>${esc(e.category)}</td><td>${esc(e.payee || '')}</td><td>${esc(e.note || '')}</td><td><b>${money(e.amount)}</b></td></tr></table>${sigBlock('প্রাপকের স্বাক্ষর', 'অনুমোদনকারী')}`) };

/* ================= অন্যান্য আয় ================= */
const INC_CATS = ['পুরাতন সামগ্রী বিক্রয়', 'বকেয়া আদায় (বাইরের)', 'অনুদান / সহায়তা', 'বই / খাতা / সামগ্রী বিক্রয়', 'ঋণ গ্রহণ (লোন)', 'অন্যান্য'];
const LOAN_CAT = 'ঋণ গ্রহণ (লোন)';
P.incomes = () => {
  main().innerHTML = `<div class="bar"><input type="month" id="im" value="${monthNow()}"><button class="btn pri" data-act="newInc">+ নতুন আয় এন্ট্রি</button></div><p class="mut">স্টুডেন্টের ফি ছাড়া অন্য যেকোনো টাকা পেলে এখানে লিখুন। ঋণ/লোন নেওয়া টাকাও এখানে লিখবেন — এটা ক্যাশে জমা হবে কিন্তু লাভের হিসাবে ধরা হবে না। ঋণ ফেরত দিলে "আয়-ব্যয়" পাতায় খাত "ঋণ পরিশোধ" দিয়ে খরচ লিখুন।</p><div id="iout">${loading}</div>`;
  const draw = async () => {
    const m = $('#im').value; const rows = (await getRange('incomes', m + '-01', m + '-31')).sort((a, b) => a.date.localeCompare(b.date)); S._inc = rows;
    const byCat = {}; rows.forEach(r => byCat[r.category] = (byCat[r.category] || 0) + num(r.amount));
    const tot = rows.filter(r => !r.loan).reduce((a, r) => a + num(r.amount), 0), loan = rows.filter(r => r.loan).reduce((a, r) => a + num(r.amount), 0);
    $('#iout').innerHTML = `<div class="cards">${Object.entries(byCat).map(([k, v]) => `<div class="card"><div class="n">${money(v)}</div><div class="l">${esc(k)}</div></div>`).join('')}<div class="card"><div class="n">${money(tot)}</div><div class="l">মোট অন্যান্য আয় (লোন বাদে)</div></div>${loan ? `<div class="card red"><div class="n">${money(loan)}</div><div class="l">ঋণ গ্রহণ (আয় নয়)</div></div>` : ''}</div>` + TBAR('it', 'অন্যান্য আয় - ' + monthName(m)) +
      TB('it', ['তারিখ', 'রশিদ', 'খাত', 'কার কাছ থেকে', 'বিবরণ', 'পরিমাণ', '~'], rows.map(r => [fmtDate(r.date), r.receiptNo || '', esc(r.category), esc(r.payee || ''), esc(r.note || ''), money(r.amount), `~<button class="btn sm" data-act="editInc" data-id="${r.id}">✎</button> <button class="btn sm red" data-act="delInc" data-id="${r.id}">✕</button>`]));
  };
  $('#im').onchange = draw; draw(); S.refresh = draw;
};
function incForm(e = {}) {
  modal(e.id ? 'আয় সম্পাদনা' : 'নতুন আয় এন্ট্রি', `<div class="grid">${F('তারিখ', 'date', e.date || today(), 'date', 'required')}${SEL('খাত', 'category', INC_CATS.map(c => [c, c]), e.category)}${F('পরিমাণ *', 'amount', e.amount ?? '', 'number', 'required')}${F('কার কাছ থেকে', 'payee', e.payee)}</div>${F('বিবরণ', 'note', e.note)}`,
    async d => { if (num(d.amount) <= 0) throw new Error('টাকার পরিমাণ দিন'); const data = { date: d.date, category: d.category, amount: num(d.amount), payee: d.payee || '', note: d.note || '', loan: d.category === LOAN_CAT }; if (!e.id) data.receiptNo = 'I' + d.date.replace(/-/g, '').slice(2) + '-' + Math.floor(Math.random() * 9000 + 1000); save('incomes', e.id, data); setTimeout(() => S.refresh && S.refresh(), 600) });
}
A.newInc = () => incForm(); A.editInc = d => incForm(S._inc.find(x => x.id === d.id));
A.delInc = d => { if (remove('incomes', d.id)) setTimeout(() => S.refresh && S.refresh(), 600) };

/* ================= কোচিং ছুটি ================= */
window.isHol = d => (S.holidays || []).some(h => h.date === d);
window.holReason = d => ((S.holidays || []).find(h => h.date === d) || {}).reason || '';
P.holidays = () => {
  const draw = () => {
    const l = (S.holidays || []).slice().sort((a, b) => b.date.localeCompare(a.date));
    $('#hout').innerHTML = TBAR('ht', 'কোচিং ছুটির তালিকা') + TB('ht', ['তারিখ', 'বার', 'কারণ', '~'], l.map(h => [fmtDate(h.date), dayOfDate(h.date), esc(h.reason || ''), `~<button class="btn sm red" data-act="delHol" data-id="${h.id}">✕</button>`]));
  };
  main().innerHTML = `<div class="panel"><h3>কোচিং ছুটি দিন</h3><p class="mut">যেদিন কোচিং বন্ধ থাকবে সেই তারিখ দিন। ঐ দিনগুলোতে ছাত্র-ছাত্রীর "হাজিরা নেওয়া হয়নি" গণনা হবে না এবং শিক্ষক/স্টাফের অনুপস্থিতি কর্তনও হবে না। এক দিনের ছুটি হলে "থেকে" ও "পর্যন্ত" একই তারিখ দিন।</p>
   <form id="hf"><div class="grid">${F('থেকে', 'from', today(), 'date', 'required')}${F('পর্যন্ত', 'to', today(), 'date', 'required')}${F('কারণ (যেমন: ঈদ, বন্যা, পরীক্ষা)', 'reason', '')}</div><button class="btn pri" type="submit">ছুটি যোগ করুন</button></form></div><div id="hout"></div>`;
  $('#hf').onsubmit = e => {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); if (f.to < f.from) return toast('"পর্যন্ত" তারিখ আগে হতে পারে না', 1);
    const days = []; let d = new Date(f.from + 'T00:00:00'); const end = new Date(f.to + 'T00:00:00'); if ((end - d) / 864e5 > 60) return toast('একবারে সর্বোচ্চ ৬১ দিন', 1);
    for (; d <= end; d = new Date(d.getTime() + 864e5)) days.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'));
    days.forEach(x => save('holidays', x, { date: x, reason: f.reason || '' })); toast(bn(days.length) + ' দিনের ছুটি যোগ হয়েছে');
  };
  A.delHol = d => { remove('holidays', d.id); };
  draw(); S.refresh = draw;
};

/* ================= financial report ================= */
P.finreport = () => {
  main().innerHTML = `<div class="bar"><select id="fm"><option value="m">মাসিক</option><option value="y">বার্ষিক</option></select><input type="month" id="fmv" value="${monthNow()}"><input type="number" id="fyv" value="${today().slice(0, 4)}" style="width:100px" hidden><button class="btn pri" id="fgo">রিপোর্ট</button></div><div id="fout"></div>`;
  $('#fm').onchange = e => { $('#fmv').hidden = e.target.value === 'y'; $('#fyv').hidden = e.target.value === 'm' };
  $('#fgo').onclick = async () => {
    const y = $('#fm').value === 'y'; const a = y ? $('#fyv').value + '-01' : $('#fmv').value + '-01', b = y ? $('#fyv').value + '-12-31' : $('#fmv').value + '-31';
    const [led, exp, inc2, pay, all] = await Promise.all([getRange('ledger', a, b), getRange('expenses', a, b), getRange('incomes', a, b), getRange('salaryPayments', a, b).then(r => r.map(p => ({ status: 'paid', net: p.amount, month: (p.date || '').slice(0, 7) }))), getAll('ledger')]);
    const pays = led.filter(r => r.type === 'payment'); const inc = pays.reduce((s, r) => s + num(r.amount), 0), disc = pays.reduce((s, r) => s + num(r.discount), 0);
    const oth = inc2.filter(r => !r.loan).reduce((s, r) => s + num(r.amount), 0), loanIn = inc2.filter(r => r.loan).reduce((s, r) => s + num(r.amount), 0), loanOut = exp.filter(r => r.category === 'ঋণ পরিশোধ').reduce((s, r) => s + num(r.amount), 0); const ex = exp.filter(r => r.category !== 'ঋণ পরিশোধ').reduce((s, r) => s + num(r.amount), 0); const sal = pay.filter(p => p.status === 'paid').reduce((s, p) => s + num(p.net), 0);
    const act = new Set(activeStudents().map(s => s.id)); const due = Object.entries(finMap(all)).filter(([id]) => act.has(id)).reduce((s, [, f]) => s + Math.max(0, f.due), 0);
    const hd = {}; pays.forEach(r => hd[r.head] = (hd[r.head] || 0) + num(r.amount)); inc2.filter(r => !r.loan).forEach(r => hd[r.category] = (hd[r.category] || 0) + num(r.amount)); const ct = {}; exp.filter(r => r.category !== 'ঋণ পরিশোধ').forEach(r => ct[r.category] = (ct[r.category] || 0) + num(r.amount)); if (sal) ct['বেতন (পে-রোল)'] = sal;
    const incAll = inc + oth; const net = incAll - ex - sal; const label = y ? $('#fyv').value + ' সাল' : monthName($('#fmv').value);
    const mon = {}; if (y) { pays.forEach(r => { const k = r.date.slice(0, 7); (mon[k] = mon[k] || { i: 0, e: 0 }).i += num(r.amount) }); inc2.filter(r => !r.loan).forEach(r => { const k = r.date.slice(0, 7); (mon[k] = mon[k] || { i: 0, e: 0 }).i += num(r.amount) }); exp.filter(r => r.category !== 'ঋণ পরিশোধ').forEach(r => { const k = r.date.slice(0, 7); (mon[k] = mon[k] || { i: 0, e: 0 }).e += num(r.amount) }); pay.filter(p => p.status === 'paid').forEach(p => { (mon[p.month] = mon[p.month] || { i: 0, e: 0 }).e += num(p.net) }) }
    $('#fout').innerHTML = `<div class="cards"><div class="card"><div class="n">${money(incAll)}</div><div class="l">মোট আয় (ফি ${oth ? '+ অন্যান্য' : 'আদায়'})</div></div><div class="card red"><div class="n">${money(ex + sal)}</div><div class="l">মোট ব্যয়</div></div><div class="card ${net < 0 ? 'red' : ''}"><div class="n">${money(net)}</div><div class="l">নিট ${net < 0 ? 'ক্ষতি' : 'লাভ'}</div></div><div class="card"><div class="n">${money(due)}</div><div class="l">বর্তমান মোট বকেয়া</div></div><div class="card"><div class="n">${money(disc)}</div><div class="l">দেওয়া ছাড়</div></div>${loanIn || loanOut ? `<div class="card"><div class="n">${money(loanIn)} / ${money(loanOut)}</div><div class="l">ঋণ গ্রহণ / পরিশোধ (লাভ-ক্ষতিতে ধরা হয়নি)</div></div>` : ''}</div>
     <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px"><div class="panel"><h3>আয় (খাতভিত্তিক)</h3>${TBAR('ft1', 'আয় - ' + label)}${TB('ft1', ['খাত', 'পরিমাণ'], Object.entries(hd).map(([k, v]) => [esc(k), money(v)]), `<tfoot><tr><td>মোট</td><td>${money(incAll)}</td></tr></tfoot>`)}</div>
     <div class="panel"><h3>ব্যয় (খাতভিত্তিক)</h3>${TBAR('ft2', 'ব্যয় - ' + label)}${TB('ft2', ['খাত', 'পরিমাণ'], Object.entries(ct).map(([k, v]) => [esc(k), money(v)]), `<tfoot><tr><td>মোট</td><td>${money(ex + sal)}</td></tr></tfoot>`)}</div></div>
     ${y ? `<div class="panel"><h3>মাসওয়ারি</h3>${TBAR('ft3', 'মাসওয়ারি আয়-ব্যয় ' + label)}${TB('ft3', ['মাস', 'আয়', 'ব্যয়', 'নিট'], Object.keys(mon).sort().map(k => [monthName(k), money(mon[k].i), money(mon[k].e), money(mon[k].i - mon[k].e)]))}</div>` : ''}`;
  };
};

/* ================= staff / HRM ================= */
const SAL = { fixed: 'ফিক্সড বেতন', perClass: 'ক্লাসভিত্তিক', revenue: 'রেভিনিউ শেয়ারিং (%)' };
function staffForm(s = {}) {
  modal(s.id ? 'স্টাফ সম্পাদনা' : 'নতুন শিক্ষক / স্টাফ', `<div class="grid">${F('নাম *', 'name', s.name, 'text', 'required')}${F('পদবি', 'post', s.post)}${F('মোবাইল', 'phone', s.phone, 'tel')}${F('বিষয়ের দায়িত্ব', 'subject', s.subject)}${F('নিয়োগের তারিখ', 'joinDate', s.joinDate, 'date')}${F('স্লোগান (শিটের উপরে ছাপা হবে)', 'slogan', s.slogan)}${F('ঠিকানা', 'address', s.address)}
   ${SEL('বেতনের ধরন', 'salaryType', Object.entries(SAL), s.salaryType || 'fixed')}${F('রেট (বেতন / প্রতি ক্লাস টাকা / শেয়ার %)', 'rate', s.rate ?? '', 'number')}${SEL('অবস্থা', 'status', [['active', 'সক্রিয়'], ['inactive', 'নিষ্ক্রিয়']], s.status || 'active')}</div>`,
    async d => { save('staff', s.id, { name: d.name.trim(), post: d.post, phone: d.phone, subject: d.subject, joinDate: d.joinDate, address: d.address, salaryType: d.salaryType, rate: num(d.rate), status: d.status }) });
}
A.newStaff = () => staffForm(); A.editStaff = d => staffForm(byId(S.staff, d.id)); A.delStaff = d => { remove('staff', d.id, 'স্টাফ মুছবেন?') };
A.newWork = () => modal('কাজের রেকর্ড', `${SEL('শিক্ষক/স্টাফ', 'staffId', S.staff.map(s => [s.id, s.name]), '', '— বাছাই —', 'required')}${F('তারিখ', 'date', today(), 'date')}${F('ক্লাস সংখ্যা', 'classes', 1, 'number')}${F('বিবরণ', 'note')}`,
  async d => { if (!d.staffId) throw new Error('স্টাফ বাছাই করুন'); save('workRecords', null, { staffId: d.staffId, date: d.date, classes: num(d.classes), note: d.note }); setTimeout(() => S.refresh && S.refresh(), 600) });
A.delWork = d => { if (remove('workRecords', d.id)) setTimeout(() => S.refresh && S.refresh(), 600) };
P.staff = () => {
  main().innerHTML = `<div class="tabs"><button class="tab on" data-tab="l">প্রোফাইল</button><button class="tab" data-tab="w">কাজের রেকর্ড</button></div><div id="tabc"></div>`;
  const list = () => { const draw = () => $('#tabc').innerHTML = '<div class="bar"><button class="btn pri" data-act="newStaff">+ নতুন স্টাফ</button></div>' + TBAR('stf', 'শিক্ষক ও স্টাফ তালিকা') + TB('stf', ['নাম', 'পদবি', 'মোবাইল', 'বিষয়', 'নিয়োগ', 'বেতনের ধরন', 'রেট', 'অবস্থা', '~'], S.staff.map(s => [esc(s.name), esc(s.post || ''), s.phone || '', esc(s.subject || ''), fmtDate(s.joinDate), SAL[s.salaryType] || '', bn(s.rate || 0) + (s.salaryType === 'revenue' ? '%' : ''), s.status === 'inactive' ? '<span class="pill">নিষ্ক্রিয়</span>' : '<span class="pill g">সক্রিয়</span>', `~<button class="btn sm" data-act="editStaff" data-id="${s.id}">এডিট</button> <button class="btn sm red" data-act="delStaff" data-id="${s.id}">✕</button>`])); draw(); S.refresh = draw };
  const work = () => { $('#tabc').innerHTML = `<div class="bar"><input type="month" id="wm" value="${monthNow()}"><button class="btn pri" data-act="newWork">+ রেকর্ড যোগ</button></div><div id="wout"></div>`;
    const draw = async () => { const m = $('#wm').value; const r = (await getRange('workRecords', m + '-01', m + '-31')).sort((a, b) => a.date.localeCompare(b.date)); const sum = {}; r.forEach(x => sum[x.staffId] = (sum[x.staffId] || 0) + num(x.classes));
      $('#wout').innerHTML = `<div class="cards">${Object.entries(sum).map(([k, v]) => `<div class="card"><div class="n">${bn(v)}</div><div class="l">${esc(staffName(k))} (ক্লাস)</div></div>`).join('')}</div>` + TB('wt', ['তারিখ', 'নাম', 'ক্লাস', 'বিবরণ', '~'], r.map(x => [fmtDate(x.date), esc(staffName(x.staffId)), bn(x.classes), esc(x.note || ''), `~<button class="btn sm red" data-act="delWork" data-id="${x.id}">✕</button>`])) };
    $('#wm').onchange = draw; draw(); S.refresh = draw };
  tabs(t => t === 'l' ? list() : work()); list();
};

/* ================= payroll ================= */
P.payroll = () => {
  main().innerHTML = `<div class="bar"><input type="month" id="pm" value="${monthNow()}"><button class="btn pri" id="pgo">বেতন শিট</button></div><div id="pout"></div>`;
  $('#pgo').onclick = async () => {
    const m = $('#pm').value;
    const [wr, pays, saved, sa] = await Promise.all([getRange('workRecords', m + '-01', m + '-31'), getRange('ledger', m + '-01', m + '-31'), getAll('payroll', ['month', '==', m]), has('admin') ? getRange('staffAtt', m + '-01', m + '-31') : []]);
    const sv = Object.fromEntries(saved.map(x => [x.staffId, x]));
    const rev = {}; pays.filter(r => r.type === 'payment').forEach(r => { const b = byId(S.batches, stu(r.studentId).batchId); if (b && b.teacherId) rev[b.teacherId] = (rev[b.teacherId] || 0) + num(r.amount) });
    const cls = {}; wr.forEach(r => cls[r.staffId] = (cls[r.staffId] || 0) + num(r.classes));
    const absd = {}; sa.filter(x => x.status === 'A').forEach(x => absd[x.staffId] = (absd[x.staffId] || 0) + 1);
    const rows = S.staff.filter(s => s.status !== 'inactive').map(s => {
      const base = s.salaryType === 'perClass' ? num(s.rate) * (cls[s.id] || 0) : s.salaryType === 'revenue' ? Math.round(num(s.rate) / 100 * (rev[s.id] || 0)) : num(s.rate); const v = sv[s.id] || {};
      const inp = k => `<input type="number" class="pi" data-k="${k}" value="${num(v[k])}" style="width:90px">`;
      return `<tr data-sid="${s.id}"><td>${esc(s.name)}<div class="mut" style="font-size:12px">${esc(s.post || '')}</div></td><td>${SAL[s.salaryType] || ''}${s.salaryType === 'perClass' ? ' (' + bn(cls[s.id] || 0) + ' ক্লাস)' : s.salaryType === 'revenue' ? ' (আয় ' + money(rev[s.id] || 0) + ')' : ''}${absd[s.id] ? `<div class="mut" style="font-size:12px">অনুপস্থিত ${bn(absd[s.id])} দিন</div>` : ''}</td><td class="base" data-v="${base}">${money(base)}</td><td>${inp('ot')}</td><td>${inp('bonus')}</td><td>${inp('adv')}</td><td>${inp('ded')}</td><td class="net"><b></b></td><td><select class="pst"><option value="due"${v.status !== 'paid' ? ' selected' : ''}>বাকি</option><option value="paid"${v.status === 'paid' ? ' selected' : ''}>পরিশোধিত</option></select></td><td class="np"><button class="btn sm" data-act="paySave">সেভ</button> <button class="btn sm" data-act="slip">পে-স্লিপ</button></td></tr>`;
    }).join('');
    $('#pout').innerHTML = TBAR('pt', 'বেতন শিট - ' + monthName(m)) + `<div class="tw"><table id="pt"><thead><tr><th>নাম</th><th>ধরন</th><th>মূল বেতন</th><th>ওভারটাইম</th><th>বোনাস</th><th>অগ্রিম কর্তন</th><th>অন্য কর্তন</th><th>নিট বেতন</th><th>অবস্থা</th><th class="np"></th></tr></thead><tbody>${rows}</tbody><tfoot><tr><td colspan="7">মোট</td><td id="ptot"></td><td colspan="2" class="np"></td></tr></tfoot></table></div>`;
    const calc = tr => { const g = k => num($(`[data-k=${k}]`, tr).value); const n = num($('.base', tr).dataset.v) + g('ot') + g('bonus') - g('adv') - g('ded'); $('.net b', tr).textContent = money(n); tr.dataset.net = n; return n };
    const all = () => { let t = 0; $$('#pt tbody tr').forEach(tr => t += calc(tr)); $('#ptot').textContent = money(t) };
    $('#pt').oninput = all; all();
    S._pm = m;
  };
};
const payRow = tr => { const g = k => num($(`[data-k=${k}]`, tr).value); return { month: S._pm, staffId: tr.dataset.sid, base: num($('.base', tr).dataset.v), ot: g('ot'), bonus: g('bonus'), adv: g('adv'), ded: g('ded'), net: num(tr.dataset.net), status: $('.pst', tr).value } };
A.paySave = (d, el) => { const r = payRow(el.closest('tr')); save('payroll', `${r.month}_${r.staffId}`, r); toast('বেতন সেভ হয়েছে') };
A.slip = (d, el) => {
  const r = payRow(el.closest('tr')), s = byId(S.staff, r.staffId);
  printHtml(centerHead('বেতন পে-স্লিপ - ' + monthName(r.month)) + `<div class="slip"><p>নাম: <b>${esc(s.name)}</b> · পদবি: ${esc(s.post || '')} · বিষয়: ${esc(s.subject || '')}</p><table style="width:100%"><tr><td>মূল বেতন</td><td>${money(r.base)}</td></tr><tr><td>ওভারটাইম</td><td>${money(r.ot)}</td></tr><tr><td>বোনাস</td><td>${money(r.bonus)}</td></tr><tr><td>অগ্রিম কর্তন</td><td>− ${money(r.adv)}</td></tr><tr><td>অন্যান্য কর্তন</td><td>− ${money(r.ded)}</td></tr><tr><th>নিট প্রদেয়</th><th>${money(r.net)}</th></tr></table><p>অবস্থা: ${r.status === 'paid' ? 'পরিশোধিত' : 'বাকি'}</p>${sigBlock('গ্রহীতার স্বাক্ষর', 'অনুমোদনকারী')}</div>`);
};

/* ================= staff attendance ================= */
P.staffatt = () => {
  main().innerHTML = `<div class="tabs"><button class="tab on" data-tab="e">এন্ট্রি</button><button class="tab" data-tab="r">মাসিক সারসংক্ষেপ</button></div><div id="tabc"></div>`;
  const entry = () => {
    $('#tabc').innerHTML = `<div class="bar"><input type="date" id="sd" value="${today()}"><button class="btn pri" id="sgo">লোড</button></div><div id="sl"></div>`;
    $('#sgo').onclick = async () => {
      const d = $('#sd').value; const ex = Object.fromEntries((await getAll('staffAtt', ['date', '==', d])).map(x => [x.staffId, x.status])); const L = { P: 'উপস্থিত', A: 'অনুপস্থিত', L: 'ছুটি' };
      const st = S.staff.filter(s => s.status !== 'inactive');
      $('#sl').innerHTML = `<div style="border:1px solid var(--b);border-radius:10px;overflow:hidden">${st.map(s => `<div class="arow"><span>${esc(s.name)} <span class="mut">${esc(s.post || '')}</span></span><div class="seg">${['P', 'A', 'L'].map(k => `<label class="k${k}"><input type="radio" name="t_${s.id}" value="${k}" ${(ex[s.id] || 'P') === k ? 'checked' : ''}>${L[k]}</label>`).join('')}</div></div>`).join('')}</div><div class="acts"><button class="btn pri" id="ssv">সেভ করুন</button></div>`;
      $('#ssv').onclick = () => { saveMany('staffAtt', st.map(s => ({ id: `${d}_${s.id}`, data: { date: d, staffId: s.id, status: ($(`input[name="t_${s.id}"]:checked`) || {}).value || 'P' } })), 'স্টাফ হাজিরা ' + d); toast('সেভ হয়েছে') };
    };
  };
  const rep = () => {
    $('#tabc').innerHTML = `<div class="bar"><input type="month" id="sm" value="${monthNow()}"><button class="btn pri" id="srg">দেখুন</button></div><div id="so"></div>`;
    $('#srg').onclick = async () => { const m = $('#sm').value; const r = await getRange('staffAtt', m + '-01', m + '-31'); const c = {}; r.forEach(x => { (c[x.staffId] = c[x.staffId] || { P: 0, A: 0, L: 0 })[x.status]++ });
      $('#so').innerHTML = TBAR('sat', 'স্টাফ হাজিরা - ' + monthName(m)) + TB('sat', ['নাম', 'উপস্থিত', 'অনুপস্থিত', 'ছুটি'], S.staff.map(s => { const x = c[s.id] || { P: 0, A: 0, L: 0 }; return [esc(s.name), bn(x.P), bn(x.A), bn(x.L)] })) };
  };
  tabs(t => t === 'e' ? entry() : rep()); entry();
};

/* ================= exams ================= */
function examForm(e = {}) {
  const subs = (e.subjects || []).map(s => `${s.name},${s.full},${s.pass}`).join('\n');
  modal(e.id ? 'পরীক্ষা সম্পাদনা' : 'নতুন পরীক্ষা', `<div class="grid">${F('পরীক্ষার নাম *', 'name', e.name, 'text', 'required')}${SEL('ধরন', 'type', [['weekly', 'সাপ্তাহিক'], ['monthly', 'মাসিক'], ['model', 'মডেল টেস্ট']], e.type || 'weekly')}${F('তারিখ', 'date', e.date || today(), 'date')}${F('সময়', 'time', e.time, 'time')}${SEL('ব্যাচ', 'batchId', S.batches.map(b => [b.id, b.name]), e.batchId, 'সব ব্যাচ')}</div>
   ${TA('বিষয়, পূর্ণমান, পাস নম্বর (প্রতি লাইনে একটি)', 'subjects', subs || 'বাংলা,100,33\nইংরেজি,100,33\nগণিত,100,33', 'rows="5" required')}${TA('সিলেবাস', 'syllabus', e.syllabus)}`,
    async d => { const subjects = d.subjects.split('\n').map(l => l.split(/[,،]/).map(x => x.trim())).filter(a => a[0]).map(a => ({ name: a[0], full: num(a[1]) || 100, pass: num(a[2]) || 33 })); if (!subjects.length) throw new Error('বিষয় দিন'); save('exams', e.id, { name: d.name.trim(), type: d.type, date: d.date, time: d.time, batchId: d.batchId, subjects, syllabus: d.syllabus }); setTimeout(() => S.refresh && S.refresh(), 600) }, { wide: true });
}
A.newExam = () => examForm(); A.editExam = d => examForm(S._ex.find(x => x.id === d.id));
A.delExam = d => { if (remove('exams', d.id, 'পরীক্ষা মুছবেন?')) setTimeout(() => S.refresh && S.refresh(), 600) };
const examStudents = e => activeStudents().filter(s => !e.batchId || s.batchId === e.batchId).sort((a, b) => (a.batchId || '').localeCompare(b.batchId || '') || byRoll(a, b));
A.admit = d => {
  const e = S._ex.find(x => x.id === d.id); const list = examStudents(e); if (!list.length) return toast('শিক্ষার্থী নেই', 1);
  printHtml(list.map(s => `<div class="pb" style="height:120mm">${centerHead('প্রবেশপত্র (Admit Card)')}<p style="font-size:16px">পরীক্ষা: <b>${esc(e.name)}</b> · তারিখ: ${fmtDate(e.date)} ${e.time ? '· সময়: ' + t12(e.time) : ''}</p><div style="display:flex;gap:14px">${s.photo ? `<img src="${s.photo}" style="width:28mm;height:34mm;object-fit:cover;border:1px solid #000">` : ''}<div style="line-height:1.9">নাম: <b>${esc(s.name)}</b><br>আইডি: ${s.stdId} · রোল: ${bn(s.roll || '')}<br>ব্যাচ: ${esc(batchName(s.batchId))}<br>বিষয়: ${esc((e.subjects || []).map(x => x.name).join(', '))}</div></div>${e.syllabus ? `<p style="font-size:12px">সিলেবাস: ${esc(e.syllabus)}</p>` : ''}${sigBlock('পরীক্ষার্থীর স্বাক্ষর', 'পরিচালক')}</div>`).join(''));
};
A.toMarks = d => go('marks', d.id); A.toResult = d => go('results', d.id);
P.exams = async () => {
  const draw = async () => { const ex = (await getAll('exams')).sort((a, b) => b.date.localeCompare(a.date)); S._ex = ex;
    main().innerHTML = '<div class="bar"><button class="btn pri" data-act="newExam">+ নতুন পরীক্ষা</button></div>' + TBAR('ext', 'পরীক্ষা তালিকা') + TB('ext', ['পরীক্ষা', 'ধরন', 'তারিখ', 'ব্যাচ', 'বিষয়', '~'], ex.map(e => [esc(e.name), { weekly: 'সাপ্তাহিক', monthly: 'মাসিক', model: 'মডেল টেস্ট' }[e.type] || '', fmtDate(e.date), e.batchId ? esc(batchName(e.batchId)) : 'সব', esc((e.subjects || []).map(s => s.name + '(' + s.full + ')').join(', ')),
      `~<button class="btn sm" data-act="toMarks" data-id="${e.id}">নম্বর</button> <button class="btn sm" data-act="toResult" data-id="${e.id}">রেজাল্ট</button> <button class="btn sm" data-act="admit" data-id="${e.id}">🪪 অ্যাডমিট</button> <button class="btn sm" data-act="editExam" data-id="${e.id}">এডিট</button>${has('admin') ? ` <button class="btn sm red" data-act="delExam" data-id="${e.id}">✕</button>` : ''}`])) };
  S.refresh = draw; await draw();
};

/* ================= marks entry ================= */
const examSel = async (pre) => { const ex = (await getAll('exams')).sort((a, b) => b.date.localeCompare(a.date)); S._ex = ex; return `<select id="xs">${opt(ex.map(e => [e.id, e.name + ' (' + fmtDate(e.date) + ')']), pre, '— পরীক্ষা বাছাই —')}</select>` };
P.marks = async pre => {
  main().innerHTML = `<div class="bar">${await examSel(pre)}<button class="btn pri" id="xg">লোড</button></div><div id="xo"></div>`;
  const load = async () => {
    const e = byId(S._ex, $('#xs').value); if (!e) return toast('পরীক্ষা বাছাই করুন', 1);
    const studs = examStudents(e); const mk = Object.fromEntries((await getAll('marks', ['examId', '==', e.id])).map(m => [m.studentId, m.scores || {}])); S._mx = e;
    $('#xo').innerHTML = `<div class="tw"><table id="mt"><thead><tr><th>রোল</th><th>নাম</th>${e.subjects.map(s => `<th>${esc(s.name)} (${bn(s.full)})</th>`).join('')}</tr></thead><tbody>${studs.map(s => `<tr data-sid="${s.id}"><td>${bn(s.roll || '')}</td><td>${esc(s.name)}</td>${e.subjects.map((su, i) => `<td><input type="number" step="0.01" min="0" max="${su.full}" data-i="${i}" value="${mk[s.id] && mk[s.id][su.name] !== undefined ? mk[s.id][su.name] : ''}" style="width:90px"></td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="acts"><button class="btn pri" id="xsave">সেভ করুন</button></div>`;
    $('#xsave').onclick = () => { const items = $$('#mt tbody tr').map(tr => { const sc = {}; $$('input', tr).forEach(i => { if (i.value !== '') sc[e.subjects[+i.dataset.i].name] = num(i.value) }); return { id: `${e.id}_${tr.dataset.sid}`, data: { examId: e.id, studentId: tr.dataset.sid, scores: sc } } }); saveMany('marks', items, e.name); toast('নম্বর সেভ হয়েছে') };
  };
  $('#xg').onclick = load; if (pre) load();
};

/* ================= results ================= */
const pointOf = p => p >= 80 ? 5 : p >= 70 ? 4 : p >= 60 ? 3.5 : p >= 50 ? 3 : p >= 40 ? 2 : p >= 33 ? 1 : 0;
const gradeOf = g => g >= 5 ? 'A+' : g >= 4 ? 'A' : g >= 3.5 ? 'A-' : g >= 3 ? 'B' : g >= 2 ? 'C' : g >= 1 ? 'D' : 'F';
function calcResults(e, studs, marks) {
  const subs = e.subjects || [], mm = Object.fromEntries(marks.map(m => [m.studentId, m.scores || {}])), full = subs.reduce((a, s) => a + num(s.full), 0);
  const rows = studs.map(s => {
    const sc = mm[s.id] || {}; let tot = 0, fail = false, pts = 0, entered = Object.keys(sc).length > 0;
    subs.forEach(su => { const x = num(sc[su.name]); tot += x; const pc = su.full ? x / su.full * 100 : 0; if (x < num(su.pass) || pointOf(pc) === 0) fail = true; pts += pointOf(pc) });
    const gpa = fail ? 0 : (subs.length ? +(pts / subs.length).toFixed(2) : 0);
    return { s, sc, tot, full, pct: full ? tot / full * 100 : 0, fail, entered, gpa, grade: gradeOf(gpa), status: !entered ? 'অনুপস্থিত' : fail ? 'ফেল' : 'পাস' };
  });
  rows.sort((a, b) => (a.fail - b.fail) || (b.tot - a.tot) || (b.gpa - a.gpa)); let pos = 0, pk = null;
  rows.forEach((r, i) => { const k = r.fail + '|' + r.tot; if (k !== pk) { pos = i + 1; pk = k } r.pos = pos });
  return rows;
}
function resultCard(e, r) {
  return `<div class="pb">${centerHead('রেজাল্ট কার্ড / প্রোগ্রেস রিপোর্ট')}<p>পরীক্ষা: <b>${esc(e.name)}</b> · তারিখ: ${fmtDate(e.date)}</p><p>নাম: <b>${esc(r.s.name)}</b> · আইডি: ${r.s.stdId} · রোল: ${bn(r.s.roll || '')} · ব্যাচ: ${esc(batchName(r.s.batchId))}</p>
   <table style="width:100%;border:1px solid #000"><tr><th>বিষয়</th><th>পূর্ণমান</th><th>প্রাপ্ত নম্বর</th><th>গ্রেড</th></tr>${e.subjects.map(su => { const x = num(r.sc[su.name]); return `<tr><td>${esc(su.name)}</td><td>${bn(su.full)}</td><td>${bn(x)}</td><td>${x < su.pass ? 'F' : gradeOf(pointOf(x / su.full * 100))}</td></tr>` }).join('')}<tr><th>মোট</th><th>${bn(r.full)}</th><th>${bn(r.tot)}</th><th></th></tr></table>
   <p>গড় নম্বর: <b>${bn(r.pct.toFixed(1))}%</b> · GPA: <b>${bn(r.gpa.toFixed(2))}</b> · গ্রেড: <b>${r.grade}</b> · মেরিট পজিশন: <b>${bn(r.pos)}</b> · ফলাফল: <b>${r.status}</b></p>${sigBlock('অভিভাবকের স্বাক্ষর', 'পরিচালক')}</div>`;
}
const resText = (e, r) => `${S.settings.name || ''}\n${r.s.name} - ${e.name}\nমোট: ${r.tot}/${r.full}, GPA: ${r.gpa.toFixed(2)} (${r.grade}), পজিশন: ${r.pos}, ফলাফল: ${r.status}`;
P.results = async pre => {
  main().innerHTML = `<div class="bar">${await examSel(pre)}<button class="btn pri" id="rg">রেজাল্ট দেখুন</button></div><div id="ro"></div>`;
  const load = async () => {
    const e = byId(S._ex, $('#xs').value); if (!e) return toast('পরীক্ষা বাছাই করুন', 1);
    const studs = examStudents(e), marks = await getAll('marks', ['examId', '==', e.id]); const rows = calcResults(e, studs, marks); S._res = { e, rows };
    const pass = rows.filter(r => r.status === 'পাস').length;
    $('#ro').innerHTML = `<div class="cards"><div class="card"><div class="n">${bn(rows.length)}</div><div class="l">পরীক্ষার্থী</div></div><div class="card"><div class="n">${bn(pass)}</div><div class="l">পাস</div></div><div class="card red"><div class="n">${bn(rows.length - pass)}</div><div class="l">ফেল/অনুপস্থিত</div></div></div>
     <div class="bar">${has('admin', 'teacher') ? '<button class="btn" data-act="pubRes">📤 রেজাল্ট প্রকাশ (শিক্ষার্থী পোর্টালে)</button>' : ''}<button class="btn" data-act="cardsAll">🖨 সব রেজাল্ট কার্ড (PDF)</button>${has('admin', 'operator', 'accountant') ? '<button class="btn" data-act="resSms">📨 অভিভাবকদের SMS</button>' : ''}</div>` + TBAR('rst', 'মেধা তালিকা - ' + e.name) +
      TB('rst', ['পজিশন', 'রোল', 'নাম', ...e.subjects.map(s => esc(s.name)), 'মোট', 'গড় %', 'GPA', 'গ্রেড', 'ফলাফল', '~'], rows.map((r, i) => [bn(r.pos), bn(r.s.roll || ''), esc(r.s.name), ...e.subjects.map(s => bn(num(r.sc[s.name]))), bn(r.tot) + '/' + bn(r.full), bn(r.pct.toFixed(1)), bn(r.gpa.toFixed(2)), r.grade, r.status === 'পাস' ? '<span class="pill g">পাস</span>' : `<span class="pill r">${r.status}</span>`,
        `~<button class="btn sm" data-act="card1" data-i="${i}">🖨 কার্ড</button> <a class="btn sm" target="_blank" href="https://wa.me/${normPhone(r.s.guardianPhone)}?text=${encodeURIComponent(resText(e, r))}">WhatsApp</a>`]));
  };
  $('#rg').onclick = load; if (pre) load();
};
A.card1 = d => { const { e, rows } = S._res; printHtml(resultCard(e, rows[+d.i])) };
A.cardsAll = () => { const { e, rows } = S._res; printHtml([...rows].sort((a, b) => num(a.s.roll) - num(b.s.roll)).map(r => resultCard(e, r)).join('')) };
A.pubRes = () => { const { e, rows } = S._res; saveMany('results', rows.map(r => ({ id: `${e.id}_${r.s.id}`, data: { examId: e.id, studentId: r.s.id, examName: e.name, date: e.date, scores: r.sc, total: r.tot, full: r.full, pct: +r.pct.toFixed(1), gpa: r.gpa, grade: r.grade, pos: r.pos, status: r.status } })), 'রেজাল্ট প্রকাশ: ' + e.name); toast('রেজাল্ট প্রকাশিত হয়েছে') };
A.resSms = () => { const { e, rows } = S._res; if (confirm(`${bn(rows.length)} জন অভিভাবককে রেজাল্ট SMS পাঠাবেন?`)) queueSms(rows.map(r => ({ number: r.s.guardianPhone, name: r.s.name, message: fill(S.settings.tplResult || '{name} এর {exam} ফলাফল: মোট {total}, GPA {gpa}, পজিশন {pos}, {status}। — {center}', { name: r.s.name, exam: e.name, total: r.tot + '/' + r.full, gpa: r.gpa.toFixed(2), pos: r.pos, status: r.status, center: S.settings.name || '' }) })), 'result') };

/* ================= SMS page ================= */
P.sms = () => {
  main().innerHTML = `<div class="tabs"><button class="tab on" data-tab="c">নতুন SMS</button><button class="tab" data-tab="l">SMS লগ</button></div><div id="tabc"></div>`;
  const compose = () => {
    $('#tabc').innerHTML = `<div class="panel"><div class="grid">${SEL('প্রাপক', 'aud', [['all', 'সব সক্রিয় শিক্ষার্থীর অভিভাবক'], ['batch', 'নির্দিষ্ট ব্যাচ'], ['due', 'বকেয়াধারী অভিভাবক'], ['custom', 'নিজে নম্বর দেব']], 'all', undefined, 'id="aud"')}${SEL('ব্যাচ', 'b', S.batches.map(b => [b.id, b.name]), '', '— ব্যাচ —', 'id="ab2"')}</div>
     <label class="f"><span>কাস্টম নম্বর (কমা বা নতুন লাইনে)</span><textarea id="cn"></textarea></label>
     <label class="f"><span>বার্তা ({name} {batch} {due} {center} ব্যবহার করা যায়)</span><textarea id="msg" rows="4">নোটিশ: </textarea></label><div class="mut" id="sinfo"></div><div class="acts"><button class="btn pri" id="ssend">📨 পাঠান</button></div></div>`;
    $('#ssend').onclick = async () => {
      const a = $('#aud').value, b = $('#ab2').value, tpl = $('#msg').value.trim(); if (!tpl) return toast('বার্তা লিখুন', 1);
      let list = [];
      if (a === 'custom') list = $('#cn').value.split(/[\s,]+/).filter(Boolean).map(n => ({ number: n, message: fill(tpl, { center: S.settings.name || '' }) }));
      else { let studs = activeStudents(); let fm = {}; if (a === 'batch') { if (!b) return toast('ব্যাচ বাছাই করুন', 1); studs = studs.filter(s => s.batchId === b) }
        if (a === 'due') { fm = finMap(await getAll('ledger')); studs = studs.filter(s => (fm[s.id] || { due: 0 }).due > 0) }
        list = studs.map(s => ({ number: s.guardianPhone || s.phone, name: s.name, message: fill(tpl, { name: s.name, batch: batchName(s.batchId), due: bn(Math.round((fm[s.id] || { due: 0 }).due)), center: S.settings.name || '' }) })) }
      if (!list.length) return toast('কোনো প্রাপক নেই', 1);
      if (confirm(`${bn(list.length)}টি SMS পাঠাবেন?\n\nনমুনা: ${list[0].message}`)) queueSms(list, 'bulk');
    };
  };
  const log = async () => {
    const r = (await getAll('smsLog')).sort((a, b) => (b.ts || '').localeCompare(a.ts || '')).slice(0, 150);
    $('#tabc').innerHTML = `<div class="bar"><button class="btn" data-act="retrySms">↻ পেন্ডিং/ব্যর্থ পুনরায় পাঠান</button></div>` + TB('sl', ['সময়', 'নম্বর', 'নাম', 'বার্তা', 'অবস্থা'], r.map(x => [esc((x.ts || '').slice(0, 16).replace('T', ' ')), bn(x.number), esc(x.name || ''), `<div style="white-space:normal;max-width:380px">${esc(x.message)}</div>`, x.status === 'sent' ? '<span class="pill g">পাঠানো</span>' : x.status === 'failed' ? '<span class="pill r">ব্যর্থ</span>' : '<span class="pill o">অপেক্ষমাণ</span>']));
  };
  tabs(t => t === 'c' ? compose() : log()); compose();
};
A.retrySms = async () => { const p = (await getAll('smsLog')).filter(x => x.status !== 'sent'); if (!p.length) return toast('কিছু বাকি নেই'); await sendPending(p); P.sms() };

/* ================= notices ================= */
P.notices = async () => {
  const draw = async () => { const n = (await getAll('notices')).sort((a, b) => (b.date || '').localeCompare(a.date || '') || 0); S._nt = n;
    main().innerHTML = (has('admin', 'operator', 'teacher') ? '<div class="bar"><button class="btn pri" data-act="newNotice">+ নতুন নোটিশ</button></div>' : '') + n.map(x => `<div class="panel"><div style="display:flex;justify-content:space-between;gap:8px"><h3 style="margin:0">${esc(x.title)}</h3><span class="mut">${fmtDate(x.date)}</span></div><div class="mut" style="font-size:12px">প্রাপক: ${esc(x.audience || 'সবাই')}</div><div style="white-space:pre-line;margin-top:6px">${esc(x.body)}</div>${has('admin') ? `<div style="margin-top:8px"><button class="btn sm red" data-act="delNotice" data-id="${x.id}">মুছুন</button></div>` : ''}</div>`).join('') || '<div class="panel mut">কোনো নোটিশ নেই</div>' };
  S.refresh = draw; await draw();
};
A.newNotice = () => modal('নতুন নোটিশ', `${F('শিরোনাম *', 'title', '', 'text', 'required')}${TA('বিবরণ', 'body', '', 'rows="5"')}${SEL('প্রাপক', 'audience', ['সবাই', 'শিক্ষার্থী/অভিভাবক', 'শিক্ষক'].map(x => [x, x]), 'সবাই')}${F('তারিখ', 'date', today(), 'date')}`, async d => { save('notices', null, { title: d.title, body: d.body, audience: d.audience, date: d.date }); setTimeout(() => S.refresh && S.refresh(), 600) });
A.delNotice = d => { if (remove('notices', d.id)) setTimeout(() => S.refresh && S.refresh(), 600) };

/* ================= users ================= */
const ROLES = { admin: 'অ্যাডমিন', accountant: 'অ্যাকাউন্ট্যান্ট', operator: 'রিসিপশন/অপারেটর', teacher: 'শিক্ষক', student: 'শিক্ষার্থী/অভিভাবক' };
const toEmail = id => String(id).includes('@') ? String(id).trim() : String(id).trim().toLowerCase() + '@coaching.local';
P.users = async () => {
  const u = await getAll('users'); S._us = u;
  main().innerHTML = `<div class="bar"><button class="btn pri" data-act="newUser">+ নতুন ইউজার</button></div><div class="mut" style="margin-bottom:8px">লগইন আইডি হিসেবে সাধারণ নাম (যেমন: rahim) দিলেও চলবে। ইউজার তৈরি করতে ইন্টারনেট লাগবে।</div>` +
    TB('ut', ['নাম', 'লগইন আইডি', 'রোল', 'অবস্থা', '~'], u.map(x => [esc(x.name), esc((x.email || '').replace('@coaching.local', '')), ROLES[x.role] || x.role, x.active === false ? '<span class="pill r">বন্ধ</span>' : '<span class="pill g">সক্রিয়</span>', `~<button class="btn sm" data-act="editUser" data-id="${x.id}">এডিট</button>`]));
};
A.newUser = () => modal('নতুন ইউজার', `${F('নাম *', 'name', '', 'text', 'required')}${F('লগইন আইডি / ইমেইল *', 'login', '', 'text', 'required')}${F('পাসওয়ার্ড (কমপক্ষে ৬) *', 'pw', '', 'password', 'required minlength="6"')}${SEL('রোল', 'role', Object.entries(ROLES), 'operator')}${SEL('শিক্ষার্থী (শুধু শিক্ষার্থী/অভিভাবক রোলের জন্য)', 'studentId', S.students.map(s => [s.id, s.name + ' (' + s.stdId + ')']), '', '— নেই —')}`, async d => {
  if (!navigator.onLine) throw new Error('ইউজার তৈরি করতে ইন্টারনেট দরকার');
  if (d.role === 'student' && !d.studentId) throw new Error('শিক্ষার্থী বাছাই করুন');
  const app2 = firebase.initializeApp(cfg, 'sec' + Date.now());
  try { const c = await app2.auth().createUserWithEmailAndPassword(toEmail(d.login), d.pw); const uid = c.user.uid; await app2.auth().signOut();
    await col('users').doc(uid).set({ name: d.name, email: toEmail(d.login), role: d.role, studentId: d.studentId || '', active: true }); audit('নতুন ইউজার', 'users', uid, d.role); toast('ইউজার তৈরি হয়েছে'); setTimeout(() => P.users(), 400) }
  finally { app2.delete() }
});
A.editUser = d => { const x = S._us.find(y => y.id === d.id); modal('ইউজার সম্পাদনা', `${F('নাম', 'name', x.name)}${SEL('রোল', 'role', Object.entries(ROLES), x.role)}${SEL('শিক্ষার্থী', 'studentId', S.students.map(s => [s.id, s.name + ' (' + s.stdId + ')']), x.studentId, '— নেই —')}${SEL('অবস্থা', 'active', [['true', 'সক্রিয়'], ['false', 'বন্ধ']], String(x.active !== false))}`, async f => { if (x.id === S.user.uid && (f.role !== 'admin' || f.active === 'false')) throw new Error('নিজের অ্যাডমিন রোল/অ্যাক্সেস বন্ধ করা যাবে না'); await col('users').doc(x.id).set({ name: f.name, role: f.role, studentId: f.studentId, active: f.active === 'true' }, { merge: true }); audit('ইউজার পরিবর্তন', 'users', x.id, f.role); P.users() }) };

/* ================= audit & backup ================= */
const BK = ['students', 'batches', 'staff', 'attendance', 'ledger', 'expenses', 'incomes', 'holidays', 'payroll', 'staffAtt', 'workRecords', 'exams', 'marks', 'results', 'notices', 'smsLog', 'settings', 'users'];
P.audit = async () => {
  const lg = await col('audit').orderBy('ts', 'desc').limit(200).get().then(s => s.docs.map(d => d.data()));
  main().innerHTML = `<div class="panel"><h3>ব্যাকআপ</h3><p class="mut">সব তথ্য একটি ফাইলে ডাউনলোড হবে। সপ্তাহে অন্তত একবার নিন এবং ফাইলটি Google Drive/পেনড্রাইভে রাখুন।</p><button class="btn pri" data-act="backup">⬇ ব্যাকআপ ডাউনলোড</button> <label class="btn">⬆ রিস্টোর (JSON ফাইল)<input type="file" accept=".json" id="rst" hidden></label><div class="mut" style="margin-top:6px">সর্বশেষ ব্যাকআপ: ${localStorage.getItem('lastBackup') ? new Date(+localStorage.getItem('lastBackup')).toLocaleString('bn-BD') : 'নেওয়া হয়নি'}</div></div>
   <div class="panel"><h3>অডিট লগ (সর্বশেষ ২০০টি)</h3>${TBAR('al', 'অডিট লগ')}${TB('al', ['সময়', 'ইউজার', 'লগইন আইডি', 'রোল', 'কাজ', 'বিভাগ', 'বিবরণ'], lg.map(x => [esc((x.ts || '').slice(0, 16).replace('T', ' ')), esc(x.user), esc(x.login || ''), ROLES[x.role] || '', esc(x.action), esc(x.coll), esc(x.note || '')]))}</div>`;
  $('#rst').onchange = async e => {
    const f = e.target.files[0]; if (!f) return; if (!confirm('ফাইলের তথ্য বর্তমান ডেটার সাথে মিশে যাবে/আপডেট হবে। চালিয়ে যাবেন?')) return;
    const j = JSON.parse(await f.text()); let n = 0;
    for (const [c, arr] of Object.entries(j)) { if (!BK.includes(c) || c === 'users') continue; saveMany(c, arr.map(({ id, ...data }) => ({ id, data })), 'রিস্টোর'); n += arr.length }
    toast(bn(n) + 'টি রেকর্ড রিস্টোর হচ্ছে…');
  };
};
A.backup = async () => { toast('ব্যাকআপ তৈরি হচ্ছে…'); const out = {}; for (const c of BK) out[c] = await getAll(c); download(`coaching-backup-${today()}.json`, JSON.stringify(out)); localStorage.setItem('lastBackup', Date.now()); audit('ব্যাকআপ', 'backup') };

/* ================= settings ================= */
P.settings = async () => {
  const s = S.settings, g = S.sms || {};
  main().innerHTML = `<form class="panel" id="sf"><h3>প্রতিষ্ঠানের তথ্য</h3><div class="grid">${F('প্রতিষ্ঠানের নাম', 'name', s.name)}${F('স্লোগান (ঐচ্ছিক)', 'slogan', s.slogan || '')}${F('ঠিকানা', 'address', s.address)}${F('মোবাইল', 'phone', s.phone)}${F('পরিচালক/অধ্যক্ষের নাম', 'director', s.director)}${F('নতুন ইউজারের ডিফল্ট পাসওয়ার্ড (ফাঁকা = প্রতিবার র‍্যান্ডম)', 'defaultPassword', (S.sms || {}).defaultPassword || '')}${F('শিক্ষার্থী আইডির বছর (২ অঙ্ক, যেমন 27)', 'idYear', (S.sms || {}).idYear || '', 'text', 'maxlength="2" placeholder="ফাঁকা = চলতি বছর"')}</div>
   <div class="grid"><label class="f"><span>লোগো</span><input type="file" id="lg" accept="image/*"></label><label class="f"><span>পরিচালকের স্বাক্ষর (সাদা ব্যাকগ্রাউন্ডে ছবি)</span><input type="file" id="sg" accept="image/*"></label></div>
   ${s.logo ? `<img src="${s.logo}" style="height:40px">` : ''} ${s.sign ? `<img src="${s.sign}" style="height:40px">` : ''}
   <h3 style="margin-top:16px">SMS টেমপ্লেট</h3><label class="f"><span><input type="checkbox" name="autoSmsAbsent" ${s.autoSmsAbsent ? 'checked' : ''}> হাজিরা সেভ করলে অনুপস্থিতদের অভিভাবকের কাছে স্বয়ংক্রিয় SMS যাবে</span></label>
   ${TA('অনুপস্থিতি ({name} {date} {batch} {center})', 'tplAbsent', s.tplAbsent || 'আপনার সন্তান {name} আজ {date} ক্লাসে অনুপস্থিত ছিল। — {center}')}${TA('বকেয়া রিমাইন্ডার ({name} {due} {batch} {center})', 'tplDue', s.tplDue || 'প্রিয় অভিভাবক, {name} এর বকেয়া {due} টাকা। অনুগ্রহ করে পরিশোধ করুন। — {center}')}${TA('রেজাল্ট ({name} {exam} {total} {gpa} {pos} {status} {center})', 'tplResult', s.tplResult || '{name} এর {exam} ফলাফল: মোট {total}, GPA {gpa}, পজিশন {pos}, {status}। — {center}')}
   <h3 style="margin-top:16px">SMS গেটওয়ে</h3><p class="mut">URL এ {key} {sender} {number} {message} বসবে। উদাহরণ (BulkSMSBD): https://bulksmsbd.net/api/smsapi?api_key={key}&type=text&number={number}&senderid={sender}&message={message}</p>
   ${F('গেটওয়ে URL (GET)', 'url', g.url || '')}<div class="grid">${F('API Key', 'key', g.key || '')}${F('Sender ID', 'sender', g.sender || '')}</div>
   <div class="acts"><button class="btn pri">সেভ করুন</button></div></form>`;
  const pend = {};
  $('#lg').onchange = async e => pend.logo = await shrinkImage(e.target.files[0], 200, 200, .85);
  $('#sg').onchange = async e => pend.sign = await shrinkImage(e.target.files[0], 300, 120, .85);
  $('#sf').onsubmit = e => { e.preventDefault(); const d = fd(e.target);
    save('settings', 'main', { name: d.name, slogan: d.slogan || '', address: d.address, phone: d.phone, director: d.director, autoSmsAbsent: !!d.autoSmsAbsent, tplAbsent: d.tplAbsent, tplDue: d.tplDue, tplResult: d.tplResult, ...pend });
    S.sms = { url: d.url.trim(), key: d.key.trim(), sender: d.sender.trim(), defaultPassword: (d.defaultPassword || '').trim(), idYear: String(d.idYear || '').replace(/\D/g, '').slice(0, 2) }; save('settings', 'sms', S.sms); toast('সেটিংস সেভ হয়েছে') };
};

/* ================= student / parent portal ================= */
P.me = async () => {
  const sid = S.user.studentId; if (!sid) { main().innerHTML = '<div class="panel">আপনার অ্যাকাউন্টে কোনো শিক্ষার্থী যুক্ত নেই। অ্যাডমিনের সাথে যোগাযোগ করুন।</div>'; return }
  const pa = permOK('me_attendance'), pr = permOK('me_results'), pf = permOK('me_fees'), pn = permOK('me_notices');
  const pb = permOK('me_routine');
  const [sd, att, res, led, nt] = await Promise.all([col('students').doc(sid).get(), pa ? getAll('attendance', ['studentId', '==', sid]) : [], pr ? getAll('results', ['studentId', '==', sid]) : [], pf ? getAll('ledger', ['studentId', '==', sid]) : [], pn ? getAll('notices') : []]);
  const s = { id: sid, ...sd.data() }, f = fin(withVirtual(s, led)), bt = pb && s.batchId ? await col('batches').doc(s.batchId).get().then(x => x.exists ? { id: x.id, ...x.data() } : null).catch(() => null) : null, pres = att.filter(a => a.status === 'P').length;
  main().innerHTML = `<div class="panel" style="display:flex;gap:14px">${s.photo ? `<img src="${s.photo}" style="width:90px;height:110px;object-fit:cover;border-radius:8px">` : ''}<div><h2 style="margin:0">${esc(s.name)}</h2><div class="mut">আইডি: ${s.stdId} · রোল: ${bn(s.roll || '')}</div></div></div>
   <div class="cards">${pa ? `<div class="card"><div class="n">${att.length ? bn(Math.round(pres / att.length * 100)) : '০'}%</div><div class="l">উপস্থিতি</div></div>` : ''}${pf ? `<div class="card ${f.due > 0 ? 'red' : ''}"><div class="n">${money(f.due)}</div><div class="l">বকেয়া</div></div>` : ''}</div>
   ${bt && bt.routine ? `<div class="panel"><h3>ক্লাস রুটিন</h3>${routineHtml(bt)}</div>` : ''}
   ${pr ? `<div class="panel"><h3>ফলাফল</h3>${TB('mr', ['পরীক্ষা', 'তারিখ', 'মোট', 'GPA', 'গ্রেড', 'পজিশন', 'ফলাফল'], res.sort((a, b) => b.date.localeCompare(a.date)).map(r => [esc(r.examName), fmtDate(r.date), bn(r.total) + '/' + bn(r.full), bn(num(r.gpa).toFixed(2)), r.grade, bn(r.pos), r.status]))}</div>` : ''}
   ${pf ? `<div class="panel"><h3>ফি লেজার</h3>${TB('ml', ['তারিখ', 'খাত', 'ধরন', 'পরিমাণ'], led.sort((a, b) => b.date.localeCompare(a.date)).map(r => [fmtDate(r.date), esc(r.head), LT(r), money(r.amount)]))}</div>` : ''}
   ${pn ? `<div class="panel"><h3>নোটিশ</h3>${nt.filter(n => n.audience !== 'শিক্ষক').sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).map(n => `<div style="margin-bottom:8px"><b>${esc(n.title)}</b> <span class="mut">${fmtDate(n.date)}</span><div style="white-space:pre-line">${esc(n.body)}</div></div>`).join('')}</div>` : ''}`;
};

/* ================= boot / auth ================= */
function showLogin(msg) { $('#app').hidden = true; $('#login').hidden = false; $('#lerr').textContent = msg || '' }
function boot() {
  $('#net').onclick = () => {};
  const setNet = () => { const n = $('#net'); n.textContent = navigator.onLine ? 'অনলাইন' : 'অফলাইন (সেভ হবে, নেট এলে সিঙ্ক)'; n.classList.toggle('off', !navigator.onLine) };
  window.addEventListener('online', () => { setNet(); processPending() }); window.addEventListener('offline', setNet); setNet();
  $('#menuBtn').onclick = () => document.body.classList.toggle('menu');
  document.addEventListener('click', e => { if (document.body.classList.contains('menu') && !e.target.closest('#side') && !e.target.closest('#menuBtn')) document.body.classList.remove('menu') });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (!configured) { $('#login').hidden = false; $('#lform').innerHTML = '<h2>সেটআপ বাকি</h2><p>firebase-config.js ফাইলে আপনার Firebase প্রজেক্টের তথ্য বসান। README.md তে ধাপগুলো দেওয়া আছে।</p>'; return }
  $('#lform').onsubmit = async e => { e.preventDefault(); $('#lerr').textContent = ''; try { await auth.signInWithEmailAndPassword(toEmail($('#lu').value), $('#lp').value) } catch (er) { $('#lerr').textContent = 'লগইন ব্যর্থ: আইডি/পাসওয়ার্ড বা ইন্টারনেট চেক করুন' } };
  $('#logout').onclick = async () => { await auth.signOut(); location.reload() };
  auth.onAuthStateChanged(async u => {
    if (!u) return showLogin();
    let prof = null;
    try {
      const snap = await col('users').doc(u.uid).get();
      if (snap.exists) prof = { uid: u.uid, ...snap.data() };
    } catch (er) { const c = localStorage.getItem('prof_' + u.uid); if (c) prof = JSON.parse(c); else { await auth.signOut(); return showLogin('অফলাইনে প্রথমবার লগইন সম্ভব নয়, ইন্টারনেট দিন') } }
    if (!prof) { await auth.signOut(); return showLogin('এই অ্যাকাউন্টের অনুমতি নেই। অ্যাডমিনের সাথে যোগাযোগ করুন।') }
    if (prof.active === false) { await auth.signOut(); return showLogin('আপনার অ্যাকাউন্ট বন্ধ করা আছে') }
    localStorage.setItem('prof_' + u.uid, JSON.stringify(prof));
    startApp(prof);
  });
}
function startApp(prof) {
  S.user = prof; S.role = prof.role; $('#login').hidden = true; $('#app').hidden = false;
  const onCore = () => { if (S.refresh) S.refresh() };
  const err = e => console.warn('listen', e.code);
  if (S.role !== 'student') {
    col(isTeacherRole() ? 'sp' : 'students').onSnapshot(s => { S.students = s.docs.map(d => ({ id: d.id, ...d.data() })); onCore() }, err);
    col('batches').onSnapshot(s => { S.batches = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.name || '').localeCompare(b.name || '')); onCore() }, err);
    col('holidays').onSnapshot(s => { S.holidays = s.docs.map(d => ({ id: d.id, ...d.data() })); onCore() }, err);
    if (has('admin', 'accountant', 'operator')) col('staff').onSnapshot(s => { S.staff = s.docs.map(d => ({ id: d.id, ...d.data() })); onCore() }, err);
  }
  const home = () => S.role === 'student' ? 'me' : 'dashboard';
  col('settings').doc('perms').onSnapshot(s => {
    S.perms = s.exists ? s.data() : {}; buildMenu();
    if (!S._nav) { S._nav = 1; go(home()) }
    else if (!pageAllowed(S.page)) go(home());
    else if (S.role === 'student' && S.page) go(S.page);
  }, e => { console.warn('perms', e.code); if (!S._nav) { S._nav = 1; go(home()) } });
  if (['teacher', 'senior_teacher', 'student'].includes(S.role)) setTimeout(() => { if (!S._nav) { S._nav = 1; go(home()) } }, 4000);
  col('settings').doc('main').onSnapshot(s => { S.settings = s.exists ? s.data() : {}; buildMenu() }, err);
  if (has('admin', 'accountant', 'operator')) col('settings').doc('sms').onSnapshot(s => { S.sms = s.exists ? s.data() : {}; processPending() }, err);
  buildMenu(); if (!['teacher', 'senior_teacher', 'student'].includes(S.role)) { S._nav = 1; go('dashboard') }
}
// boot() app3.js থেকে চালু হয়
