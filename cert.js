'use strict';
(window.__parts = window.__parts || []).push('cert.js');
/* cert.js: সার্টিফিকেট জেনারেটর (শুধু এডমিন/ম্যানেজার) — ফাইনাল রেজাল্ট থেকে সেরা N জনের সনদ */
(() => {
  const KEY = 'gsCertCfg';
  const DEF = { tpl: '1', n: 3, title: 'সম্মাননা সনদ', body: '{name} — {class} শ্রেণির শিক্ষার্থী। {exam}-এ {marks} নম্বর পেয়ে {pos} স্থান অধিকার করায় এই সনদ প্রদান করা হলো।', right: 'পরিচালক', date: '', showLogo: true, logo: '', sign2: '' };
  const load = () => { try { return { ...DEF, ...(JSON.parse(localStorage.getItem(KEY) || '{}')) } } catch (_) { return { ...DEF } } };
  const store = c => { try { localStorage.setItem(KEY, JSON.stringify(c)) } catch (_) { toast('ছবি বড় হওয়ায় সেটিং ব্রাউজারে রাখা যায়নি', 1) } };
  const toData = (file, w) => new Promise(res => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, w / im.width), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/png')) }; im.src = r.result }; r.readAsDataURL(file) });
  const fill = (t, o) => t.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');

  const certHtml = (c, o) => {
    const s = S.settings || {}, logo = c.showLogo ? (c.logo || s.logo || '') : '', body = esc(fill(c.body, o));
    return `<div class="cert t${c.tpl}"><div class="ci">${logo ? `<img class="cl" src="${logo}">` : ''}<div class="cn">${esc(s.name || '')}</div>${s.address ? `<div class="ca">${esc(s.address)}</div>` : ''}<div class="ct">${esc(c.title)}</div><div class="cp">${esc(o.name)}</div><div class="cb">${body}</div>
      <div class="cs"><div class="cd">${c.date ? 'তারিখ: ' + bn(fmtDate(c.date)) : ''}</div><div>${c.sign2 || s.sign ? `<img src="${c.sign2 || s.sign}">` : '<span class="sp"></span>'}<div class="sl">${esc(c.right)}</div>${c.right === 'পরিচালক' && s.director ? `<div class="sl">${esc(s.director)}</div>` : ''}</div></div></div></div>`;
  };
  const css = '<style>@page{size:A4 landscape;margin:8mm}.pb{page-break-after:always}.pb:last-child{page-break-after:auto}.cert{width:281mm;height:194mm;box-sizing:border-box;position:relative;-webkit-print-color-adjust:exact;print-color-adjust:exact;font-family:inherit;color:#222;overflow:hidden}.ci{position:absolute;inset:11mm;display:flex;flex-direction:column;align-items:center;text-align:center;justify-content:space-between;padding:6mm 10mm}.cl{height:22mm;object-fit:contain}.cn{font-size:24px;font-weight:700}.ca{font-size:13px}.ct{font-size:38px;font-weight:700;margin-top:4mm}.cp{font-size:34px;font-weight:700;border-bottom:2px solid currentColor;padding:0 20px 2px}.cb{font-size:20px;line-height:1.8;max-width:210mm}.cs{display:flex;justify-content:space-between;align-items:flex-end;width:100%}.cs>div{min-width:60mm;text-align:center}.cs img{height:16mm;display:block;margin:0 auto}.sp{display:block;height:16mm}.sl{border-top:1px solid #333;padding-top:2px;font-size:15px}.cd{font-size:15px}.t1{background:#fffaf0;border:3px double #b8860b;outline:1.5px solid #b8860b;outline-offset:-9mm}.t1 .ct{color:#8a6508}.t2{background:#fff;border:0;box-shadow:inset 0 0 0 4px #1f2c8f;border-left:20mm solid #1f2c8f}.t2 .ci{inset:11mm 11mm 11mm 6mm}.t2 .ct,.t2 .cn{color:#1f2c8f}.t3{background:#fff;border:1.5px solid #000}.t3 .ct{font-size:34px}</style>';
  const shortBn = id => (byId(S.batches, id) || {}).name || '';
  const rowsOf = async e => { const rows = calcResults(e, examStudents(e), await getAll('marks', ['examId', '==', e.id])); return rows.sort((a, b) => (b.entered - a.entered) || ((a.pos || 1e9) - (b.pos || 1e9)) || a.idx - b.idx) };
  const buildOf = (e, r) => { const model = isModelExam(e), o = { name: r.s.name, class: ORDN[e.grade] || bn(e.grade || ''), exam: (!e.autoName && e.name ? e.name : ((({ weekly: 'সাপ্তাহিক', classtest: 'ক্লাসটেস্ট', modeltest: 'মডেলটেস্ট', halfmodel: 'অর্ধ বার্ষিক মডেলটেস্ট', annualmodel: 'বার্ষিক মডেলটেস্ট' })[e.type] || 'পরীক্ষা') + (/টেস্ট$/.test(e.type === 'classtest' ? 'টেস্ট' : (e.type || '').includes('model') ? 'টেস্ট' : '') ? '' : ' পরীক্ষা')) + (isModelExam(e) && e.seq ? ' (' + bn(e.seq) + ')' : '')), marks: r.entered ? bn(r.tot) + '/' + bn(r.full) : '', pos: r.entered ? ORD(r.pos) : '', grade: r.entered ? r.grade : '', gpa: bn(r.gpa.toFixed(2)), batch: batchName(r.s.batchId) }; if (model && r.entered) o.marks += ' (GPA ' + o.gpa + ', ' + r.grade + ')'; return o };

  P.certs = async pre => {
    if (!has('admin')) { main().innerHTML = '<div class="panel">সার্টিফিকেট শুধু এডমিন/ম্যানেজার তৈরি করতে পারবেন।</div>'; return }
    const c = load();
    main().innerHTML = `<div class="bar">${await exSel(pre)}<button class="btn pri" id="cg">লোড</button></div><div id="cout"></div>`; exWire(pre);
    const run = async () => {
      const e = byId(S._ex, $('#xs').value); if (!e) return toast('পরীক্ষা বাছাই করুন', 1);
      if (!isFinalExam(e)) return $('#cout').innerHTML = '<div class="panel">মডেলটেস্ট আগে "ফাইনাল" করুন, তারপর সার্টিফিকেট হবে।</div>';
      const all = await rowsOf(e); S._cert = { e, all };
      $('#cout').innerHTML = `<div class="panel"><h3>কাদের সার্টিফিকেট হবে</h3><div class="bar"><button class="btn sm" id="cal">সবাই</button><button class="btn sm" id="cno">কেউ না</button><span>সেরা <input type="number" id="cn" min="1" value="${c.n}" style="width:60px"> জন (সমান স্থানসহ)</span><button class="btn sm" id="ctop">বাছাই করুন</button><span class="mut" id="ccnt"></span></div>
        <div class="tw" style="max-height:300px;overflow:auto"><table><thead><tr><th></th><th>নাম</th><th>ব্যাচ</th><th>নম্বর</th><th>স্থান</th></tr></thead><tbody>${all.map((r, i) => `<tr><td><input type="checkbox" class="cck" data-i="${i}"></td><td>${esc(r.s.name)}</td><td>${esc(shortBn(r.s.batchId))}</td><td>${r.entered ? bn(r.tot) + '/' + bn(r.full) : 'অনুপস্থিত'}</td><td>${r.entered ? ORD(r.pos) : ''}</td></tr>`).join('')}</tbody></table></div></div>
        <div class="panel"><h3>সার্টিফিকেটের সেটিং</h3><div class="grid"><label class="f"><span>ডিজাইন</span><select id="ct"><option value="1">১ — গোল্ডেন ক্লাসিক</option><option value="2">২ — নীল আধুনিক</option><option value="3">৩ — সাদামাটা (কম কালি)</option></select></label>
        <label class="f"><span>সনদের শিরোনাম</span><input id="cti" value="${esc(c.title)}"></label><label class="f"><span>তারিখ (ঐচ্ছিক)</span><input type="date" id="cda" value="${c.date}"></label><label class="f"><span>স্বাক্ষরের নাম</span><input id="cri" value="${esc(c.right)}"></label></div>
        <label class="f"><span>সনদের লেখা — {name} {class} {exam} {marks} {pos} {grade} {gpa} {batch} বসানো যাবে</span><textarea id="cbo" rows="3">${esc(c.body)}</textarea></label>
        <div class="grid"><label class="f"><span>লোগো (না দিলে সেটিংসের লোগো)</span><input type="file" id="clg" accept="image/*"></label><label class="f"><span>স্বাক্ষর ছবি (না দিলে সেটিংসের স্বাক্ষর)</span><input type="file" id="cs2" accept="image/*"></label></div>
        <label><input type="checkbox" id="csl" ${c.showLogo ? 'checked' : ''}> লোগো দেখান</label> <button class="btn sm" id="cre">সেটিং রিসেট</button></div><div class="bar"><button class="btn pri" id="cpr">🖨 বাছাইকৃতদের সনদ প্রিন্ট / PDF</button></div><div id="cprev"></div>`;
      $('#ct').value = c.tpl;
      const cks = () => $$('.cck'), list = () => cks().filter(k => k.checked).map(k => all[+k.dataset.i]);
      const topN = () => { const n = Math.max(1, +$('#cn').value || 1); cks().forEach(k => { const r = all[+k.dataset.i]; k.checked = r.entered && r.pos <= n }) };
      const read = () => { c.n = +$('#cn').value || 1; c.tpl = $('#ct').value; c.title = $('#cti').value; c.date = $('#cda').value; c.right = $('#cri').value; c.body = $('#cbo').value; c.showLogo = $('#csl').checked; store(c) };
      const draw = () => { read(); const l = list(); $('#ccnt').textContent = bn(l.length) + ' জন বাছাই হয়েছে'; $('#cprev').innerHTML = (l[0] ? css + `<div style="zoom:.34;border:1px solid #ccc;width:281mm">${certHtml(c, buildOf(e, l[0]))}</div>` : '<p class="mut">কাউকে বাছাই করুন</p>') };
      ['#ct', '#cti', '#cda', '#cri', '#cbo', '#csl'].forEach(i => { $(i).oninput = draw; $(i).onchange = draw }); cks().forEach(k => k.onchange = draw);
      $('#cal').onclick = () => { cks().forEach(k => k.checked = true); draw() }; $('#cno').onclick = () => { cks().forEach(k => k.checked = false); draw() }; $('#ctop').onclick = () => { topN(); draw() };
      [['#clg', 'logo', 400], ['#cs2', 'sign2', 300]].forEach(([i, k, w]) => $(i).onchange = async ev => { if (ev.target.files[0]) { c[k] = await toData(ev.target.files[0], w); draw(); toast('ছবি রাখা হয়েছে') } });
      $('#cre').onclick = () => { Object.assign(c, DEF); store(c); run() };
      $('#cpr').onclick = () => { read(); const l = list(); if (!l.length) return toast('কাউকে বাছাই করুন', 1); printHtml(css + l.map(r => `<div class="pb">${certHtml(c, buildOf(e, r))}</div>`).join(''), 'সার্টিফিকেট') };
      topN(); draw();
    };
    $('#cg').onclick = run; if (pre) { $('#xs').value = pre; run() }
  };
  const i = MENU.findIndex(m => m[0] === 'results'); MENU.splice(i + 1, 0, ['certs', '🏅', 'সার্টিফিকেট', ['admin']]);
})();
