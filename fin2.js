'use strict';
(window.__parts = window.__parts || []).push('fin2.js');
/* fin2.js: মাসিক আর্থিক রিপোর্ট (আগের মাসের সাথে তুলনা, প্রিন্ট) + মাস ক্লোজ */
(() => {
  const GUARD = ['ledger', 'expenses', 'incomes', 'salaryPayments'];
  const mk = d => String(d || '').slice(0, 7);
  S.closed = S.closed || {};
  const isClosed = d => !!S.closed[mk(d)];
  let started = false;
  const start = () => { if (started || !S.user) return; started = true; if (!has('admin', 'accountant')) return; col('monthClose').onSnapshot(s => { const o = {}; s.docs.forEach(d => o[d.id] = d.data()); S.closed = o }, e => console.warn('monthClose', e.code)) };
  setInterval(start, 1500);
  const blocked = () => toast('এই মাস ক্লোজ করা আছে — বদলানো যাবে না। (এডমিন মাস আবার খুললে বদলানো যাবে)', 1);

  /* ক্লোজ করা মাসের এন্ট্রি বদল/মোছা আটকানো (সার্ভার রুলেও আটকায়) */
  const _save = window.save, _many = window.saveMany, _remove = window.remove;
  window.save = function (c, id, data) {
    if (GUARD.includes(c) && data && data.date) {
      if (isClosed(data.date)) { blocked(); return id || '' }
      if (id) { col(c).doc(id).get().then(d => { if (d.exists && isClosed(d.data().date)) blocked(); else _save(c, id, data) }).catch(() => _save(c, id, data)); return id }
    }
    return _save(c, id, data);
  };
  window.saveMany = function (c, items, label) {
    if (GUARD.includes(c) && items.some(it => it.data && it.data.date && isClosed(it.data.date))) return blocked();
    return _many(c, items, label);
  };
  window.remove = function (c, id, msg) {
    if (!GUARD.includes(c)) return _remove(c, id, msg);
    if (!confirm(msg || 'মুছে ফেলতে চান?')) return false;
    col(c).doc(id).get().then(d => { if (d.exists && isClosed(d.data().date)) blocked(); else { col(c).doc(id).delete().catch(werr(c)); audit('ডিলিট', c, id) } }).catch(() => {});
    return true;
  };

  const sum = (a, f = 'amount') => a.reduce((s, r) => s + num(r[f]), 0);
  const OWN_IN = 'মালিকের জমা', OWN_OUT = 'মালিকের উত্তোলন', LOAN_OUT = 'ঋণ পরিশোধ';
  /* হিসাব: যে মাসে টাকা এল/গেল সেই মাসে (নগদ ভিত্তি); ঋণ গ্রহণ/পরিশোধ বাদ; বেতন = যে মাসে দেওয়া হলো */
  const calc = async (a, b) => {
    const [led, exp, inc2, pay] = await Promise.all([getRange('ledger', a, b), getRange('expenses', a, b), getRange('incomes', a, b), getRange('salaryPayments', a, b)]);
    const pays = led.filter(r => r.type === 'payment'), inc = inc2.filter(r => !r.loan), ex = exp.filter(r => r.category !== LOAN_OUT);
    const fee = sum(pays), oth = sum(inc), sal = sum(pay), exp1 = sum(ex), incAll = fee + oth, expAll = exp1 + sal;
    const hd = {}; pays.forEach(r => hd[r.head] = (hd[r.head] || 0) + num(r.amount)); inc.forEach(r => hd[r.category] = (hd[r.category] || 0) + num(r.amount));
    const ct = {}; ex.forEach(r => ct[r.category] = (ct[r.category] || 0) + num(r.amount)); if (sal) ct['বেতন (পে-রোল)'] = sal;
    const mon = {}, add = (k, f, v) => { (mon[k] = mon[k] || { i: 0, e: 0 })[f] += v };
    pays.forEach(r => add(mk(r.date), 'i', num(r.amount))); inc.forEach(r => add(mk(r.date), 'i', num(r.amount))); ex.forEach(r => add(mk(r.date), 'e', num(r.amount))); pay.forEach(r => add(mk(r.date), 'e', num(r.amount)));
    const ownIn = sum(inc.filter(r => r.category === OWN_IN)), ownOut = sum(ex.filter(r => r.category === OWN_OUT));
    return { fee, oth, incAll, expAll, net: incAll - expAll, hd, ct, mon, ownIn, ownOut, netOwn: incAll - ownIn - (expAll - ownOut), loanIn: sum(inc2.filter(r => r.loan)), loanOut: sum(exp.filter(r => r.category === LOAN_OUT)) };
  };
  const prevM = m => { const [y, mo] = m.split('-').map(Number); const d = new Date(y, mo - 2, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') };
  const cmp = (c, p, upGood, unit) => { if (!c && !p) return ''; const d = c - p; if (!d) return `<div class="mut" style="font-size:12px">${unit}ের সমান</div>`; const good = upGood ? d > 0 : d < 0; const pct = p ? ' (' + bn(Math.abs(Math.round(d / p * 100))) + '%)' : '';
    return `<div style="font-size:12px;color:${good ? '#0a7a3d' : '#b00020'}">${d > 0 ? '▲' : '▼'} ${money(Math.abs(d))}${pct} ${unit}ের তুলনায়</div>` };

  P.finreport = () => {
    main().innerHTML = `<div class="bar"><select id="fm"><option value="m">মাসিক</option><option value="y">বার্ষিক</option></select><input type="month" id="fmv" value="${monthNow()}"><input type="number" id="fyv" value="${today().slice(0, 4)}" style="width:100px" hidden><button class="btn pri" id="fgo">রিপোর্ট</button></div><div id="fout"></div>`;
    $('#fm').onchange = e => { $('#fmv').hidden = e.target.value === 'y'; $('#fyv').hidden = e.target.value === 'm' };
    const run = S.refresh = async () => {
      const y = $('#fm').value === 'y', yv = $('#fyv').value, m = $('#fmv').value; if (!y && !m) return toast('মাস বাছাই করুন', 1);
      const a = y ? yv + '-01' : m + '-01', b = y ? yv + '-12-31' : m + '-31', pa = y ? (yv - 1) + '-01' : prevM(m) + '-01', pb = y ? (yv - 1) + '-12-31' : prevM(m) + '-31';
      const [c, p, all] = await Promise.all([calc(a, b), calc(pa, pb), getAll('ledger')]);
      const act = new Set(activeStudents().map(s => s.id)); const due = Object.entries(finMap(all)).filter(([id]) => act.has(id)).reduce((s, [, f]) => s + Math.max(0, f.due), 0);
      const label = y ? yv + ' সাল' : monthName(m), plabel = y ? (yv - 1) + ' সাল' : monthName(prevM(m)), unit = y ? 'গত বছর' : 'গত মাস';
      S._fin = { c, p, label, plabel, y, m, due }; const cl = !y && S.closed[m];
      const lock = y ? '' : cl ? `<div class="panel" style="border-color:#0a7a3d">🔒 <b>${monthName(m)} ক্লোজ করা আছে</b> — ${esc(cl.by || '')}, ${bn(String(cl.at || '').slice(0, 10).split('-').reverse().join('/'))}। এই মাসের আয়-ব্যয়ের কোনো এন্ট্রি বদলানো যাবে না।${S.role === 'admin' ? ' <button class="btn sm red" data-act="reopenMonth">🔓 আবার খুলুন</button>' : ''}</div>` : (has('admin') ? `<div class="bar"><button class="btn" data-act="closeMonth">🔒 ${monthName(m)} ক্লোজ করুন</button><span class="mut">ক্লোজ করলে এই মাসের আয়-ব্যয় আর বদলানো যাবে না।</span></div>` : '');
      $('#fout').innerHTML = lock + `<div class="cards"><div class="card"><div class="n">${money(c.incAll)}</div><div class="l">মোট আয় (ফি + অন্যান্য)</div>${cmp(c.incAll, p.incAll, true, unit)}</div><div class="card red"><div class="n">${money(c.expAll)}</div><div class="l">মোট ব্যয়</div>${cmp(c.expAll, p.expAll, false, unit)}</div><div class="card ${c.net < 0 ? 'red' : ''}"><div class="n">${money(c.net)}</div><div class="l">নিট ${c.net < 0 ? 'ক্ষতি' : 'লাভ'}</div>${cmp(c.net, p.net, true, unit)}</div><div class="card"><div class="n">${money(due)}</div><div class="l">বর্তমান মোট বকেয়া</div></div></div>
       ${c.ownIn || c.ownOut ? `<p class="mut">এর মধ্যে মালিকের জমা ${money(c.ownIn)}, মালিকের উত্তোলন ${money(c.ownOut)} ধরা আছে। এগুলো বাদে নিট ${c.netOwn < 0 ? 'ক্ষতি' : 'লাভ'}: <b>${money(c.netOwn)}</b></p>` : ''}${c.loanIn || c.loanOut ? `<p class="mut">ঋণ গ্রহণ ${money(c.loanIn)} ও ঋণ পরিশোধ ${money(c.loanOut)} লাভ-ক্ষতির হিসাবের বাইরে।</p>` : ''}
       <div class="bar"><button class="btn pri" data-act="finPrint">🖨 পুরো রিপোর্ট প্রিন্ট / PDF</button></div>
       <div class="panel"><h3>${y ? 'বছর' : 'মাস'}ভিত্তিক তুলনা</h3>${TB('ft0', ['', label, plabel, 'পরিবর্তন'], [['আয়', money(c.incAll), money(p.incAll), money(c.incAll - p.incAll)], ['ব্যয়', money(c.expAll), money(p.expAll), money(c.expAll - p.expAll)], ['নিট লাভ/ক্ষতি', money(c.net), money(p.net), money(c.net - p.net)]])}</div>
       <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px"><div class="panel"><h3>আয় (খাতভিত্তিক)</h3>${TBAR('ft1', 'আয় - ' + label)}${TB('ft1', ['খাত', 'পরিমাণ'], Object.entries(c.hd).map(([k, v]) => [esc(k), money(v)]), `<tfoot><tr><td>মোট</td><td>${money(c.incAll)}</td></tr></tfoot>`)}</div>
       <div class="panel"><h3>ব্যয় (খাতভিত্তিক)</h3>${TBAR('ft2', 'ব্যয় - ' + label)}${TB('ft2', ['খাত', 'পরিমাণ'], Object.entries(c.ct).map(([k, v]) => [esc(k), money(v)]), `<tfoot><tr><td>মোট</td><td>${money(c.expAll)}</td></tr></tfoot>`)}</div></div>
       ${y ? `<div class="panel"><h3>মাসওয়ারি</h3>${TBAR('ft3', 'মাসওয়ারি আয়-ব্যয় ' + label)}${TB('ft3', ['মাস', 'আয়', 'ব্যয়', 'নিট', 'অবস্থা'], Object.keys(c.mon).sort().map(k => [monthName(k), money(c.mon[k].i), money(c.mon[k].e), money(c.mon[k].i - c.mon[k].e), S.closed[k] ? '🔒 ক্লোজ' : 'খোলা']))}</div>` : ''}`;
    };
    $('#fgo').onclick = run;
  };

  A.finPrint = () => {
    const f = S._fin; if (!f) return; const { c, p, label, plabel } = f;
    const t = (h, rows, foot) => `<table class="rs"><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((x, i) => `<td${i ? '' : ' class="l"'}>${x}</td>`).join('')}</tr>`).join('')}</tbody>${foot ? `<tfoot><tr>${foot.map(x => `<th>${x}</th>`).join('')}</tr></tfoot>` : ''}</table>`;
    const cl = !f.y && S.closed[f.m];
    printHtml('<style>@page{size:A4 portrait;margin:10mm}.rs{border-collapse:collapse;width:100%;font-size:14px;margin:6px 0 14px}.rs th,.rs td{border:1px solid #000;padding:5px 8px}.rs td.l{text-align:left}.rs td{text-align:right}.rs th{background:#f0f0f0}h3{margin:10px 0 2px}</style>' + centerHead('আর্থিক রিপোর্ট — ' + label + (cl ? ' (ক্লোজ করা)' : '')) +
      '<h3>সারাংশ ও তুলনা</h3>' + t(['', label, plabel, 'পরিবর্তন'], [['মোট আয়', money(c.incAll), money(p.incAll), money(c.incAll - p.incAll)], ['মোট ব্যয়', money(c.expAll), money(p.expAll), money(c.expAll - p.expAll)], [c.net < 0 ? 'নিট ক্ষতি' : 'নিট লাভ', money(c.net), money(p.net), money(c.net - p.net)]]) +
      '<h3>আয় (খাতভিত্তিক)</h3>' + t(['খাত', 'পরিমাণ'], Object.entries(c.hd).map(([k, v]) => [esc(k), money(v)]), ['মোট', money(c.incAll)]) +
      '<h3>ব্যয় (খাতভিত্তিক)</h3>' + t(['খাত', 'পরিমাণ'], Object.entries(c.ct).map(([k, v]) => [esc(k), money(v)]), ['মোট', money(c.expAll)]) +
      `<p style="font-size:12px">হিসাব নগদ ভিত্তিতে: যে মাসে টাকা এসেছে/গেছে সেই মাসে ধরা হয়েছে। বেতন যে মাসে দেওয়া হয়েছে সেই মাসের ব্যয়ে। ঋণ গ্রহণ ও ঋণ পরিশোধ বাদ।${c.ownIn || c.ownOut ? ` মালিকের জমা ${money(c.ownIn)} ও উত্তোলন ${money(c.ownOut)} ধরা আছে; এগুলো বাদে নিট ${money(c.netOwn)}।` : ''} বর্তমান মোট বকেয়া: ${money(f.due)}।</p>` + sigBlock('', 'পরিচালক'), 'আর্থিক রিপোর্ট ' + label);
  };

  A.closeMonth = async () => {
    const f = S._fin; if (!f || f.y || !has('admin')) return; const m = f.m;
    if (m > monthNow()) return toast('ভবিষ্যতের মাস ক্লোজ করা যাবে না', 1);
    if (!confirm(`${monthName(m)} ক্লোজ করবেন?\n${m === monthNow() ? 'এটা চলতি মাস — ক্লোজ করলে এই মাসে আর নতুন আয়-ব্যয় এন্ট্রি করা যাবে না।\n' : ''}ক্লোজ করলে এই মাসের আয়, ব্যয়, ফি ও বেতনের কোনো এন্ট্রি বদলানো বা মোছা যাবে না (শুধু এডমিন আবার খুলতে পারবেন)।`)) return;
    const c = f.c, data = { month: m, closed: true, by: S.user.name, at: new Date().toISOString(), snapshot: { income: c.incAll, expense: c.expAll, net: c.net, heads: c.hd, cats: c.ct } };
    S.closed[m] = data; await col('monthClose').doc(m).set(data).catch(werr('monthClose')); audit('মাস ক্লোজ', 'monthClose', m, monthName(m)); toast(monthName(m) + ' ক্লোজ হয়েছে'); S.refresh();
  };
  A.reopenMonth = async () => {
    const f = S._fin; if (!f || f.y || S.role !== 'admin') return; const m = f.m;
    if (!confirm(`${monthName(m)} আবার খুলবেন? খুললে এই মাসের এন্ট্রি আবার বদলানো যাবে।`)) return;
    delete S.closed[m]; await col('monthClose').doc(m).delete().catch(werr('monthClose')); audit('মাস আবার খোলা', 'monthClose', m, monthName(m)); toast(monthName(m) + ' আবার খোলা হয়েছে'); S.refresh();
  };
})();
