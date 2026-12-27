'use strict';
(window.__parts = window.__parts || []).push('app5.js');
/* app5.js: পরীক্ষা, নম্বর, ফলাফল (সাপ্তাহিক/ক্লাসটেস্ট + মডেলটেস্ট: চেকিং → ফাইনাল → প্রকাশ), শুরু (boot) */
(() => {
  const ORD = n => n <= 0 ? '—' : n === 1 ? '১ম' : n === 2 ? '২য়' : n === 3 ? '৩য়' : n === 4 ? '৪র্থ' : n === 5 ? '৫ম' : n === 6 ? '৬ষ্ঠ' : n <= 10 ? bn(n) + 'ম' : bn(n) + 'তম';
  window.ORD = ORD;
  const canMake = () => has('admin'), canCreate = () => has('admin') || isTeacherRole();
  const passOf = full => Math.ceil(num(full) * 0.33);
  const TYPES = { weekly: 'সাপ্তাহিক', classtest: 'ক্লাসটেস্ট', modeltest: 'মডেলটেস্ট', halfmodel: 'অর্ধ বার্ষিক মডেলটেস্ট', annualmodel: 'বার্ষিক মডেলটেস্ট' };
  const OLD_TYPES = { monthly: 'মাসিক', model: 'মডেল টেস্ট', annual: 'বার্ষিক' };
  const typeLabel = e => TYPES[e.type] || OLD_TYPES[e.type] || '';
  const isModel = e => ['modeltest', 'halfmodel', 'annualmodel', 'model', 'annual'].includes(e.type);
  const isFinal = e => (e.status || 'final') === 'final'; /* আগের পরীক্ষা = ফাইনাল */
  window.isModelExam = isModel; window.isFinalExam = isFinal;
  window.exTitle = e => exTitle(e);
  const exTitle = e => {
    const b = byId(S.batches, e.batchId) || {}; const cls = (e.grade && ORDN[e.grade]) ? ORDN[e.grade] + ' শ্রেণির' : '';
    const sh = String(b.name || '').replace(/\s*ব্যাচ\s*$/, '').trim(), tl = typeLabel(e), given = e.autoName ? '' : String(e.name || '').trim();
    let mid;
    if (isModel(e)) mid = given ? given + ' পরীক্ষার ফলাফল' : (tl || 'পরীক্ষা') + (/টেস্ট$/.test(tl) ? 'ের ফলাফল' : ' পরীক্ষার ফলাফল');
    else mid = (sh ? sh + ' ব্যাচের ' : '') + (e.type === 'classtest' ? 'ক্লাসটেস্টের ফলাফল' : (tl ? tl + ' ' : '') + 'পরীক্ষার ফলাফল');
    return [cls, mid].filter(Boolean).join(' ') + (isModel(e) && e.seq ? ' (' + bn(e.seq) + ')' : '');
  };
  const exLabel = e => exTitle(e) + (e.date ? ' (' + fmtDate(e.date) + ')' : '');
  const DEF_MODEL = 'বাংলা,100\nইংরেজি,100\nগণিত,100\nবাংলাদেশ ও বিশ্বপরিচয়,100\nবিজ্ঞান,100\nইসলাম ও নৈতিক শিক্ষা,100\nড্রয়িং ও কম্পিউটার,50', DEF_WEEK = 'বাংলা,20';
  const statTxt = e => isModel(e) ? (isFinal(e) ? 'ফাইনাল' : 'চেকিং চলছে') + (e.published ? ' · প্রকাশিত' : '') : (e.published ? 'প্রকাশিত' : 'চূড়ান্ত');
  const statPill = e => `<span class="pill ${isFinal(e) ? (e.published ? 'g' : '') : 'r'}">${statTxt(e)}</span>`;
  const hasV = (r, su) => r.sc[su.name] !== undefined && r.sc[su.name] !== '';

  /* ---------- পরীক্ষা বাছাই (ধরন/শ্রেণি/খোঁজা) ---------- */
  const exSel = async pre => { const ex = (await getAll('exams')).sort((a, b) => (b.date || '').localeCompare(a.date || '')); S._ex = ex;
    return `<select id="xty"><option value="">সব ধরন</option>${Object.entries(TYPES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><select id="xgr"><option value="">সব শ্রেণি</option>${GRADES.map(g => `<option value="${g}">${ORDN[g]} শ্রেণি</option>`).join('')}</select><input id="xq" placeholder="খুঁজুন…" style="width:120px"><select id="xs"></select>` };
  const exFill = pre => { const ty = $('#xty').value, gr = $('#xgr').value, q = $('#xq').value.trim(); const cur = pre || $('#xs').value;
    const l = S._ex.filter(e => (!ty || e.type === ty) && (!gr || String(e.grade) === gr) && (!q || (exTitle(e) + ' ' + (e.name || '') + (e.date || '')).includes(q)));
    $('#xs').innerHTML = opt(l.map(e => [e.id, exLabel(e)]), cur, '— পরীক্ষা বাছাই —') };
  const exWire = pre => { ['#xty', '#xgr'].forEach(i => $(i).onchange = () => exFill()); $('#xq').oninput = () => exFill(); exFill(pre) };
  window.exSel = exSel; window.exWire = exWire;

  /* ---------- পরীক্ষা তৈরি/সম্পাদনা (এডমিন/ম্যানেজার) ---------- */
  examForm = function (e = {}) {
    if (!canCreate()) return toast('পরীক্ষা তৈরির অনুমতি নেই', 1);
    const subs = (e.subjects || []).map(s => `${s.name},${s.full}`).join('\n'), t0 = e.type || 'weekly';
    const m = modal(e.id ? 'পরীক্ষা সম্পাদনা' : 'নতুন পরীক্ষা', `<div class="grid">${SEL('ধরন', 'type', Object.entries(TYPES), t0)}${F('তারিখ (ঐচ্ছিক — মডেলটেস্টে খালি রাখুন)', 'date', e.id ? (e.date || '') : (t0 === 'weekly' ? today() : ''), 'date')}<div id="swrap">${F('মডেলটেস্টের ক্রম (যেমন: ১, ২)', 'seq', e.seq || '', 'number', 'min="1"')}</div>${SEL('শ্রেণি *', 'grade', GRADES.map(g => [String(g), ORDN[g] + ' শ্রেণি']), e.grade ? String(e.grade) : '', '— শ্রেণি বাছাই —', 'required')}<div id="bwrap">${SEL('ব্যাচ * (সাপ্তাহিক/ক্লাসটেস্টে)', 'batchId', S.batches.map(b => [b.id, b.name]), e.batchId, '— ব্যাচ বাছাই —')}</div>${F('নিরীক্ষক', 'invigilator', e.invigilator)}</div>
     <p class="mut" id="thint"></p>${TA('বিষয়, পূর্ণমান (প্রতি লাইনে একটি)', 'subjects', subs || (isModel({ type: t0 }) ? DEF_MODEL : DEF_WEEK), 'rows="8" required')}<p class="mut">পাস নম্বর = পূর্ণমানের ৩৩%। শিক্ষার্থীর তালিকা মাস্টার তালিকা থেকে নিজে থেকে আসবে।</p>`,
      async d => {
        const model = isModel({ type: d.type }), subjects = d.subjects.split('\n').map(l => l.split(/[,،]/).map(x => x.trim())).filter(a => a[0]).map(a => ({ name: a[0], full: num(a[1]) || 100, pass: passOf(num(a[1]) || 100) }));
        if (!subjects.length) throw new Error('বিষয় দিন'); if (!d.grade) throw new Error('শ্রেণি বাছাই করুন');
        if (!model) { if (!d.batchId) throw new Error('ব্যাচ বাছাই করুন'); if (subjects.length !== 1) throw new Error('সাপ্তাহিক/ক্লাসটেস্টে একটি বিষয় দিন') }
        const batchId = model ? '' : d.batchId, data = { name: d.grade + ' ' + (TYPES[d.type] || ''), autoName: true, grade: d.grade, type: d.type, date: d.date || '', seq: model ? (num(d.seq) || '') : '', batchId, invigilator: d.invigilator, subjects };
        if (!e.id) data.status = model ? 'checking' : 'final'; else if (!model && !e.status) data.status = 'final';
        save('exams', e.id, data); setTimeout(() => S.refresh && S.refresh(), 600)
      }, { wide: true });
    const sync = ch => { const md = isModel({ type: m.querySelector('[name=type]').value }); $('#bwrap', m).style.display = md ? 'none' : ''; $('#swrap', m).style.display = md ? '' : 'none'; $('#thint', m).textContent = md ? 'মডেলটেস্ট: নম্বর ও হাজিরা শিট ব্যাচ ধরে আলাদা হবে, ফাইনাল রেজাল্ট এই শ্রেণির সব ব্যাচ মিলিয়ে একসাথে। প্রথমে "চেকিং চলছে", পরে এডমিন/ম্যানেজার ফাইনাল করবেন।' : 'সাপ্তাহিক/ক্লাসটেস্ট: একটি ব্যাচ ও একটি বিষয়।'; const ta = m.querySelector('[name=subjects]'); if (ch && (ta.value === DEF_MODEL || ta.value === DEF_WEEK)) ta.value = md ? DEF_MODEL : DEF_WEEK };
    m.querySelector('[name=type]').onchange = () => sync(1); sync(0);
  };
  A.newExam = () => examForm(); A.editExam = d => examForm(S._ex.find(x => x.id === d.id));
  A.toMarks = d => go('marks', d.id); A.toResult = d => go('results', d.id);

  P.exams = async () => {
    const draw = async () => {
      S._ex = (await getAll('exams')).sort((a, b) => (b.date || '').localeCompare(a.date || '')); const t = isTeacherRole();
      main().innerHTML = (canCreate() ? '<div class="bar"><button class="btn pri" data-act="newExam">+ নতুন পরীক্ষা</button></div>' : '') + `<div class="bar"><select id="xty"><option value="">সব ধরন</option>${Object.entries(TYPES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><select id="xgr"><option value="">সব শ্রেণি</option>${GRADES.map(g => `<option value="${g}">${ORDN[g]} শ্রেণি</option>`).join('')}</select><input id="xq" placeholder="খুঁজুন…"></div><div id="exl"></div>`;
      const fill = () => { const ty = $('#xty').value, gr = $('#xgr').value, q = $('#xq').value.trim(); const ex = S._ex.filter(e => (!ty || e.type === ty) && (!gr || String(e.grade) === gr) && (!q || (exTitle(e) + (e.date || '')).includes(q)));
        $('#exl').innerHTML = TBAR('ext', 'পরীক্ষা তালিকা') + TB('ext', ['পরীক্ষা', 'ধরন', 'তারিখ', 'শ্রেণি', 'ব্যাচ', 'বিষয়', 'অবস্থা', '~'], ex.map(e => [esc(exTitle(e)), typeLabel(e) || '', fmtDate(e.date), ORDN[e.grade] ? ORDN[e.grade] + ' শ্রেণি' : '', e.batchId ? esc(batchName(e.batchId)) : 'সব ব্যাচ', esc((e.subjects || []).map(s => s.name + '(' + bn(s.full) + ')').join(', ')), statPill(e),
          `~${permOK('marks') ? `<button class="btn sm" data-act="toMarks" data-id="${e.id}">নম্বর</button> ` : ''}${permOK('results') ? `<button class="btn sm" data-act="toResult" data-id="${e.id}">রেজাল্ট</button> ` : ''}${t ? '' : `<button class="btn sm" data-act="admit" data-id="${e.id}">🪪 অ্যাডমিট কার্ড</button> <button class="btn sm" data-act="examAtt" data-id="${e.id}">📋 হাজিরা শিট</button> `}${canCreate() ? `<button class="btn sm" data-act="editExam" data-id="${e.id}">এডিট</button>` : ''}${has('admin') ? ` <button class="btn sm red" data-act="delExam" data-id="${e.id}">✕</button>` : ''}`])) };
      ['#xty', '#xgr'].forEach(i => $(i).onchange = fill); $('#xq').oninput = fill; fill();
    };
    S.refresh = draw; await draw();
  };

  /* ---------- হিসাব ---------- */
  /* শিক্ষার্থী যে ক্রমে দেওয়া হয় সেই ক্রমই থাকে (idx); মেধাস্থান: সমান মোট = একই স্থান, পরেরটা বাদ যায় না */
  window.calcResults = function (e, studs, marks) {
    const subs = e.subjects || [], mm = Object.fromEntries(marks.map(m => [m.studentId, m.scores || {}])), full = subs.reduce((a, s) => a + num(s.full), 0);
    const rows = studs.map((s, idx) => {
      const sc = mm[s.id] || {}, entered = Object.keys(sc).filter(k => sc[k] !== '' && sc[k] !== undefined).length > 0; let tot = 0, pts = 0, fail = false;
      const gps = subs.map(su => { const h = sc[su.name] !== undefined && sc[su.name] !== ''; const x = h ? num(sc[su.name]) : null; if (h) tot += x; const g = h && su.full ? pointOf(x / su.full * 100) : 0; if (g === 0) fail = true; pts += g; return g });
      const gpa = subs.length ? +(pts / subs.length).toFixed(2) : 0;
      return { s, idx, sc, gps, tot, full, pct: full ? tot / full * 100 : 0, fail: fail || !entered, entered, gpa, grade: entered ? (fail ? 'F' : gradeOf(gpa)) : '—', status: !entered ? 'অনুপস্থিত' : fail ? 'ফেল' : 'পাস' };
    });
    const tots = [...new Set(rows.filter(r => r.entered).map(r => r.tot))].sort((a, b) => b - a);
    rows.forEach(r => r.pos = r.entered ? tots.indexOf(r.tot) + 1 : 0);
    return rows;
  };
  const byMerit = rows => rows.slice().sort((a, b) => (b.entered - a.entered) || ((a.pos || 1e9) - (b.pos || 1e9)) || a.idx - b.idx);
  const subjRank = (e, rows, si) => { const su = e.subjects[si]; const u = [...new Set(rows.filter(r => hasV(r, su)).map(r => num(r.sc[su.name])))].sort((a, b) => b - a); return { u, max: u[0] ?? 0, pos: r => hasV(r, su) ? u.indexOf(num(r.sc[su.name])) + 1 : 0 } };
  const yearOf = e => bn((e.date || today()).slice(0, 4));
  const sty = '<style>.rs{border-collapse:collapse;width:100%;font-size:13px}.rs th,.rs td{border:1px solid #000;padding:4px 5px;text-align:center}.rs td.l{text-align:left;white-space:nowrap}.rs th{background:#f0f0f0}.ttl{text-align:center;font-weight:700;font-size:17px;margin:6px 0}.meta{display:flex;justify-content:space-between;border:1px solid #000;padding:5px 8px;margin:6px 0;font-size:14px}.rs.big{font-size:15px}.rs.big th,.rs.big td{padding:5px 4px}.pb{page-break-after:always;break-inside:avoid}.pb:last-child{page-break-after:auto}</style>';
  const shortB = id => { const b = byId(S.batches, id); return b ? String(b.name || '') : '' };

  /* ফরম্যাট A: সামষ্টিক (ল্যান্ডস্কেপ A4, বড় লেখা, পাতার উচ্চতা মেপে সারি; সারি ভাঙে না; ক্রম চলতে থাকে; হেডিং প্রতি পাতায়) */
  const sheetA = (e, list) => {
    const subs = e.subjects, full = subs.reduce((a, s) => a + num(s.full), 0), multiB = new Set(list.map(r => r.s.batchId)).size > 1, chk = !isFinal(e);
    const tbl = (rows, st) => `<table class="rs big"><thead><tr><th rowspan="2" style="width:44px">ক্রম</th><th rowspan="2" style="min-width:160px">নাম</th>${multiB ? '<th rowspan="2">ব্যাচ</th>' : ''}${subs.map(s => `<th colspan="2">${esc(s.name)} (${bn(s.full)})</th>`).join('')}<th rowspan="2">মোট</th><th rowspan="2">GPA</th><th rowspan="2">গ্রেড</th><th rowspan="2">মেধাস্থান</th></tr><tr>${subs.map(() => '<th>নম্বর</th><th>GP</th>').join('')}</tr></thead><tbody>${rows.map((r, i) => `<tr><td>${bn(st + i + 1)}</td><td class="l">${esc(r.s.name)}</td>${multiB ? `<td style="font-size:12px;white-space:nowrap">${esc(shortB(r.s.batchId))}</td>` : ''}${subs.map((su, k) => hasV(r, su) ? `<td>${bn(num(r.sc[su.name]))}</td><td>${bn(r.gps[k].toFixed(r.gps[k] % 1 ? 1 : 0))}</td>` : '<td></td><td></td>').join('')}<td>${r.entered ? bn(r.tot) : ''}</td><td>${r.entered ? bn(r.gpa.toFixed(2)) : ''}</td><td>${r.entered ? r.grade : ''}</td><td>${r.entered ? ORD(r.pos) : ''}</td></tr>`).join('')}</tbody></table>`;
    const r0 = list[0] || { s: { name: 'ক', batchId: '' }, sc: {}, gps: subs.map(() => 0), pos: 0 };
    const pr = document.createElement('div'); pr.style.cssText = 'position:absolute;left:-9999px;top:0;width:1062px;visibility:hidden'; pr.innerHTML = sty + tbl([r0], 0) + tbl([r0, r0], 0); document.body.appendChild(pr);
    const ts = pr.querySelectorAll('table'), h1 = ts[0].offsetHeight, h2 = ts[1].offsetHeight; pr.remove();
    const rowH = Math.max(h2 - h1, 20), headH = h1 - rowH, per = Math.max(6, Math.min(30, Math.floor((733 - 135 - 90 - headH - 12) / rowH)));
    const pages = []; for (let i = 0; i < Math.max(list.length, 1); i += per) pages.push([list.slice(i, i + per), i]);
    return sty + '<style>@page{size:A4 landscape;margin:8mm}.pb{height:190mm}</style>' + pages.map(([pg, st], pi) => `<div class="pb">${centerHead('')}<div class="ttl">${esc(exTitle(e))} — ${yearOf(e)} — পূর্ণমান: ${bn(full)}${chk ? ' <span style="font-size:13px">(চেকিং কপি — চূড়ান্ত নয়)</span>' : ''}</div>${tbl(pg, st)}<div style="font-size:12px;margin-top:6px">মার্কের ভিত্তিতে মেধাস্থান নির্ধারণ করা হয়েছে। সমান নম্বরে একই স্থান।</div>${pi === pages.length - 1 ? sigBlock('', 'পরিচালক') : ''}</div>`).join('');
  };
  /* ফরম্যাট B: বিষয়ভিত্তিক (পোর্ট্রেট) — মেধাক্রমে */
  const bRows = (e, rows, si) => { const rk = subjRank(e, rows, si), su = e.subjects[si]; const sorted = rows.slice().sort((a, b) => ((rk.pos(a) || 1e9) - (rk.pos(b) || 1e9)) || a.idx - b.idx); return { rk, su, sorted } };
  const bTable = (e, su, rk, list, start, last) => `<div class="bsh">${centerHead('')}<div class="ttl">${esc(exTitle(e))}</div><div class="meta"><span>ব্যাচঃ <b>${esc(batchName(e.batchId))}</b></span><span>বিষয়ঃ <b>${esc(su.name)}</b></span><span>তারিখঃ <b>${bn(fmtDate(e.date))}</b></span><span>পূর্ণমানঃ <b>${bn(su.full)}</b></span><span>নিরীক্ষকঃ <b>${esc(e.invigilator || '')}</b></span></div>
     <table class="rs"><thead><tr><th>ক্রমিক নং</th><th>আইডি</th><th>নাম</th><th>প্রাপ্ত নাম্বার</th><th>মেধাস্থান</th><th>সর্বোচ্চ নম্বর</th></tr></thead><tbody>${list.map((r, i) => `<tr><td>${bn(start + i + 1)}</td><td>${esc(r.s.stdId || '')}</td><td class="l">${esc(r.s.name)}</td><td>${hasV(r, su) ? bn(num(r.sc[su.name])) : 'অনুপস্থিত'}</td><td>${hasV(r, su) ? ORD(rk.pos(r)) : ''}</td>${i === 0 ? `<td rowspan="${list.length}" style="font-size:20px;font-weight:700">${bn(rk.max)}</td>` : ''}</tr>`).join('')}</tbody></table>${last ? sigBlock('', 'পরিচালক') : ''}</div>`;
  const sheetB = (e, rows, si) => { const { rk, su, sorted } = bRows(e, rows, si), per = 34, pages = []; for (let i = 0; i < Math.max(sorted.length, 1); i += per) pages.push([sorted.slice(i, i + per), i, i + per >= sorted.length]);
    return sty + '<style>@page{size:A4 portrait;margin:10mm}</style>' + pages.map(([l, st, last]) => `<div class="pb">${bTable(e, su, rk, l, st, last)}</div>`).join('') };
  /* এক A4 (ল্যান্ডস্কেপ) পাতায় একই শিট ২ কপি পাশাপাশি */
  const sheetB2 = (e, rows, si) => { const { rk, su, sorted } = bRows(e, rows, si), per = 22, pages = [];
    for (let i = 0; i < Math.max(sorted.length, 1); i += per) pages.push([sorted.slice(i, i + per), i, i + per >= sorted.length]);
    return sty + '<style>@page{size:A4 landscape;margin:6mm}.two{display:grid;grid-template-columns:1fr 1fr;gap:8mm}.two .rs{font-size:11px}.two .rs th,.two .rs td{padding:2px 4px}.two .ttl{font-size:14px;margin:2px 0}.two .meta{font-size:11px;padding:3px 5px}.two .ph img{height:34px}.two .ph{font-size:13px}.two .ph div{font-size:10px!important}.two .sig{margin-top:8px}</style>' + pages.map(([l, st, last]) => `<div class="pb two">${bTable(e, su, rk, l, st, last)}${bTable(e, su, rk, l, st, last)}</div>`).join('') };
  window.resultCard = function (e, r) {
    return `<div class="pb">${centerHead('রেজাল্ট কার্ড / প্রোগ্রেস রিপোর্ট')}<p>পরীক্ষা: <b>${esc(exTitle(e))}</b> · তারিখ: ${fmtDate(e.date)}</p><p>নাম: <b>${esc(r.s.name)}</b> · আইডি: ${esc(r.s.stdId || '')} · রোল: ${bn(r.s.roll || '')} · ব্যাচ: ${esc(batchName(r.s.batchId))}</p>
     <table style="width:100%;border:1px solid #000;border-collapse:collapse" border="1"><tr><th>বিষয়</th><th>পূর্ণমান</th><th>প্রাপ্ত নম্বর</th><th>GP</th></tr>${e.subjects.map((su, k) => `<tr><td>${esc(su.name)}</td><td>${bn(su.full)}</td><td>${hasV(r, su) ? bn(num(r.sc[su.name])) : '—'}</td><td>${bn(r.gps[k].toFixed(r.gps[k] % 1 ? 1 : 0))}</td></tr>`).join('')}<tr><th>মোট</th><th>${bn(r.full)}</th><th>${bn(r.tot)}</th><th></th></tr></table>
     <p>শতকরা: <b>${bn(r.pct.toFixed(1))}%</b> · GPA: <b>${bn(r.gpa.toFixed(2))}</b> · গ্রেড: <b>${r.grade}</b> · মেধাস্থান: <b>${r.entered ? ORD(r.pos) : '—'}</b> · ফলাফল: <b>${r.status}</b></p>${sigBlock('অভিভাবকের স্বাক্ষর', 'পরিচালক')}</div>`;
  };

  /* ---------- প্রকাশ (শিক্ষার্থী শুধু নিজের লগইনে দেখবে) ---------- */
  const resDoc = (e, r) => ({ examId: e.id, studentId: r.s.id, examName: exTitle(e), examType: e.type || '', date: e.date, scores: r.sc, total: r.tot, full: r.full, pct: +r.pct.toFixed(1), gpa: r.gpa, grade: r.grade, pos: r.pos, status: r.status });
  const writeRes = (e, rows) => {
    saveMany('results', rows.filter(r => r.entered).map(r => ({ id: `${e.id}_${r.s.id}`, data: resDoc(e, r) })), 'রেজাল্ট প্রকাশ: ' + exTitle(e));
    rows.filter(r => !r.entered).forEach(r => col('results').doc(`${e.id}_${r.s.id}`).delete().catch(() => {}));
    if (has('admin') && !e.published) save('exams', e.id, { published: true });
  };
  const hideRes = (e, rows) => rows.forEach(r => col('results').doc(`${e.id}_${r.s.id}`).delete().catch(() => {}));

  /* ---------- নম্বর এন্ট্রি / সংশোধন (শিক্ষক-স্টাফও) ---------- */
  P.marks = async pre => {
    main().innerHTML = `<div class="bar">${await exSel(pre)}<button class="btn pri" id="xg">লোড</button></div><div id="xo"></div>`; exWire(pre);
    const load = async bsel => {
      const e = byId(S._ex, $('#xs').value); if (!e) return toast('পরীক্ষা বাছাই করুন', 1);
      const all = examStudents(e), mkDocs = await getAll('marks', ['examId', '==', e.id]), mk = Object.fromEntries(mkDocs.map(m => [m.studentId, m.scores || {}])), multiB = !e.batchId;
      const bsel2 = multiB ? (bsel || '') : '', studs = bsel2 ? all.filter(s => s.batchId === bsel2) : all;
      const bch = multiB ? [...new Set(all.map(s => s.batchId))] : [];
      $('#xo').innerHTML = `${multiB ? `<div class="bar"><b>ব্যাচ:</b> <select id="xbs"><option value="">সব ব্যাচ একসাথে</option>${bch.map(b => `<option value="${b}"${b === bsel2 ? ' selected' : ''}>${esc(batchName(b))}</option>`).join('')}</select> <span class="mut">নম্বর ব্যাচ ধরে আলাদা এন্ট্রি করুন; ফাইনাল রেজাল্ট সব ব্যাচ মিলিয়ে হবে।</span></div>` : ''}<p class="mut"><b>${esc(exTitle(e))}</b> · ${statTxt(e)} · শিক্ষার্থী: ${bn(studs.length)} জন। অনুপস্থিত হলে ঘর ফাঁকা রাখুন। ভুল থাকলে ঠিক করে আবার "সেভ করুন" চাপুন${e.published ? ' (প্রকাশিত রেজাল্ট নিজে থেকে নতুন হবে)' : ''}। Enter চাপলে নিচের ঘরে যাবে।</p><div class="tw"><table id="mt"><thead><tr><th>ক্রম</th><th>আইডি</th><th>নাম</th>${multiB ? '<th>ব্যাচ</th>' : ''}${e.subjects.map(s => `<th>${esc(s.name)} (${bn(s.full)})</th>`).join('')}</tr></thead><tbody>${studs.map((s, n) => `<tr data-sid="${s.id}"><td>${bn(n + 1)}</td><td>${esc(s.stdId || '')}</td><td>${esc(s.name)}</td>${multiB ? `<td>${esc(shortB(s.batchId))}</td>` : ''}${e.subjects.map((su, i) => `<td><input type="number" step="0.01" min="0" max="${su.full}" data-i="${i}" value="${mk[s.id] && mk[s.id][su.name] !== undefined ? mk[s.id][su.name] : ''}" style="width:90px"></td>`).join('')}</tr>`).join('') || '<tr><td colspan="9" class="mut">এই পরীক্ষার জন্য শিক্ষার্থী নেই (শ্রেণি/ব্যাচ মিলিয়ে দেখুন)</td></tr>'}</tbody></table></div><div class="acts"><button class="btn pri" id="xsave">সেভ করুন</button></div>`;
      if ($('#xbs')) $('#xbs').onchange = ev => load(ev.target.value);
      $('#mt').addEventListener('keydown', ev => { if (ev.key !== 'Enter' || ev.target.tagName !== 'INPUT') return; ev.preventDefault(); const tr = ev.target.closest('tr').nextElementSibling; if (tr) { const n = $(`input[data-i="${ev.target.dataset.i}"]`, tr); if (n) n.focus() } });
      $('#xsave').onclick = () => {
        const bad = $$('#mt input').find(i => i.value !== '' && num(i.value) > e.subjects[+i.dataset.i].full); if (bad) { bad.focus(); return toast('পূর্ণমানের বেশি নম্বর দেওয়া যাবে না', 1) }
        const docs = []; $$('#mt tbody tr[data-sid]').forEach(tr => { const sc = {}; $$('input', tr).forEach(i => { if (i.value !== '') sc[e.subjects[+i.dataset.i].name] = num(i.value) }); if (Object.keys(sc).length || mk[tr.dataset.sid]) docs.push({ id: `${e.id}_${tr.dataset.sid}`, data: { examId: e.id, studentId: tr.dataset.sid, scores: sc, by: S.user.name } }) });
        saveMany('marks', docs, 'নম্বর: ' + exTitle(e));
        docs.forEach(d => { mk[d.data.studentId] = d.data.scores });
        if (e.published && isFinal(e)) { writeRes(e, calcResults(e, all, Object.entries(mk).map(([studentId, scores]) => ({ studentId, scores })))) }
        toast('নম্বর সেভ হয়েছে');
      };
    };
    $('#xg').onclick = () => load(); if (pre) { $('#xs').value = pre; load() }
  };

  /* ---------- রেজাল্ট পেজ ---------- */
  P.results = async pre => {
    main().innerHTML = `<div class="bar">${await exSel(pre)}<button class="btn pri" id="rg">রেজাল্ট দেখুন</button></div><div id="ro"></div>`; exWire(pre);
    const load = async () => {
      const e = byId(S._ex, $('#xs').value); if (!e) return toast('পরীক্ষা বাছাই করুন', 1);
      const studs = examStudents(e), all = calcResults(e, studs, await getAll('marks', ['examId', '==', e.id])), fin = isFinal(e), rows = fin ? byMerit(all) : all;
      S._res = { e, rows, all }; const view = isTeacherRole(), mk = canMake(), n1 = e.subjects.length === 1, pass = rows.filter(r => r.status === 'পাস').length, multiB = !e.batchId;
      const banner = isModel(e) ? `<div class="panel" style="margin-bottom:8px">অবস্থা: <b>${statTxt(e)}</b> — ${fin ? (e.published ? 'শিক্ষার্থীরা নিজের লগইনে ফলাফল দেখতে পাচ্ছে।' : 'মেধাক্রমে সাজানো। "প্রকাশ" করলে শিক্ষার্থীরা নিজের লগইনে দেখবে।') : 'ক্রম হাজিরার ক্রমে আছে (মেধাক্রমে নয়); শুধু স্টাফ/এডমিন দেখছেন, শিক্ষার্থী দেখছে না। সব নম্বর চেক হলে এডমিন/ম্যানেজার "ফাইনাল" করবেন।'}</div>` : '';
      $('#ro').innerHTML = banner + `<div class="cards"><div class="card"><div class="n">${bn(rows.length)}</div><div class="l">পরীক্ষার্থী</div></div><div class="card"><div class="n">${bn(pass)}</div><div class="l">পাস</div></div><div class="card red"><div class="n">${bn(rows.length - pass)}</div><div class="l">ফেল/অনুপস্থিত/বাকি</div></div></div>
       <div class="bar">${permOK('marks') ? '<button class="btn" data-act="toMarks" data-id="' + e.id + '">✏ নম্বর সংশোধন</button>' : ''}${n1 ? `<button class="btn pri" data-act="printB" data-i="0">🖨 রেজাল্ট শিট (পোর্ট্রেট)</button><button class="btn" data-act="printB2" data-i="0">🖨 A4 এ ২ কপি পাশাপাশি</button>` : `<button class="btn pri" data-act="printA">🖨 রেজাল্ট শিট (ল্যান্ডস্কেপ)</button>${e.subjects.map((s, i) => `<button class="btn" data-act="printB" data-i="${i}">🖨 ${esc(s.name)}</button>`).join('')}`}<button class="btn" data-act="waShare">WhatsApp শেয়ার (টপ ১০)</button>${view || !mk ? '' : `${isModel(e) && !fin ? '<button class="btn pri" data-act="finalExam">✔ ফাইনাল করুন</button>' : ''}${isModel(e) && fin ? '<button class="btn" data-act="unfinal">↩ ফাইনাল বাতিল</button>' : ''}${fin ? (e.published ? '<button class="btn" data-act="unpubRes">🚫 প্রকাশ বন্ধ</button><button class="btn" data-act="pubRes">📤 আবার প্রকাশ</button>' : '<button class="btn pri" data-act="pubRes">📤 শিক্ষার্থী লগইনে প্রকাশ</button>') : ''}${fin ? '<button class="btn" data-act="toCert">🏅 সার্টিফিকেট</button>' : ''}<button class="btn" data-act="cardsAll">🖨 সব রেজাল্ট কার্ড</button>`}</div>` +
        (view ? '' : TBAR('rst', 'ফলাফল - ' + exTitle(e))) + TB('rst', ['ক্রম', ...(multiB ? ['ব্যাচ'] : []), 'নাম', ...e.subjects.flatMap(s => [esc(s.name), 'GP']), 'মোট', 'GPA', 'গ্রেড', 'মেধাস্থান', ...(view ? [] : ['~'])], rows.map((r, i) => [bn(i + 1), ...(multiB ? [esc(shortB(r.s.batchId))] : []), esc(r.s.name), ...e.subjects.flatMap((s, k) => hasV(r, s) ? [bn(num(r.sc[s.name])), bn(r.gps[k])] : ['', '']), r.entered ? bn(r.tot) + '/' + bn(r.full) : '', r.entered ? bn(r.gpa.toFixed(2)) : '', !r.entered ? '' : r.status === 'পাস' ? `<span class="pill g">${r.grade}</span>` : '<span class="pill r">F</span>', r.entered ? ORD(r.pos) : '', ...(view ? [] : [`~<button class="btn sm" data-act="card1" data-i="${i}">🖨 কার্ড</button> <a class="btn sm" target="_blank" href="https://wa.me/${normPhone(r.s.guardianPhone)}?text=${encodeURIComponent(resText(e, r))}">WhatsApp</a>`])]));
    };
    $('#rg').onclick = load; if (pre) { $('#xs').value = pre; load() }
  };
  const resText = (e, r) => `${S.settings.name || ''}\n${r.s.name} - ${exTitle(e)}\nমোট: ${r.tot}/${r.full}, GPA: ${r.gpa.toFixed(2)} (${r.grade}), মেধাস্থান: ${r.pos}, ফলাফল: ${r.status}`;
  A.waShare = () => { const { e, rows } = S._res; const top = (isFinal(e) ? rows : byMerit(rows)).filter(r => r.entered).slice(0, 10); window.open('https://wa.me/?text=' + encodeURIComponent(`${S.settings.name || ''}\n${exTitle(e)}\n` + top.map(r => `${ORD(r.pos)} — ${r.s.name} (${r.tot}/${r.full})`).join('\n')), '_blank') };
  A.printA = () => { const { e, rows } = S._res; printHtml(sheetA(e, rows), exTitle(e)) };
  A.printB2 = d => { const { e, rows } = S._res; printHtml(sheetB2(e, rows, +d.i), exTitle(e)) };
  A.printB = d => { const { e, rows } = S._res; printHtml(sheetB(e, rows, +d.i), exTitle(e)) };
  A.card1 = d => { const { e, rows } = S._res; printHtml(resultCard(e, rows[+d.i])) };
  A.cardsAll = () => { const { e, rows } = S._res; printHtml(rows.filter(r => r.entered).map(r => resultCard(e, r)).join('')) };
  A.toCert = () => go('certs', S._res.e.id);
  A.finalExam = () => { const { e } = S._res; if (!canMake()) return; if (!confirm('ফাইনাল করবেন? মেধাক্রমে সাজানো হবে ও ক্রম ১ থেকে নতুন হবে।')) return; save('exams', e.id, { status: 'final', finalAt: new Date().toISOString() }); toast('ফাইনাল হয়েছে'); setTimeout(() => go('results', e.id), 500) };
  A.unfinal = () => { const { e, all } = S._res; if (!canMake()) return; if (!confirm('ফাইনাল বাতিল করবেন? রেজাল্ট আবার "চেকিং" অবস্থায় যাবে ও শিক্ষার্থীদের কাছ থেকে লুকিয়ে যাবে।')) return; hideRes(e, all); save('exams', e.id, { status: 'checking', published: false }); toast('ফাইনাল বাতিল হয়েছে'); setTimeout(() => go('results', e.id), 500) };
  A.pubRes = () => { const { e, all } = S._res; if (!canMake() || !isFinal(e)) return toast('আগে ফাইনাল করুন', 1); writeRes({ ...e, published: false }, all); toast('রেজাল্ট প্রকাশিত হয়েছে'); setTimeout(() => go('results', e.id), 600) };
  A.unpubRes = () => { const { e, all } = S._res; if (!canMake()) return; if (!confirm('প্রকাশ বন্ধ করবেন? শিক্ষার্থীরা আর দেখবে না।')) return; hideRes(e, all); save('exams', e.id, { published: false }); toast('প্রকাশ বন্ধ হয়েছে'); setTimeout(() => go('results', e.id), 500) };

  /* মডেলটেস্টে ব্যাচ ধরে আলাদা অ্যাডমিট কার্ড ও হাজিরা শিট */
  const withBatch = fn => d => {
    const e = (S._ex || []).find(x => x.id === d.id); if (!e || e.batchId || !isModel(e)) return fn(d);
    const bch = [...new Set(examStudents(e).map(s => s.batchId))];
    modal('ব্যাচ বাছাই করুন', SEL('কোন ব্যাচের জন্য', 'b', bch.map(b => [b, batchName(b)]), '', 'সব ব্যাচ একসাথে'), f => { const orig = S._ex; closeModal(); S._ex = orig.map(x => x.id === e.id ? { ...e, batchId: f.b } : x); try { fn(d) } finally { S._ex = orig } return false }, { saveText: 'এগিয়ে যান' });
  };
  A.admit = withBatch(A.admit); A.examAtt = withBatch(A.examAtt);

  const need = ['app.js', 'app2.js', 'app3.js', 'app4.js', 'app6.js', 'ids.js', 'cert.js', 'fin2.js', 'datefmt.js', 'app5.js'], miss = need.filter(f => !(window.__parts || []).includes(f));
  if (miss.length) { document.body.insertAdjacentHTML('afterbegin', `<div style="position:fixed;z-index:99999;top:0;left:0;right:0;background:#b00020;color:#fff;padding:12px;font-size:15px">⚠ পুরনো ফাইল লোড হচ্ছে: ${miss.join(', ')} — GitHub-এ এই ফাইল(গুলো) নতুনটা দিয়ে বদলান, ২ মিনিট পর পেজ রিফ্রেশ করুন।</div>`) }
  boot();
  if ($('#lform') && configured) $('#lform').onsubmit = async e => {
    e.preventDefault(); $('#lerr').textContent = ''; const id = String($('#lu').value).trim().toLowerCase().replace(/\s+/g, ''); let v = 1;
    try { if (!id.includes('@') && navigator.onLine) { const d = await col('loginMap').doc(id).get(); if (d.exists) v = d.data().v || 1 } } catch (_) {}
    const email = id.includes('@') ? id : (v > 1 ? `${id}.v${v}@coaching.local` : `${id}@coaching.local`);
    try { await auth.signInWithEmailAndPassword(email, $('#lp').value) } catch (er) {
      /* পুরনো শিক্ষার্থী লগইন (শুধু ৬ অঙ্ক) এর জন্য: S সহ লিখলেও ঢুকবে */
      let ok = false; if (/^s\d{6}$/.test(id)) { try { await auth.signInWithEmailAndPassword(id.slice(1) + '@coaching.local', $('#lp').value); ok = true } catch (_) {} }
      if (!ok) $('#lerr').textContent = 'লগইন ব্যর্থ: আইডি/পাসওয়ার্ড বা ইন্টারনেট চেক করুন' }
  };
})();
