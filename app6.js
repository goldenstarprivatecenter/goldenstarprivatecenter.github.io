'use strict';
(window.__parts = window.__parts || []).push('app6.js');
/* app6.js: ক্যাশবুক/লেজার, শিক্ষার্থীর আলাদা পেজ, এডমিট কার্ড, পরীক্ষার হাজিরা শিট, ব্যাকআপ PDF, মেনু */
(() => {
  /* ---------- মেনু ---------- */
  const keepOp = ['attendance', 'staffatt', 'notices'];
  MENU.forEach(m => { m[3] = m[3].filter(r => r !== 'operator' || keepOp.includes(m[0])); if (keepOp.includes(m[0]) && !m[3].includes('operator')) m[3].push('operator') });
  ['dashboard', 'leaves', 'notices', 'batches'].forEach(id => { const m = MENU.find(x => x[0] === id); if (m && !m[3].includes('staff')) m[3].push('staff') });
  const ei = MENU.findIndex(m => m[0] === 'expenses');
  MENU.splice(ei + 2, 0, ['cashbook', '📒', 'ক্যাশবুক / লেজার', ['admin', 'manager', 'accountant']]);
  const mi = MENU.findIndex(m => m[0] === 'me');
  MENU.splice(mi + 1, 0, ['myroutine', '📚', 'ক্লাস রুটিন', ['student']], ['myatt', '✅', 'আমার হাজিরা', ['student']], ['myres', '🏆', 'ফলাফল', ['student']], ['myfee', '💰', 'ফি লেজার', ['student']]);
  ['salaryPayments', 'leaves', 'cashbook', 'incomes', 'holidays'].forEach(c => { if (!BK.includes(c)) BK.push(c) });
  const ORDf = n => (window.ORD ? window.ORD(n) : bn(n));
  const pad = n => String(n).padStart(2, '0');
  const monthEnd = m => { const [y, mo] = m.split('-').map(Number); return `${m}-${pad(new Date(y, mo, 0).getDate())}` };
  const monthStart = m => m + '-01';

  /* ============ ক্যাশবুক / লেজার ============ */
  let CB = null;
  const entryKey = e => e.src + '|' + e.id;
  async function cbData(m) {
    const op = await col('cashbook').doc('open').get().then(x => x.exists ? x.data() : {}).catch(() => ({}));
    const from = op.from || '2000-01-01', end = monthEnd(m);
    const [led, exp, sal, cls, inc] = await Promise.all([getRange('ledger', from, end), getRange('expenses', from, end), getRange('salaryPayments', from, end), getAll('cashbook'), getRange('incomes', from, end)]);
    const E = [];
    led.filter(r => r.type === 'payment' && num(r.amount) > 0).forEach(r => E.push({ src: 'ledger', id: r.id, date: r.date, kind: 'in', amount: num(r.amount), title: `${stu(r.studentId).name} · ${r.head || 'ফি'}${r.month ? ' (' + monthName(r.month) + ')' : ''}`, ref: r.receiptNo || '', note: r.note || '' }));
    inc.forEach(r => E.push({ src: 'incomes', id: r.id, date: r.date, kind: 'in', amount: num(r.amount), title: `${r.category || 'অন্যান্য আয়'}${r.payee ? ' · ' + r.payee : ''}${r.note ? ' - ' + r.note : ''}`, ref: r.receiptNo || '', note: r.note || '' }));
    exp.forEach(r => E.push({ src: 'expenses', id: r.id, date: r.date, kind: 'out', amount: num(r.amount), title: `${r.category || 'খরচ'}${r.payee ? ' · ' + r.payee : ''}${r.note ? ' - ' + r.note : ''}`, ref: r.voucherNo || '', note: r.note || '' }));
    sal.forEach(r => E.push({ src: 'salaryPayments', id: r.id, date: r.date, kind: 'sal', amount: num(r.amount), title: `বেতন · ${staffName(r.staffId)} (${r.month ? monthName(r.month) : ''})`, ref: r.note || '', note: r.note || '' }));
    E.sort((a, b) => a.date.localeCompare(b.date) || (a.src > b.src ? 1 : -1));
    const closes = Object.fromEntries(cls.filter(x => String(x.id).startsWith('d_')).map(x => [x.date, x]));
    return { op, from, E, closes };
  }
  const sumDay = list => list.reduce((a, e) => { if (e.kind === 'in') a.in += e.amount; else if (e.kind === 'out') a.out += e.amount; else a.sal += e.amount; return a }, { in: 0, out: 0, sal: 0 });
  function cbCompute(D, m) {
    const ms = monthStart(m), me = monthEnd(m), by = {};
    D.E.forEach(e => (by[e.date] = by[e.date] || []).push(e));
    let bal = num(D.op.opening);
    D.E.filter(e => e.date >= D.from && e.date < ms).forEach(e => bal += e.kind === 'in' ? e.amount : -e.amount);
    const opening = bal, dates = [...new Set([...Object.keys(by).filter(d => d >= ms && d <= me), ...Object.keys(D.closes).filter(d => d >= ms && d <= me)])].sort();
    const days = dates.map(d => { const t = sumDay(by[d] || []); const open = bal; bal += t.in - t.out - t.sal; return { date: d, ...t, open, close: bal, list: by[d] || [], cl: D.closes[d] } });
    const tot = days.reduce((a, d) => ({ in: a.in + d.in, out: a.out + d.out, sal: a.sal + d.sal }), { in: 0, out: 0, sal: 0 });
    return { opening, closing: bal, days, tot, byDate: by };
  }
  P.cashbook = async () => {
    main().innerHTML = `<div class="bar"><input type="month" id="cm" value="${monthNow()}"><button class="btn pri" data-act="cbToday">📅 আজকের হিসাব</button><label class="mut">যেকোনো দিন: <input type="date" id="cday" value="${today()}"></label><button class="btn" data-act="cbPick">দেখুন</button>${has('admin') ? '<button class="btn" data-act="cbOpen">⚙ শুরুর ব্যালেন্স</button>' : ''}</div><div id="cout">${loading}</div>`;
    const draw = async () => {
      const m = $('#cm').value, D = await cbData(m), R = cbCompute(D, m); CB = { m, D, R, ent: {} }; D.E.forEach(e => CB.ent[entryKey(e)] = e);
      const unclosed = R.days.filter(d => !d.cl && d.date < today()).length, changed = R.days.filter(d => d.cl && (Math.abs(num(d.cl.system) - d.close) > 0.001)).length;
      let run = R.opening; const LR = R.days.flatMap(d => d.list.map(e => { run += e.kind === 'in' ? e.amount : -e.amount; return { date: e.date, e, run } }));
      $('#cout').innerHTML = `<div class="cards"><div class="card"><div class="n">${money(R.opening)}</div><div class="l">মাসের শুরুর ব্যালেন্স</div></div><div class="card"><div class="n" style="color:#0f6b4f">${money(R.tot.in)}</div><div class="l">মোট জমা (ফি ইত্যাদি)</div></div><div class="card red"><div class="n">${money(R.tot.out)}</div><div class="l">মোট খরচ</div></div><div class="card red"><div class="n">${money(R.tot.sal)}</div><div class="l">বেতন প্রদান</div></div><div class="card"><div class="n">${money(R.closing)}</div><div class="l">মাস শেষে ব্যালেন্স</div></div>${unclosed ? `<div class="card red"><div class="n">${bn(unclosed)}</div><div class="l">দিন ক্লোজ করা হয়নি</div></div>` : ''}${changed ? `<div class="card red"><div class="n">${bn(changed)}</div><div class="l">ক্লোজের পর বদলেছে</div></div>` : ''}</div>
       <p class="mut">দিনের শেষে "ক্লোজ" চেপে হাতের নগদ টাকা গুনে মিলিয়ে নিন। কোনো দিনের ভুল ধরা পড়লে সেই দিনের তালিকা থেকে এন্ট্রি সংশোধন করুন, মাসের হিসাব নিজে থেকেই ঠিক হয়ে যাবে।</p>
       ${TBAR('cbd', 'ক্যাশবুক দৈনিক - ' + monthName(m))}${TB('cbd', ['তারিখ', 'শুরুর ব্যালেন্স', 'জমা', 'খরচ', 'বেতন', 'শেষ ব্যালেন্স', 'গণনাকৃত নগদ', 'পার্থক্য', 'অবস্থা', '~'], R.days.map(d => { const ch = d.cl && Math.abs(num(d.cl.system) - d.close) > 0.001; return [fmtDate(d.date) + ' ' + dayOfDate(d.date), money(d.open), money(d.in), money(d.out), money(d.sal), money(d.close), d.cl ? money(d.cl.counted) : '—', d.cl ? (num(d.cl.diff) ? `<b style="color:#c0392b">${money(d.cl.diff)}</b>` : '০') : '—', d.cl ? (ch ? '<span class="pill r">⚠ ক্লোজের পর বদলেছে</span>' : '<span class="pill g">ক্লোজ ✔</span>') : '<span class="pill o">খোলা</span>', `~<button class="btn sm" data-act="cbDay" data-date="${d.date}">${has('admin') ? 'দেখুন / ক্লোজ / সংশোধন' : 'দেখুন'}</button>`] }), `<tr><td><b>মোট</b></td><td></td><td><b>${money(R.tot.in)}</b></td><td><b>${money(R.tot.out)}</b></td><td><b>${money(R.tot.sal)}</b></td><td><b>${money(R.closing)}</b></td><td colspan="4"></td></tr>`)}
       <h3 style="margin-top:18px">লেজার (সব এন্ট্রি)</h3><div class="bar"><label class="mut">তারিখ থেকে <input type="date" id="lf" value="${m}-01" min="${m}-01" max="${m}-31"></label><label class="mut">পর্যন্ত <input type="date" id="lt" value="${m}-31" min="${m}-01" max="${m}-31"></label><select id="ls"><option value="asc">তারিখ: পুরনো আগে</option><option value="desc">তারিখ: নতুন আগে</option></select><button class="btn sm" id="lone">শুধু একদিন</button></div><div id="lled"></div>`;
       const drawL = () => {
         const f = $('#lf').value || m + '-01', to = $('#lt').value || m + '-31', desc = $('#ls').value === 'desc';
         let L = LR.filter(x => x.date >= f && x.date <= to); if (desc) L = L.slice().reverse();
         const tin = L.reduce((a, x) => a + (x.e.kind === 'in' ? x.e.amount : 0), 0), tout = L.reduce((a, x) => a + (x.e.kind !== 'in' ? x.e.amount : 0), 0);
         $('#lled').innerHTML = `<div class="cards"><div class="card"><div class="n" style="color:#0f6b4f">${money(tin)}</div><div class="l">জমা (${f === to ? fmtDate(f) : 'বাছাই করা সময়'})</div></div><div class="card red"><div class="n">${money(tout)}</div><div class="l">খরচ + বেতন</div></div><div class="card"><div class="n">${money(tin - tout)}</div><div class="l">নিট</div></div></div>` + TBAR('cbl', 'ক্যাশ লেজার - ' + monthName(m)) + TB('cbl', ['তারিখ', 'রশিদ/ভাউচার', 'বিবরণ', 'ধরন', 'জমা', 'খরচ', 'ব্যালেন্স'], L.map(({ e, run }) => [fmtDate(e.date), esc(e.ref), esc(e.title), e.kind === 'in' ? '<span class="pill g">জমা</span>' : e.kind === 'sal' ? '<span class="pill o">বেতন</span>' : '<span class="pill r">খরচ</span>', e.kind === 'in' ? money(e.amount) : '', e.kind !== 'in' ? money(e.amount) : '', money(run)]), `<tr><td colspan="4"><b>মোট</b></td><td><b>${money(tin)}</b></td><td><b>${money(tout)}</b></td><td></td></tr>`);
       };
       ['lf', 'lt', 'ls'].forEach(i => $('#' + i).onchange = drawL);
       $('#lone').onclick = () => { const d = prompt('কোন তারিখ? (YYYY-MM-DD)', today()); if (!d) return; $('#lf').value = d; $('#lt').value = d; drawL() };
       drawL();
    };
    $('#cm').onchange = draw; S.refresh = draw; await draw();
  };
  const cbGo = async d => { if (d.slice(0, 7) !== $('#cm').value) { $('#cm').value = d.slice(0, 7); await $('#cm').onchange() } A.cbDay({ date: d }) };
  A.cbToday = () => cbGo(today());
  A.cbPick = () => { const d = $('#cday').value; if (!d) return toast('তারিখ বাছাই করুন', 1); cbGo(d) };
  A.cbOpen = async () => { const op = await col('cashbook').doc('open').get().then(x => x.exists ? x.data() : {}).catch(() => ({}));
    modal('ক্যাশবুকের শুরুর ব্যালেন্স', `<p class="mut">সফটওয়্যারে ক্যাশবুক শুরুর দিনে হাতে/ব্যাংকে যত টাকা ছিল তা এখানে দিন। এই তারিখের আগের এন্ট্রি হিসাবে ধরা হবে না।</p><div class="grid">${F('শুরুর তারিখ', 'from', op.from || today(), 'date', 'required')}${F('শুরুর ব্যালেন্স (টাকা)', 'opening', op.opening ?? 0, 'number', 'required')}</div>`,
      async d => { save('cashbook', 'open', { from: d.from, opening: num(d.opening) }); setTimeout(() => S.refresh && S.refresh(), 600) }) };
  const dayBal = date => { const r = CB.R.days.find(d => d.date === date); return r };
  A.cbDay = d => {
    const date = d.date; let day = dayBal(date); if (!day) { const prevBal = CB.R.days.filter(x => x.date < date).slice(-1)[0]; day = { date, in: 0, out: 0, sal: 0, open: prevBal ? prevBal.close : CB.R.opening, close: prevBal ? prevBal.close : CB.R.opening, list: [], cl: CB.D.closes[date] } }
    const adm = has('admin'), cl = day.cl, changed = cl && Math.abs(num(cl.system) - day.close) > 0.001;
    const list = day.list.map(e => `<tr><td>${esc(e.ref)}</td><td style="white-space:normal">${esc(e.title)}</td><td>${e.kind === 'in' ? '<span class="pill g">জমা</span>' : e.kind === 'sal' ? '<span class="pill o">বেতন</span>' : '<span class="pill r">খরচ</span>'}</td><td>${money(e.amount)}</td><td>${adm ? `<button type="button" class="btn sm" data-act="cbEdit" data-k="${entryKey(e)}" data-date="${date}">সংশোধন</button> <button type="button" class="btn sm red" data-act="cbDel" data-k="${entryKey(e)}" data-date="${date}">✕</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="5" class="mut">এই দিনে কোনো এন্ট্রি নেই</td></tr>';
    modal(`ক্যাশবুক: ${fmtDate(date)}`, `<div class="cards"><div class="card"><div class="n">${money(day.open)}</div><div class="l">শুরুর ব্যালেন্স</div></div><div class="card"><div class="n">${money(day.in)}</div><div class="l">জমা</div></div><div class="card red"><div class="n">${money(day.out + day.sal)}</div><div class="l">খরচ + বেতন</div></div><div class="card"><div class="n">${money(day.close)}</div><div class="l">হওয়া উচিত নগদ</div></div></div>
      <div class="tw"><table><thead><tr><th>রশিদ</th><th>বিবরণ</th><th>ধরন</th><th>টাকা</th><th></th></tr></thead><tbody>${list}</tbody></table></div>
      ${cl ? `<div class="panel" style="margin-top:10px">ক্লোজ করা হয়েছে: গণনাকৃত নগদ <b>${money(cl.counted)}</b>, পার্থক্য <b>${money(cl.diff)}</b>${cl.note ? ' · ' + esc(cl.note) : ''}<div class="mut">${esc(cl.by || '')}</div>${changed ? `<div style="color:#c0392b;margin-top:4px">⚠ ক্লোজের সময় হিসাব ছিল ${money(cl.system)}, এখন ${money(day.close)}। সংশোধনের পর আবার ক্লোজ করুন।</div>` : ''}</div>` : ''}
      ${adm ? `<div class="grid" style="margin-top:10px">${F('হাতে/ড্রয়ারে গোনা নগদ টাকা', 'counted', cl ? cl.counted : day.close, 'number')}${F('নোট (পার্থক্য হলে কারণ)', 'note', cl ? cl.note : '')}</div>${cl ? '<button type="button" class="btn red sm" data-act="cbOpenDay" data-date="' + date + '">🔓 ক্লোজ খুলুন</button>' : ''}` : ''}`,
      adm ? async f => { const counted = num(f.counted); save('cashbook', 'd_' + date, { date, system: day.close, inc: day.in, out: day.out, sal: day.sal, counted, diff: counted - day.close, note: f.note || '', by: S.user.name, closedAt: new Date().toISOString() }); toast('দিনের হিসাব ক্লোজ হয়েছে'); setTimeout(() => S.refresh && S.refresh(), 600) } : null, { wide: true, saveText: cl ? 'আবার ক্লোজ করুন' : 'দিন ক্লোজ করুন' });
  };
  A.cbOpenDay = d => { if (!confirm('এই দিনের ক্লোজ খুলবেন?')) return; remove2('cashbook', 'd_' + d.date); closeModal(); setTimeout(() => S.refresh && S.refresh(), 600) };
  const remove2 = (c, id) => { col(c).doc(id).delete().catch(() => {}); audit('ডিলিট', c, id, 'ক্লোজ খোলা') };
  const reopenDay = date => setTimeout(() => { S.refresh && S.refresh(); setTimeout(() => A.cbDay({ date }), 700) }, 500);
  A.cbEdit = d => {
    const e = CB.ent[d.k]; if (!e) return; closeModal();
    modal('এন্ট্রি সংশোধন: ' + esc(e.title), `<p class="mut">রশিদ/ভাউচার: ${esc(e.ref)}</p><div class="grid">${F('তারিখ', 'date', e.date, 'date', 'required')}${F('টাকা', 'amount', e.amount, 'number', 'required')}</div>${F('নোট / কারণ', 'note', e.note)}<p class="mut">সংশোধনের তথ্য অডিট লগে থাকবে।</p>`,
      async f => { if (num(f.amount) <= 0) throw new Error('টাকা দিন'); save(e.src, e.id, { date: f.date, amount: num(f.amount), note: f.note || '' }); toast('সংশোধন হয়েছে'); reopenDay(f.date) });
  };
  A.cbDel = d => { const e = CB.ent[d.k]; if (!e) return; if (!confirm('এই এন্ট্রি মুছে ফেলবেন? (অডিট লগে থাকবে)')) return; col(e.src).doc(e.id).delete().catch(er => toast(er.message, 1)); audit('ডিলিট', e.src, e.id, e.title + ' ' + e.amount); closeModal(); reopenDay(d.date) };

  /* ============ শিক্ষার্থীর পেজ ============ */
  const myId = () => S.user.studentId;
  const noStu = () => { main().innerHTML = '<div class="panel">আপনার অ্যাকাউন্টে কোনো শিক্ষার্থী যুক্ত নেই। অফিসে যোগাযোগ করুন।</div>' };
  const myBatch = async s => s.batchId ? col('batches').doc(s.batchId).get().then(x => x.exists ? { id: x.id, ...x.data() } : null).catch(() => null) : null;
  P.me = async () => {
    const sid = myId(); if (!sid) return noStu();
    const sd = await col('students').doc(sid).get(); const s = { id: sid, ...sd.data() }, b = await myBatch(s);
    const row = (k, v) => v ? `<tr><th style="width:38%;text-align:left">${k}</th><td style="text-align:left">${v}</td></tr>` : '';
    main().innerHTML = `<div class="panel" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">${s.photo ? `<img src="${s.photo}" style="width:90px;height:110px;object-fit:cover;border-radius:8px">` : ''}<div><h2 style="margin:0">${esc(s.name)}</h2><div class="mut">আইডি: ${s.stdId}${s.roll ? ' · রোল: ' + bn(s.roll) : ''}</div></div></div>
     <div class="panel"><h3>আমার তথ্য</h3><div class="tw"><table><tbody>${row('শিক্ষার্থীর নাম', esc(s.name))}${row('আইডি নম্বর', esc(s.stdId))}${row('ব্যাচ', b ? esc(b.name) : '')}${row('শ্রেণি', esc(s.grade || ''))}${row('রোল', bn(s.roll || ''))}${row('বিদ্যালয়/কলেজ', esc(s.school || ''))}${row('অভিভাবকের নাম', esc(s.guardianName || ''))}${row('অভিভাবকের মোবাইল', esc(s.guardianPhone || ''))}${row('শিক্ষার্থীর মোবাইল', esc(s.phone || ''))}${row('ঠিকানা', esc(s.address || ''))}${row('ভর্তির তারিখ', s.admissionDate ? fmtDate(s.admissionDate) : '')}${row('মাসিক ফি', s.monthlyFee ? money(s.monthlyFee) : '')}${row('মাসিক ছাড়', s.discount ? money(s.discount) : '')}</tbody></table></div><p class="mut">কোনো তথ্য ভুল থাকলে অফিসে জানান।</p></div>`;
  };
  P.myroutine = async () => {
    const sid = myId(); if (!sid) return noStu(); const s = (await col('students').doc(sid).get()).data() || {}; const b = await myBatch(s);
    main().innerHTML = b && b.routine ? `<div class="panel" style="overflow-x:auto"><h3>${esc(b.name)} - ক্লাস রুটিন</h3>${routineHtml(b)}</div>` : '<div class="panel">রুটিন এখনো দেওয়া হয়নি।</div>';
  };
  const ATTL = { P: ['উপস্থিত', 'g'], A: ['অনুপস্থিত', 'r'], L: ['ছুটি', 'o'] };
  P.myatt = async () => {
    const sid = myId(); if (!sid) return noStu();
    main().innerHTML = `<div class="bar"><input type="month" id="am" value="${monthNow()}"><button class="btn" id="aall">সব মাসের সারসংক্ষেপ</button></div><div id="aout">${loading}</div>`;
    const all = (await getAll('attendance', ['studentId', '==', sid])).sort((a, b) => b.date.localeCompare(a.date));
    const cnt = l => ({ P: l.filter(x => x.status === 'P').length, A: l.filter(x => x.status === 'A').length, L: l.filter(x => x.status === 'L').length });
    const rate = c => (c.P + c.A) ? bn(Math.round(c.P / (c.P + c.A) * 100)) + '%' : '—';
    const month = () => { const m = $('#am').value, l = all.filter(x => x.date.startsWith(m)), c = cnt(l);
      $('#aout').innerHTML = `<div class="cards"><div class="card"><div class="n">${bn(c.P)}</div><div class="l">উপস্থিত</div></div><div class="card ${c.A ? 'red' : ''}"><div class="n">${bn(c.A)}</div><div class="l">অনুপস্থিত</div></div><div class="card"><div class="n">${bn(c.L)}</div><div class="l">ছুটি</div></div><div class="card"><div class="n">${rate(c)}</div><div class="l">উপস্থিতির হার</div></div></div>` + TB('mat', ['তারিখ', 'বার', 'অবস্থা'], l.map(x => [fmtDate(x.date), dayOfDate(x.date), `<span class="pill ${ATTL[x.status][1]}">${ATTL[x.status][0]}</span>`])) };
    const years = () => { const g = {}; all.forEach(x => (g[x.date.slice(0, 7)] = g[x.date.slice(0, 7)] || []).push(x)); $('#aout').innerHTML = TB('mat2', ['মাস', 'উপস্থিত', 'অনুপস্থিত', 'ছুটি', 'হার'], Object.keys(g).sort().reverse().map(k => { const c = cnt(g[k]); return [monthName(k), bn(c.P), bn(c.A), bn(c.L), rate(c)] })) };
    $('#am').onchange = month; $('#aall').onclick = years; month();
  };
  P.myres = async () => {
    const sid = myId(); if (!sid) return noStu();
    const [res, exs] = await Promise.all([getAll('results', ['studentId', '==', sid]), getAll('exams')]); res.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    if (!res.length) { main().innerHTML = '<div class="panel">এখনো কোনো ফলাফল প্রকাশিত হয়নি।</div>'; return }
    main().innerHTML = `<div class="bar"><select id="rs">${opt(res.map(r => [r.id, r.examName + ' (' + fmtDate(r.date) + ')']), res[0].id)}</select></div><div id="rout"></div><div class="panel"><h3>সব পরীক্ষার সারসংক্ষেপ</h3>${TB('mrs', ['পরীক্ষা', 'তারিখ', 'মোট', 'GPA', 'গ্রেড', 'মেধাস্থান', 'ফলাফল'], res.map(r => [esc(r.examName), fmtDate(r.date), bn(r.total) + '/' + bn(r.full), bn(num(r.gpa).toFixed(2)), r.grade, ORDf(r.pos), r.status === 'পাস' ? '<span class="pill g">পাস</span>' : '<span class="pill r">' + r.status + '</span>']))}</div>`;
    const show = () => { const r = byId(res, $('#rs').value), e = byId(exs, r.examId), subs = e ? e.subjects : Object.keys(r.scores || {}).map(n => ({ name: n, full: 0 }));
      $('#rout').innerHTML = `<div class="panel"><h3>${esc(r.examName)} - বিষয়ভিত্তিক ফলাফল</h3>${TB('mrd', ['বিষয়', 'পূর্ণমান', 'প্রাপ্ত নম্বর', 'GP', 'অবস্থা'], subs.map(su => { const v = (r.scores || {})[su.name], has1 = v !== undefined, gp = has1 && su.full ? pointOf(num(v) / su.full * 100) : 0; return [esc(su.name), su.full ? bn(su.full) : '', has1 ? bn(num(v)) : 'অনুপস্থিত', su.full ? bn(gp) : '', has1 && su.full ? (gp > 0 ? '<span class="pill g">পাস</span>' : '<span class="pill r">ফেল</span>') : '—'] }), `<tr><td><b>মোট</b></td><td><b>${bn(r.full)}</b></td><td><b>${bn(r.total)}</b></td><td colspan="2"></td></tr>`)}<div class="cards" style="margin-top:10px"><div class="card"><div class="n">${bn(num(r.pct).toFixed(1))}%</div><div class="l">শতকরা</div></div><div class="card"><div class="n">${bn(num(r.gpa).toFixed(2))}</div><div class="l">GPA</div></div><div class="card"><div class="n">${r.grade}</div><div class="l">গ্রেড</div></div><div class="card"><div class="n">${ORDf(r.pos)}</div><div class="l">মেধাস্থান</div></div></div></div>` };
    $('#rs').onchange = show; show();
  };
  P.myfee = async () => {
    const sid = myId(); if (!sid) return noStu(); const sdoc = (S.students || []).find(x => x.id === sid) || (await col('students').doc(sid).get().then(d => ({ id: d.id, ...d.data() })).catch(() => null)); const led0 = await getAll('ledger', ['studentId', '==', sid]); const led = (sdoc ? withVirtual(sdoc, led0) : led0).sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.type === 'charge' ? -1 : 1));
    const f = fin(led); let bal = 0;
    const rows = led.map(r => { const a = num(r.amount); if (r.type === 'charge') bal += a; else if (r.type === 'waiver') bal -= a; else bal -= a + num(r.discount); return [fmtDate(r.date), esc(r.receiptNo || ''), esc(r.head || ''), r.month ? monthName(r.month) : '', LT(r), r.type === 'charge' ? money(a) : '', r.type === 'payment' ? money(a) : r.type === 'waiver' ? money(a) : '', money(bal)] });
    main().innerHTML = `<div class="cards"><div class="card"><div class="n">${money(f.ch)}</div><div class="l">মোট ধার্য</div></div><div class="card"><div class="n" style="color:#0f6b4f">${money(f.pd)}</div><div class="l">মোট জমা</div></div><div class="card"><div class="n">${money(f.ds)}</div><div class="l">মওকুফ/ছাড়</div></div><div class="card ${f.due > 0 ? 'red' : ''}"><div class="n">${money(f.due)}</div><div class="l">বকেয়া</div></div></div><div class="panel"><h3>ফি লেজার (সম্পূর্ণ ইতিহাস)</h3>${TB('mfl', ['তারিখ', 'রশিদ', 'খাত', 'মাস', 'ধরন', 'ধার্য', 'জমা/মওকুফ', 'বকেয়া'], rows)}</div>`;
  };

  /* ============ এডমিট কার্ড ============ */
  const exYear = e => bn((e.date || today()).slice(0, 4));
  A.admit = d => {
    const e = S._ex.find(x => x.id === d.id); const list = examStudents(e).slice().sort(byRoll); if (!list.length) return toast('এই পরীক্ষার ব্যাচে শিক্ষার্থী নেই', 1);
    const st = S.settings || {}, b = byId(S.batches, e.batchId) || {};
    const card = s => `<div class="adm">${st.logo ? `<div class="admwm" style="background-image:url(${st.logo})"></div>` : ''}<div class="admph">${s.photo ? `<img src="${s.photo}">` : 'ছবি'}</div>
      <div class="admh"><b class="a1">${esc(st.name || 'কোচিং সেন্টার')}</b>${st.slogan ? `<div class="a2" style="font-size:11px">“${esc(st.slogan)}”</div>` : ''}<div class="a2">${esc(e.name)} - ${exYear(e)}</div><div class="a3">প্রবেশপত্র</div><div class="a2">শ্রেণি: ${esc(s.grade || b.className || b.name || '')}</div></div>
      <table class="admtb"><tr><td>পরীক্ষার্থীর নাম</td><td>: ${esc(s.name)}</td></tr><tr><td>রোল নং</td><td>: ${esc(s.stdId || '')}</td></tr><tr><td>রেজিস্ট্রেশন নং</td><td>: ${esc(s.stdId || '')}</td></tr><tr><td>স্কুলের নাম</td><td>: ${esc(s.school || '')}</td></tr></table>
      <ul class="admul"><li>পরীক্ষা শুরুর ১৫ মিনিট পূর্বে পরিক্ষার হলে উপস্থিত হতে হবে।</li><li>পরীক্ষার সময় অ্যাডমিট কার্ড অবশ্যই সাথে নিয়ে আসতে হবে। অন্যথায় পরীক্ষা দিতে দেওয়া হবে না।</li><li>পরীক্ষার সময়ঃ- রুটিনে উল্লেখিত সময়।</li></ul>
      <div class="admft"><div class="admbc">${window.__barcodeSvg ? window.__barcodeSvg(s.stdId || '-', '6mm') : ''}</div><div class="admsg">${st.sign ? `<img src="${st.sign}">` : '<div style="height:8mm"></div>'}<div>${esc(st.director || 'পরিচালক')}</div><div>পরিচালক</div></div></div></div>`;
    const css = `<style>@page{size:A4 portrait;margin:8mm}.admg{display:grid;grid-template-columns:1fr 1fr;gap:3mm}.adm{position:relative;height:65mm;border:2px double #000;padding:2mm 3mm;font-size:8px;line-height:1.25;overflow:hidden;box-sizing:border-box;break-inside:avoid}.admwm{position:absolute;inset:0;background-repeat:no-repeat;background-position:center;background-size:38mm;opacity:.1}.admph{position:absolute;right:2.5mm;top:2.5mm;width:17mm;height:21mm;border:1px solid #000;border-radius:3px;font-size:9px;display:flex;align-items:center;justify-content:center;overflow:hidden}.admph img{width:100%;height:100%;object-fit:cover}.admh{text-align:center;padding:0 19mm 0 0}.a1{font-size:13px}.a2{font-size:9px}.a3{font-size:10px;font-weight:700;text-decoration:underline}.admtb{width:100%;border-collapse:collapse;margin-top:1mm;position:relative}.admtb td{border:1px solid #000;padding:.8mm 1.5mm;font-size:9.5px}.admtb td:first-child{width:30%}.admul{margin:1.5mm 0 0 3mm;padding:0;font-size:8px;position:relative}.admft{position:absolute;left:3mm;right:3mm;bottom:1.5mm;display:flex;justify-content:space-between;align-items:flex-end}.admbc{width:34mm}.admsg{text-align:center;font-size:7.5px}.admsg img{height:8mm}</style>`;
    const pages = []; for (let i = 0; i < list.length; i += 8) pages.push(list.slice(i, i + 8));
    printHtml(css + pages.map(p => `<div class="pb admg">${p.map(card).join('')}</div>`).join(''));
  };

  /* ============ পরীক্ষার হাজিরা শিট ============ */
  A.examAtt = d => {
    const e = S._ex.find(x => x.id === d.id); if (!e) return;
    modal('পরীক্ষার হাজিরা শিট', `<p class="mut">${esc(e.name)} · ${esc(batchName(e.batchId))} — শিক্ষার্থীদের নাম নিজে থেকেই বসে যাবে। শিক্ষার্থী স্বাক্ষর করবে, শিক্ষক নম্বর বসাবেন।</p>${SEL('কোন বিষয়ের শিট', 'sub', [['all', 'সব বিষয় (প্রতি বিষয়ে আলাদা শিট)'], ...e.subjects.map((s, i) => [String(i), s.name])], 'all')}`,
      async f => { const subs = f.sub === 'all' ? e.subjects : [e.subjects[+f.sub]]; setTimeout(() => examAttPrint(e, subs), 50) }, { saveText: '🖨 প্রিন্ট' });
  };
  function examAttPrint(e, subs) {
    const list = examStudents(e).slice().sort(byRoll), st = S.settings || {}, per = 15, rowsOf = (l) => l, pages = [];
    subs.forEach(su => { for (let i = 0; i < Math.max(list.length, 1); i += per) pages.push({ su, rows: list.slice(i, i + per), start: i }) });
    const css = `<style>@page{size:A4 portrait;margin:8mm}.ea{border:3px double #000;padding:5mm;height:275mm;box-sizing:border-box;position:relative}.ea h1{margin:0;text-align:center;font-size:26px;letter-spacing:1px}.ea h2{margin:2px 0 6px;text-align:center;font-size:22px;font-style:italic}.ea .ln{display:flex;justify-content:space-between;font-size:13px;border-bottom:1px solid #000;padding:6px 0;margin-bottom:6px}.ea .bx{display:flex;border:1px solid #000;margin-bottom:8px}.ea .bx div{flex:1;padding:4px 6px;font-size:12px;height:16mm}.ea .bx div+div{border-left:1px solid #000}.ea table{width:94%;margin:0 auto;border-collapse:collapse}.ea th,.ea td{border:1px solid #000;padding:2px 4px;font-size:12px;height:13.5mm;text-align:center}.ea td.l{text-align:left}</style>`;
    printHtml(css + pages.map(p => `<div class="pb"><div class="ea"><h1>${esc(st.name || 'কোচিং সেন্টার')}</h1><h2>Exam Attendance Sheet</h2>
      <div class="ln"><span>শ্রেণি:- <b>${esc(batchName(e.batchId))}</b></span><span>বিষয়:- <b>${esc(p.su.name)}</b></span><span>তারিখ:- <b>${bn(fmtDate(e.date))}</b></span><span>পূর্ণমান:- <b>${bn(p.su.full)}</b></span></div>
      <div class="bx"><div>পরীক্ষকের স্বাক্ষর<br>ও তারিখ</div><div>নিরীক্ষকের স্বাক্ষর<br>ও তারিখ${e.invigilator ? '<br><small>(' + esc(e.invigilator) + ')</small>' : ''}</div></div>
      <table><thead><tr><th style="width:17%">আইডি নং</th><th>পরীক্ষার্থীর সম্পূর্ণ নাম</th><th style="width:22%">শিক্ষার্থীর স্বাক্ষর</th><th style="width:13%">প্রাপ্ত নম্বর</th><th style="width:13%">সর্বোচ্চ নম্বর</th></tr></thead><tbody>${p.rows.map(s => `<tr><td>${esc(s.stdId || '')}</td><td class="l">${esc(s.name)}</td><td></td><td></td><td></td></tr>`).join('')}${Array.from({ length: Math.max(0, per - p.rows.length) }, () => '<tr><td></td><td></td><td></td><td></td><td></td></tr>').join('')}</tbody></table></div></div>`).join(''));
  }

  /* ============ ব্যাকআপে PDF রিপোর্ট ============ */
  const _au = P.audit;
  P.audit = async () => { await _au(); const b = $('[data-act=backup]'); if (b) b.insertAdjacentHTML('afterend', ' <button class="btn" data-act="backupPdf">🖨 PDF রিপোর্ট (প্রিন্ট → "Save as PDF")</button>') };
  A.backupPdf = async () => {
    toast('রিপোর্ট তৈরি হচ্ছে…');
    const [led, exp, sal, inc] = await Promise.all([getAll('ledger'), getAll('expenses'), getAll('salaryPayments'), getAll('incomes')]); const fm = finMap(led);
    const mon = {}, day = {}; const add = (d, k, v) => { const m = (d || '').slice(0, 7); (mon[m] = mon[m] || { in: 0, out: 0, sal: 0 })[k] += v; (day[d] = day[d] || { in: 0, out: 0, sal: 0 })[k] += v };
    led.filter(r => r.type === 'payment').forEach(r => add(r.date, 'in', num(r.amount))); exp.forEach(r => add(r.date, 'out', num(r.amount))); inc.forEach(r => add(r.date, 'in', num(r.amount))); sal.forEach(r => add(r.date, 'sal', num(r.amount)));
    const tot = Object.values(mon).reduce((a, x) => ({ in: a.in + x.in, out: a.out + x.out, sal: a.sal + x.sal }), { in: 0, out: 0, sal: 0 });
    const tb = (heads, rows) => `<table class="rs"><thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    const css = '<style>@page{size:A4 portrait;margin:10mm}.rs{border-collapse:collapse;width:100%;font-size:10px}.rs th,.rs td{border:1px solid #000;padding:2px 4px;text-align:left}.rs th{background:#eee}h3{margin:10px 0 4px}</style>';
    printHtml(css + centerHead('ব্যাকআপ রিপোর্ট - ' + bn(fmtDate(today()))) +
      `<h3>১. মাসভিত্তিক আয়-ব্যয়</h3>` + tb(['মাস', 'জমা', 'খরচ', 'বেতন', 'নিট'], [...Object.keys(mon).sort().map(k => [monthName(k), money(mon[k].in), money(mon[k].out), money(mon[k].sal), money(mon[k].in - mon[k].out - mon[k].sal)]), ['<b>সর্বমোট</b>', money(tot.in), money(tot.out), money(tot.sal), money(tot.in - tot.out - tot.sal)]]) +
      `<h3>২. শিক্ষার্থী তালিকা ও বকেয়া</h3>` + tb(['আইডি', 'নাম', 'ব্যাচ', 'রোল', 'অভিভাবকের মোবাইল', 'মাসিক ফি', 'বকেয়া'], S.students.slice().sort((a, b) => String(a.stdId).localeCompare(String(b.stdId))).map(s => [esc(s.stdId || ''), esc(s.name), esc(batchName(s.batchId)), bn(s.roll || ''), esc(s.guardianPhone || ''), money(s.monthlyFee), money(Math.max(0, (fm[s.id] || { due: 0 }).due))])) +
      `<h3>৩. শিক্ষক ও স্টাফ</h3>` + tb(['নাম', 'পদবি', 'মোবাইল', 'ভূমিকা', 'বেতনের রেট'], S.staff.map(s => [esc(s.name), esc(s.post || ''), esc(s.phone || ''), ROLES[s.role] || '', money(s.rate)])) +
      `<h3>৪. ব্যাচ তালিকা</h3>` + tb(['ব্যাচ', 'শিক্ষার্থী'], S.batches.map(b => [esc(b.name), bn(S.students.filter(s => s.batchId === b.id).length)])) +
      `<div class="pb"></div><h3>৫. দৈনিক ক্যাশ হিসাব (জমা / খরচ / বেতন)</h3>` + tb(['তারিখ', 'জমা', 'খরচ', 'বেতন'], Object.keys(day).sort().map(k => [fmtDate(k), money(day[k].in), money(day[k].out), money(day[k].sal)])) +
      `<h3>৬. খরচের তালিকা</h3>` + tb(['তারিখ', 'ভাউচার', 'খাত', 'প্রাপক', 'টাকা'], exp.sort((a, b) => a.date.localeCompare(b.date)).map(r => [fmtDate(r.date), esc(r.voucherNo || ''), esc(r.category || ''), esc(r.payee || ''), money(r.amount)])) +
      `<h3>৭. বেতন প্রদানের তালিকা</h3>` + tb(['তারিখ', 'নাম', 'মাস', 'টাকা', 'নোট'], sal.sort((a, b) => a.date.localeCompare(b.date)).map(r => [fmtDate(r.date), esc(staffName(r.staffId)), r.month ? monthName(r.month) : '', money(r.amount), esc(r.note || '')])));
  };
})();
