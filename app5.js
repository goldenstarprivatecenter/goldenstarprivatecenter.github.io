'use strict';
(window.__parts = window.__parts || []).push('app5.js');
/* app5.js: পরীক্ষা, নম্বর, ফলাফল (সামষ্টিক + বিষয়ভিত্তিক), শুরু (boot) */
(() => {
  const ORD = n => n <= 0 ? '—' : n === 1 ? '১ম' : n === 2 ? '২য়' : n === 3 ? '৩য়' : n === 4 ? '৪র্থ' : n === 5 ? '৫ম' : n === 6 ? '৬ষ্ঠ' : n <= 10 ? bn(n) + 'ম' : bn(n) + 'তম';
  window.ORD = ORD;
  const byMerit = rows => rows.slice().sort((a, b) => (b.entered - a.entered) || ((a.pos || 1e9) - (b.pos || 1e9)) || num(a.s.roll) - num(b.s.roll));
  const canMake = () => has('admin') || isTeacherRole();
  const passOf = full => Math.ceil(num(full) * 0.33);
  const TYPES = { weekly: 'সাপ্তাহিক', classtest: 'ক্লাসটেস্ট', halfmodel: 'অর্ধ বার্ষিক মডেলটেস্ট', annualmodel: 'বার্ষিক মডেলটেস্ট' };
  const OLD_TYPES = { monthly: 'মাসিক', model: 'মডেল টেস্ট', annual: 'বার্ষিক' }; /* আগের পরীক্ষাগুলোর জন্য */
  const typeLabel = e => TYPES[e.type] || OLD_TYPES[e.type] || '';
  /* রেজাল্ট/প্রিন্টের শিরোনাম: সাপ্তাহিক/ক্লাসটেস্টে "৩য় শ্রেণির সকাল ব্যাচের সাপ্তাহিক পরীক্ষার ফলাফল";
     মডেলটেস্টে "৪র্থ শ্রেণির অর্ধ-বার্ষিক পরীক্ষার ফলাফল" (পরীক্ষার নাম দিলে সেটাই বসে) */
  window.exTitle = e => exTitle(e);
  const exTitle = e => {
    const b = byId(S.batches, e.batchId) || {}; let cls = (e.grade && ORDN[e.grade]) ? ORDN[e.grade] + ' শ্রেণির' : '';
    const sh = String(b.shift || '').replace(/\s*(শাখা|শিফট|ব্যাচ)\s*$/, '').trim(), tl = typeLabel(e), given = e.autoName ? '' : String(e.name || '').trim();
    const isModel = e.type === 'halfmodel' || e.type === 'annualmodel' || e.type === 'model' || e.type === 'annual';
    let mid;
    if (isModel) mid = given ? given + ' পরীক্ষার ফলাফল' : (tl || 'পরীক্ষা') + (/টেস্ট$/.test(tl) ? 'ের ফলাফল' : ' পরীক্ষার ফলাফল');
    else mid = (sh ? sh + ' ব্যাচের ' : '') + (e.type === 'classtest' ? 'ক্লাসটেস্টের ফলাফল' : (tl ? tl + ' ' : '') + 'পরীক্ষার ফলাফল');
    return [cls, mid].filter(Boolean).join(' ');
  };
  const DEF_SUBS = 'বাংলা,100\nইংরেজি,100\nগণিত,100\nবাংলাদেশ ও বিশ্বপরিচয়,100\nবিজ্ঞান,100\nইসলাম ও নৈতিক শিক্ষা,100\nড্রয়িং ও কম্পিউটার,50';

  examForm = function (e = {}) {
    if (!canMake()) return toast('পরীক্ষা তৈরির অনুমতি নেই', 1);
    const subs = (e.subjects || []).map(s => `${s.name},${s.full}`).join('\n');
    modal(e.id ? 'পরীক্ষা সম্পাদনা' : 'নতুন পরীক্ষা', `<div class="grid">${F('পরীক্ষার নাম (ঐচ্ছিক — মডেলটেস্টে ব্যবহার করুন)', 'name', e.autoName ? '' : e.name)}${SEL('ধরন', 'type', Object.entries(TYPES), e.type || 'weekly')}${F('তারিখ', 'date', e.date || today(), 'date')}${SEL('শ্রেণি *', 'grade', GRADES.map(g => [String(g), ORDN[g] + ' শ্রেণি']), e.grade ? String(e.grade) : '', '— শ্রেণি বাছাই —', 'required')}${SEL('ব্যাচ *', 'batchId', S.batches.map(b => [b.id, b.name]), e.batchId, '— ব্যাচ বাছাই —', 'required')}${F('নিরীক্ষক', 'invigilator', e.invigilator)}</div>
     ${TA('বিষয়, পূর্ণমান (প্রতি লাইনে একটি। একটি বিষয় = সাপ্তাহিক/বিষয়ভিত্তিক পরীক্ষা)', 'subjects', subs || DEF_SUBS, 'rows="8" required')}<p class="mut">পাস নম্বর = পূর্ণমানের ৩৩%। পূর্ণমান বদলালে গ্রেড ও নম্বর নিজে থেকে হিসাব হবে।</p>${TA('সিলেবাস', 'syllabus', e.syllabus)}`,
      async d => {
        const subjects = d.subjects.split('\n').map(l => l.split(/[,،]/).map(x => x.trim())).filter(a => a[0]).map(a => ({ name: a[0], full: num(a[1]) || 100, pass: passOf(num(a[1]) || 100) })); if (!subjects.length) throw new Error('বিষয় দিন'); if (!d.batchId) throw new Error('ব্যাচ বাছাই করুন');
        const nm = d.name.trim(); save('exams', e.id, { name: nm || ((byId(S.batches, d.batchId) || {}).name || '') + ' ' + (TYPES[d.type] || ''), autoName: !nm, grade: d.grade || '', type: d.type, date: d.date, batchId: d.batchId, invigilator: d.invigilator, subjects, syllabus: d.syllabus }); setTimeout(() => S.refresh && S.refresh(), 600)
      }, { wide: true });
  };
  A.newExam = () => examForm(); A.editExam = d => examForm(S._ex.find(x => x.id === d.id));
  A.toMarks = d => go('marks', d.id); A.toResult = d => go('results', d.id);

  P.exams = async () => {
    const draw = async () => {
      const ex = (await getAll('exams')).sort((a, b) => b.date.localeCompare(a.date)); S._ex = ex; const t = isTeacherRole();
      main().innerHTML = (canMake() ? '<div class="bar"><button class="btn pri" data-act="newExam">+ নতুন পরীক্ষা</button></div>' : '') + TBAR('ext', 'পরীক্ষা তালিকা') + TB('ext', ['পরীক্ষা', 'ধরন', 'তারিখ', 'শ্রেণি', 'ব্যাচ', 'বিষয়', '~'], ex.map(e => [esc(e.name), typeLabel(e) || '', fmtDate(e.date), ORDN[e.grade] ? ORDN[e.grade] + ' শ্রেণি' : '', e.batchId ? esc(batchName(e.batchId)) : 'সব', esc((e.subjects || []).map(s => s.name + '(' + bn(s.full) + ')').join(', ')),
        `~${permOK('marks') ? `<button class="btn sm" data-act="toMarks" data-id="${e.id}">নম্বর</button> ` : ''}${permOK('results') ? `<button class="btn sm" data-act="toResult" data-id="${e.id}">রেজাল্ট</button> ` : ''}${t ? '' : `<button class="btn sm" data-act="admit" data-id="${e.id}">🪪 অ্যাডমিট কার্ড</button> <button class="btn sm" data-act="examAtt" data-id="${e.id}">📋 পরীক্ষার হাজিরা শিট</button> `}${canMake() ? `<button class="btn sm" data-act="editExam" data-id="${e.id}">এডিট</button>` : ''}${has('admin') ? ` <button class="btn sm red" data-act="delExam" data-id="${e.id}">✕</button>` : ''}`]));
    };
    S.refresh = draw; await draw();
  };

  /* ---------- নম্বর এন্ট্রি / সংশোধন ---------- */
  P.marks = async pre => {
    main().innerHTML = `<div class="bar">${await examSel(pre)}<button class="btn pri" id="xg">লোড</button></div><div id="xo"></div>`;
    const load = async () => {
      const e = byId(S._ex, $('#xs').value); if (!e) return toast('পরীক্ষা বাছাই করুন', 1);
      const studs = examStudents(e), mk = Object.fromEntries((await getAll('marks', ['examId', '==', e.id])).map(m => [m.studentId, m.scores || {}]));
      $('#xo').innerHTML = `<p class="mut">${esc(e.name)} · ${esc(batchName(e.batchId))} · ভুল নম্বর থাকলে ঠিক করে আবার "সেভ করুন" চাপুন। অনুপস্থিত হলে ঘর ফাঁকা রাখুন।</p><div class="tw"><table id="mt"><thead><tr><th>রোল</th><th>নাম</th>${e.subjects.map(s => `<th>${esc(s.name)} (${bn(s.full)})</th>`).join('')}</tr></thead><tbody>${studs.map(s => `<tr data-sid="${s.id}"><td>${bn(s.roll || '')}</td><td>${esc(s.name)}</td>${e.subjects.map((su, i) => `<td><input type="number" step="0.01" min="0" max="${su.full}" data-i="${i}" value="${mk[s.id] && mk[s.id][su.name] !== undefined ? mk[s.id][su.name] : ''}" style="width:90px"></td>`).join('')}</tr>`).join('') || '<tr><td colspan="9" class="mut">এই ব্যাচে শিক্ষার্থী নেই</td></tr>'}</tbody></table></div><div class="acts"><button class="btn pri" id="xsave">সেভ করুন</button></div>`;
      $('#xsave').onclick = () => {
        const bad = $$('#mt input').find(i => i.value !== '' && num(i.value) > e.subjects[+i.dataset.i].full); if (bad) { bad.focus(); return toast('পূর্ণমানের বেশি নম্বর দেওয়া যাবে না', 1) }
        saveMany('marks', $$('#mt tbody tr[data-sid]').map(tr => { const sc = {}; $$('input', tr).forEach(i => { if (i.value !== '') sc[e.subjects[+i.dataset.i].name] = num(i.value) }); return { id: `${e.id}_${tr.dataset.sid}`, data: { examId: e.id, studentId: tr.dataset.sid, scores: sc, by: S.user.name } } }), 'নম্বর: ' + e.name);
        toast('নম্বর সেভ হয়েছে' + (e.published ? ' (আগে প্রকাশিত রেজাল্ট নতুন করে প্রকাশ করতে হবে)' : ''));
      };
    };
    $('#xg').onclick = load; if (pre) { $('#xs').value = pre; load() }
  };

  /* ---------- হিসাব ---------- */
  window.calcResults = function (e, studs, marks) {
    const subs = e.subjects || [], mm = Object.fromEntries(marks.map(m => [m.studentId, m.scores || {}])), full = subs.reduce((a, s) => a + num(s.full), 0);
    const rows = studs.map(s => {
      const sc = mm[s.id] || {}, entered = Object.keys(sc).length > 0; let tot = 0, pts = 0, fail = false;
      const gps = subs.map(su => { const has1 = sc[su.name] !== undefined && sc[su.name] !== ''; const x = has1 ? num(sc[su.name]) : null; if (has1) tot += x; const g = has1 && su.full ? pointOf(x / su.full * 100) : 0; if (g === 0) fail = true; pts += g; return g });
      const gpa = subs.length ? +(pts / subs.length).toFixed(2) : 0;
      return { s, sc, gps, tot, full, pct: full ? tot / full * 100 : 0, fail: fail || !entered, entered, gpa, grade: entered ? (fail ? 'F' : gradeOf(gpa)) : '—', status: !entered ? 'অনুপস্থিত' : fail ? 'ফেল' : 'পাস' };
    });
    const tots = [...new Set(rows.filter(r => r.entered).map(r => r.tot))].sort((a, b) => b - a);
    rows.forEach(r => r.pos = r.entered ? tots.indexOf(r.tot) + 1 : 0);
    return rows.sort((a, b) => num(a.s.roll) - num(b.s.roll) || String(a.s.name).localeCompare(b.s.name));
  };
  const subjRank = (e, rows, si) => { const su = e.subjects[si]; const vals = rows.filter(r => r.sc[su.name] !== undefined && r.sc[su.name] !== '').map(r => num(r.sc[su.name])); const u = [...new Set(vals)].sort((a, b) => b - a); return { u, max: u[0] ?? 0, pos: r => r.sc[su.name] === undefined || r.sc[su.name] === '' ? 0 : u.indexOf(num(r.sc[su.name])) + 1 } };
  const yearOf = e => bn((e.date || today()).slice(0, 4));
  const sty = '<style>.rs{border-collapse:collapse;width:100%;font-size:13px}.rs th,.rs td{border:1px solid #000;padding:4px 5px;text-align:center}.rs td.l{text-align:left}.rs th{background:#f0f0f0}.ttl{text-align:center;font-weight:700;font-size:17px;margin:6px 0}.meta{display:flex;justify-content:space-between;border:1px solid #000;padding:5px 8px;margin:6px 0;font-size:14px}</style>';

  /* ফরম্যাট A: সামষ্টিক */
  const sheetA = (e, rows0) => {
    const rows = byMerit(rows0), subs = e.subjects, full = rows[0] ? rows[0].full : subs.reduce((a, s) => a + num(s.full), 0), per = 22, pages = [];
    for (let i = 0; i < Math.max(rows.length, 1); i += per) pages.push(rows.slice(i, i + per));
    return sty + `<style>@page{size:A4 landscape;margin:8mm}</style>` + pages.map((pg, pi) => `<div class="pb">${centerHead('')}<div class="ttl">${esc(exTitle(e))} — ${yearOf(e)} — পূর্ণমান: ${bn(full)}</div>
     <table class="rs"><thead><tr><th rowspan="2">ক্রম</th><th rowspan="2">নাম</th>${subs.map(s => `<th colspan="2">${esc(s.name)} (${bn(s.full)})</th>`).join('')}<th rowspan="2">মোট নম্বর</th><th rowspan="2">GPA</th><th rowspan="2">গ্রেড</th><th rowspan="2">মেধাস্থান</th></tr><tr>${subs.map(() => '<th>নম্বর</th><th>GP</th>').join('')}</tr></thead><tbody>${pg.map((r, i) => `<tr><td>${bn(pi * per + i + 1)}</td><td class="l">${esc(r.s.name)}</td>${subs.map((su, k) => `<td>${r.sc[su.name] !== undefined ? bn(num(r.sc[su.name])) : '—'}</td><td>${bn(r.gps[k].toFixed(r.gps[k] % 1 ? 1 : 0))}</td>`).join('')}<td>${r.entered ? bn(r.tot) : '—'}</td><td>${r.entered ? bn(r.gpa.toFixed(2)) : '—'}</td><td>${r.grade}</td><td>${r.entered ? ORD(r.pos) : '—'}</td></tr>`).join('')}</tbody></table>
     <div style="font-size:12px;margin-top:6px">মার্কের ভিত্তিতে মেধাস্থান নির্ধারণ করা হয়েছে।</div>${pi === pages.length - 1 ? sigBlock('', 'পরিচালক') : ''}</div>`).join('');
  };
  /* ফরম্যাট B: বিষয়ভিত্তিক (পোর্ট্রেট) — মেধাক্রমে */
  const bRows = (e, rows, si) => { const rk = subjRank(e, rows, si), su = e.subjects[si]; const sorted = rows.slice().sort((a, b) => ((rk.pos(a) || 1e9) - (rk.pos(b) || 1e9)) || num(a.s.roll) - num(b.s.roll)); return { rk, su, sorted } };
  const bTable = (e, su, rk, list, start, last) => `<div class="bsh">${centerHead('')}<div class="ttl">${esc(exTitle(e))}</div><div class="meta"><span>ব্যাচঃ <b>${esc(batchName(e.batchId))}</b></span><span>বিষয়ঃ <b>${esc(su.name)}</b></span><span>তারিখঃ <b>${bn(fmtDate(e.date))}</b></span><span>পূর্ণমানঃ <b>${bn(su.full)}</b></span><span>নিরীক্ষকঃ <b>${esc(e.invigilator || '')}</b></span></div>
     <table class="rs"><thead><tr><th>ক্রমিক নং</th><th>নাম</th><th>প্রাপ্ত নাম্বার</th><th>মেধাস্থান</th><th>সর্বোচ্চ নম্বর</th></tr></thead><tbody>${list.map((r, i) => `<tr><td>${bn(start + i + 1)}</td><td class="l">${esc(r.s.name)}</td><td>${r.sc[su.name] !== undefined ? bn(num(r.sc[su.name])) : 'অনুপস্থিত'}</td><td>${ORD(rk.pos(r))}</td>${i === 0 ? `<td rowspan="${list.length}" style="font-size:20px;font-weight:700">${bn(rk.max)}</td>` : ''}</tr>`).join('')}</tbody></table>${last ? sigBlock('', 'পরিচালক') : ''}</div>`;
  const sheetB = (e, rows, si) => { const { rk, su, sorted } = bRows(e, rows, si); return sty + '<style>@page{size:A4 portrait;margin:10mm}</style><div class="pb">' + bTable(e, su, rk, sorted, 0, true) + '</div>' };
  /* এক A4 (ল্যান্ডস্কেপ) পাতায় একই শিট ২ কপি পাশাপাশি — কাগজ বাঁচাতে */
  const sheetB2 = (e, rows, si) => { const { rk, su, sorted } = bRows(e, rows, si), per = 22, pages = [];
    for (let i = 0; i < Math.max(sorted.length, 1); i += per) pages.push([sorted.slice(i, i + per), i, i + per >= sorted.length]);
    return sty + '<style>@page{size:A4 landscape;margin:6mm}.two{display:grid;grid-template-columns:1fr 1fr;gap:8mm}.two .rs{font-size:11px}.two .rs th,.two .rs td{padding:2px 4px}.two .ttl{font-size:14px;margin:2px 0}.two .meta{font-size:11px;padding:3px 5px}.two .ph img{height:34px}.two .ph{font-size:13px}.two .ph div{font-size:10px!important}.two .sig{margin-top:8px}</style>' + pages.map(([l, st, last]) => `<div class="pb two">${bTable(e, su, rk, l, st, last)}${bTable(e, su, rk, l, st, last)}</div>`).join('') };
  window.resultCard = function (e, r) {
    return `<div class="pb">${centerHead('রেজাল্ট কার্ড / প্রোগ্রেস রিপোর্ট')}<p>পরীক্ষা: <b>${esc(e.name)}</b> · তারিখ: ${fmtDate(e.date)}</p><p>নাম: <b>${esc(r.s.name)}</b> · আইডি: ${r.s.stdId} · রোল: ${bn(r.s.roll || '')} · ব্যাচ: ${esc(batchName(r.s.batchId))}</p>
     <table style="width:100%;border:1px solid #000;border-collapse:collapse" border="1"><tr><th>বিষয়</th><th>পূর্ণমান</th><th>প্রাপ্ত নম্বর</th><th>GP</th></tr>${e.subjects.map((su, k) => `<tr><td>${esc(su.name)}</td><td>${bn(su.full)}</td><td>${r.sc[su.name] !== undefined ? bn(num(r.sc[su.name])) : '—'}</td><td>${bn(r.gps[k].toFixed(r.gps[k] % 1 ? 1 : 0))}</td></tr>`).join('')}<tr><th>মোট</th><th>${bn(r.full)}</th><th>${bn(r.tot)}</th><th></th></tr></table>
     <p>শতকরা: <b>${bn(r.pct.toFixed(1))}%</b> · GPA: <b>${bn(r.gpa.toFixed(2))}</b> · গ্রেড: <b>${r.grade}</b> · মেধাস্থান: <b>${r.entered ? ORD(r.pos) : '—'}</b> · ফলাফল: <b>${r.status}</b></p>${sigBlock('অভিভাবকের স্বাক্ষর', 'পরিচালক')}</div>`;
  };

  /* ---------- রেজাল্ট পেজ ---------- */
  P.results = async pre => {
    main().innerHTML = `<div class="bar">${await examSel(pre)}<button class="btn pri" id="rg">রেজাল্ট দেখুন</button></div><div id="ro"></div>`;
    const load = async () => {
      const e = byId(S._ex, $('#xs').value); if (!e) return toast('পরীক্ষা বাছাই করুন', 1);
      const rows = byMerit(calcResults(e, examStudents(e), await getAll('marks', ['examId', '==', e.id]))); S._res = { e, rows }; const view = isTeacherRole(), pass = rows.filter(r => r.status === 'পাস').length, n1 = e.subjects.length === 1;
      const flat = rows.filter(r => r.entered);
      $('#ro').innerHTML = `<div class="cards"><div class="card"><div class="n">${bn(rows.length)}</div><div class="l">পরীক্ষার্থী</div></div><div class="card"><div class="n">${bn(pass)}</div><div class="l">পাস</div></div><div class="card red"><div class="n">${bn(rows.length - pass)}</div><div class="l">ফেল/অনুপস্থিত</div></div></div>
       <div class="bar">${permOK('marks') ? '<button class="btn" data-act="toMarks" data-id="' + e.id + '">✏ নম্বর সংশোধন</button>' : ''}${view ? '' : `${n1 ? `<button class="btn pri" data-act="printB" data-i="0">🖨 রেজাল্ট শিট (পোর্ট্রেট)</button><button class="btn" data-act="printB2" data-i="0">🖨 A4 এ ২ কপি পাশাপাশি (কাগজ বাঁচাতে)</button>` : `<button class="btn" data-act="printA">🖨 সামষ্টিক শিট</button>${e.subjects.map((s, i) => `<button class="btn" data-act="printB" data-i="${i}">🖨 ${esc(s.name)}</button>`).join('')}`}<button class="btn" data-act="cardsAll">🖨 সব রেজাল্ট কার্ড</button><button class="btn" data-act="pubRes">📤 শিক্ষার্থী পোর্টালে প্রকাশ</button>${has('admin', 'operator', 'accountant') ? '<button class="btn" data-act="resSms">📨 SMS</button>' : ''}`}</div>` +
        (view ? '' : TBAR('rst', 'ফলাফল - ' + e.name)) + TB('rst', ['রোল', 'নাম', ...e.subjects.flatMap(s => [esc(s.name), 'GP']), 'মোট', 'GPA', 'গ্রেড', 'মেধাস্থান', ...(view ? [] : ['~'])], rows.map((r, i) => [bn(r.s.roll || ''), esc(r.s.name), ...e.subjects.flatMap((s, k) => [r.sc[s.name] !== undefined ? bn(num(r.sc[s.name])) : '—', bn(r.gps[k])]), r.entered ? bn(r.tot) + '/' + bn(r.full) : '—', r.entered ? bn(r.gpa.toFixed(2)) : '—', r.status === 'পাস' ? `<span class="pill g">${r.grade}</span>` : `<span class="pill r">${r.grade === '—' ? 'অনুপস্থিত' : 'F'}</span>`, r.entered ? ORD(r.pos) : '—', ...(view ? [] : [`~<button class="btn sm" data-act="card1" data-i="${i}">🖨 কার্ড</button> <a class="btn sm" target="_blank" href="https://wa.me/${normPhone(r.s.guardianPhone)}?text=${encodeURIComponent(resText(e, r))}">WhatsApp</a>`])]));
    };
    $('#rg').onclick = load; if (pre) { $('#xs').value = pre; load() }
  };
  const resText = (e, r) => `${S.settings.name || ''}\n${r.s.name} - ${e.name}\nমোট: ${r.tot}/${r.full}, GPA: ${r.gpa.toFixed(2)} (${r.grade}), মেধাস্থান: ${r.pos}, ফলাফল: ${r.status}`;
  A.printA = () => { const { e, rows } = S._res; printHtml(sheetA(e, rows)) };
  A.printB2 = d => { const { e, rows } = S._res; printHtml(sheetB2(e, rows, +d.i)) };
  A.printB = d => { const { e, rows } = S._res; printHtml(sheetB(e, rows, +d.i)) };
  A.card1 = d => { const { e, rows } = S._res; printHtml(resultCard(e, rows[+d.i])) };
  A.cardsAll = () => { const { e, rows } = S._res; printHtml(rows.map(r => resultCard(e, r)).join('')) };
  A.pubRes = () => { const { e, rows } = S._res; saveMany('results', rows.filter(r => r.entered).map(r => ({ id: `${e.id}_${r.s.id}`, data: { examId: e.id, studentId: r.s.id, examName: e.name, date: e.date, scores: r.sc, total: r.tot, full: r.full, pct: +r.pct.toFixed(1), gpa: r.gpa, grade: r.grade, pos: r.pos, status: r.status } })), 'রেজাল্ট প্রকাশ: ' + e.name); save('exams', e.id, { published: true }); toast('রেজাল্ট প্রকাশিত হয়েছে') };
  A.resSms = () => { const { e, rows } = S._res; if (confirm(`${bn(rows.length)} জন অভিভাবককে রেজাল্ট SMS পাঠাবেন?`)) queueSms(rows.map(r => ({ number: r.s.guardianPhone, name: r.s.name, message: fill(S.settings.tplResult || '{name} এর {exam} ফলাফল: মোট {total}, GPA {gpa}, মেধাস্থান {pos}, {status}। — {center}', { name: r.s.name, exam: e.name, total: r.tot + '/' + r.full, gpa: r.gpa.toFixed(2), pos: r.pos, status: r.status, center: S.settings.name || '' }) })), 'result') };

  const need = ['app.js', 'app2.js', 'app3.js', 'app4.js', 'app6.js', 'app5.js'], miss = need.filter(f => !(window.__parts || []).includes(f));
  if (miss.length) { document.body.insertAdjacentHTML('afterbegin', `<div style="position:fixed;z-index:99999;top:0;left:0;right:0;background:#b00020;color:#fff;padding:12px;font-size:15px">⚠ পুরনো ফাইল লোড হচ্ছে: ${miss.join(', ')} — GitHub-এ এই ফাইল(গুলো) নতুনটা দিয়ে বদলান, ২ মিনিট পর পেজ রিফ্রেশ করুন।</div>`) }
  boot();
  if ($('#lform') && configured) $('#lform').onsubmit = async e => {
    e.preventDefault(); $('#lerr').textContent = ''; const id = String($('#lu').value).trim().toLowerCase().replace(/\s+/g, ''); let v = 1;
    try { if (!id.includes('@') && navigator.onLine) { const d = await col('loginMap').doc(id).get(); if (d.exists) v = d.data().v || 1 } } catch (_) {}
    const email = id.includes('@') ? id : (v > 1 ? `${id}.v${v}@coaching.local` : `${id}@coaching.local`);
    try { await auth.signInWithEmailAndPassword(email, $('#lp').value) } catch (er) { $('#lerr').textContent = 'লগইন ব্যর্থ: আইডি/পাসওয়ার্ড বা ইন্টারনেট চেক করুন' }
  };
})();
