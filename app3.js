'use strict';
(window.__parts = window.__parts || []).push('app3.js');
/* app3.js: বারকোড স্ক্যান + ডেমো ডেটা। app.js ও app2.js এর পরে লোড হয়। */
(() => {
  /* ================= Code128 বারকোড ================= */
  const P128 = ["212222", "222122", "222221", "121223", "121322", "131222", "122213", "122312", "132212", "221213", "221312", "231212", "112232", "122132", "122231", "113222", "123122", "123221", "223211", "221132", "221231", "213212", "223112", "312131", "311222", "321122", "321221", "312212", "322112", "322211", "212123", "212321", "232121", "111323", "131123", "131321", "112313", "132113", "132311", "211313", "231113", "231311", "112133", "112331", "132131", "113123", "113321", "133121", "313121", "211331", "231131", "213113", "213311", "213131", "311123", "311321", "331121", "312113", "312311", "332111", "314111", "221411", "431111", "111224", "111422", "121124", "121421", "141122", "141221", "112214", "112412", "122114", "122411", "142112", "142211", "241211", "221114", "413111", "241112", "134111", "111242", "121142", "121241", "114212", "124112", "124211", "411212", "421112", "421211", "212141", "214121", "412121", "111143", "111341", "131141", "114113", "114311", "411113", "411311", "113141", "114131", "311141", "411131", "211412", "211214", "211232", "2331112"];
  function code128Modules(text) {
    text = String(text);
    const digits = /^\d+$/.test(text) && text.length % 2 === 0;
    const codes = []; let start;
    if (digits) { start = 105; for (let i = 0; i < text.length; i += 2) codes.push(+text.slice(i, i + 2)) }
    else { start = 104; for (const ch of text) { const c = ch.charCodeAt(0) - 32; if (c < 0 || c > 95) throw new Error('বারকোডে অসমর্থিত অক্ষর'); codes.push(c) } }
    let sum = start; codes.forEach((c, i) => sum += c * (i + 1));
    const all = [start, ...codes, sum % 103, 106]; const mods = [];
    all.forEach(c => [...P128[c]].forEach((w, i) => mods.push([i % 2 === 0, +w])));
    return mods;
  }
  function barcodeSvg(text, height = '7mm') {
    let mods; try { mods = code128Modules(text) } catch (e) { return '' }
    let x = 10, r = '';
    mods.forEach(([bar, w]) => { if (bar) r += `<rect x="${x}" y="0" width="${w}" height="1"/>`; x += w });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${x + 10} 1" preserveAspectRatio="none" shape-rendering="crispEdges" style="width:100%;height:${height};display:block"><rect x="0" y="0" width="${x + 10}" height="1" fill="#fff"/><g fill="#000">${r}</g></svg>`;
  }
  window.__code128 = code128Modules; window.__barcodeSvg = barcodeSvg;

  // আইডি কার্ডে বারকোড যোগ
  idCardHtml = function (s) {
    const st = S.settings;
    return `<div class="idc"><div class="idh">${st.logo ? `<img src="${st.logo}" style="height:16px;width:auto;border:0;vertical-align:middle;margin-right:4px">` : ''}<b>${esc(st.name || 'কোচিং সেন্টার')}</b></div>
     <div class="idb" style="padding:4px 6px">${s.photo ? `<img src="${s.photo}" style="width:20mm;height:24mm">` : '<div style="width:20mm;height:24mm;border:1px solid #999"></div>'}<div><b style="font-size:13px">${esc(s.name)}</b><br>আইডি: ${s.stdId}<br>ব্যাচ: ${esc(batchName(s.batchId))} · রোল: ${bn(s.roll || '')}<br>অভিভাবক: ${s.guardianPhone || ''}</div></div>
     <div style="padding:0 10px">${barcodeSvg(s.stdId, '7mm')}<div style="text-align:center;font-size:9px;letter-spacing:2px;line-height:1.2">${esc(s.stdId)}</div></div></div>`;
  };

  /* ================= ফি কালেকশনে স্ক্যান ================= */
  const findByCode = v => { v = String(v || '').trim().toLowerCase(); if (v.length < 4) return null; return S.students.find(s => String(s.stdId || '').toLowerCase() === v) || null };

  const _fees = P.fees;
  P.fees = () => {
    _fees();
    const q = $('#fq'); q.placeholder = 'নাম / আইডি / মোবাইল লিখুন, অথবা বারকোড স্ক্যান করুন'; q.focus();
    $('.bar', main()).insertAdjacentHTML('afterbegin', '<button class="btn pri" data-act="camScan" style="flex:1 1 100%;padding:14px;font-size:17px">📷 মোবাইল ক্যামেরায় বারকোড স্ক্যান</button>');
    q.addEventListener('input', () => { const s = findByCode(q.value); if (s) A.pickStu({ id: s.id }) });
    q.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return; e.preventDefault();
      const v = q.value.trim(); if (!v) return;
      let s = findByCode(v);
      if (!s) { const l = S.students.filter(x => [x.name, x.stdId, x.guardianPhone].join(' ').toLowerCase().includes(v.toLowerCase())); if (l.length === 1) s = l[0] }
      if (s) A.pickStu({ id: s.id }); else { toast('এই কোডে কোনো শিক্ষার্থী পাওয়া যায়নি', 1); q.select() }
    });
  };
  const _pick = A.pickStu;
  A.pickStu = async d => { await _pick(d); const q = $('#fq'); if (q) q.focus() };

  const loadScript = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('স্ক্যানার লাইব্রেরি লোড হয়নি (ইন্টারনেট লাগবে)')); document.head.appendChild(s) });
  A.camScan = async () => {
    const m = modal('বারকোড স্ক্যান', '<video id="cv" playsinline muted style="width:100%;border-radius:10px;background:#000;min-height:200px"></video><div class="mut" id="cmsg" style="margin-top:6px">আইডি কার্ডের বারকোড ক্যামেরার সামনে ধরুন</div>', null);
    let stream, reader, done = false;
    const cleanup = () => { done = true; if (stream) stream.getTracks().forEach(t => t.stop()); try { reader && reader.reset() } catch (e) {} };
    const onCode = code => { const s = findByCode(code); if (!s) { const e = $('#cmsg'); if (e) e.textContent = 'পাওয়া যায়নি: ' + code; return false } cleanup(); closeModal(); A.pickStu({ id: s.id }); return true };
    try {
      const v = $('#cv', m);
      const native = 'BarcodeDetector' in window && BarcodeDetector.getSupportedFormats && (await BarcodeDetector.getSupportedFormats()).includes('code_128');
      if (native) {
        const det = new BarcodeDetector({ formats: ['code_128', 'code_39', 'ean_13', 'qr_code'].filter(x => true) });
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); v.srcObject = stream; await v.play();
        const tick = async () => { if (done) return; if (!document.body.contains(m)) return cleanup(); try { const r = await det.detect(v); if (r[0] && onCode(r[0].rawValue)) return } catch (e) {} setTimeout(tick, 250) };
        tick();
      } else {
        await loadScript('https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js');
        reader = new ZXing.BrowserMultiFormatReader();
        reader.decodeFromVideoDevice(null, 'cv', res => { if (res && !done) onCode(res.getText()) });
        const watch = setInterval(() => { if (!document.body.contains(m)) { cleanup(); clearInterval(watch) } }, 500);
      }
    } catch (e) { cleanup(); toast('ক্যামেরা চালু হয়নি: ' + e.message + '। USB স্ক্যানার বা আইডি টাইপ করুন', 1); closeModal() }
  };

  /* ================= ডেমো ডেটা ================= */
  const mb = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  const addM = (m, k) => { const [y, mo] = m.split('-').map(Number); const d = new Date(y, mo - 1 + k, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` };
  const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return tzDate(d) };
  const NAMES = ['আব্দুল্লাহ আল মামুন', 'ফাতিমা আক্তার', 'রাকিব হাসান', 'সুমাইয়া ইসলাম', 'তানভীর আহমেদ', 'নুসরাত জাহান', 'মেহেদী হাসান', 'ইফফাত আরা', 'সাকিবুল ইসলাম', 'রুমানা পারভীন', 'ফয়সাল আহমেদ', 'তাসনিম সুলতানা', 'জাহিদ হোসেন', 'মরিয়ম আক্তার', 'আরিফুল ইসলাম', 'শারমিন আক্তার', 'নাঈম উদ্দিন', 'জান্নাতুল ফেরদৌস', 'শাহরিয়ার কবির', 'লাবণ্য রহমান', 'ইমরান হোসেন', 'তাহমিনা খাতুন', 'রিফাত হাসান', 'সাদিয়া আফরিন', 'মাহফুজ আলম', 'নাজমা বেগম', 'হাসান মাহমুদ', 'আয়েশা সিদ্দিকা', 'কামরুল ইসলাম', 'ফারজানা ইয়াসমিন'];
  const DEMO_COLLS = ['students', 'batches', 'staff', 'attendance', 'ledger', 'expenses', 'incomes', 'holidays', 'exams', 'marks', 'results', 'notices', 'workRecords', 'staffAtt', 'payroll', 'sp', 'salaryPayments', 'leaves', 'users', 'loginMap', 'cashbook'];

  A.seedDemo = async () => {
    if (!has('admin')) return;
    if (!navigator.onLine) return toast('ডেমো ডেটা তৈরিতে ইন্টারনেট লাগবে', 1);
    if (S.students.some(s => s.demo)) return toast('ডেমো ডেটা আগে থেকেই আছে। আগে মুছে আবার তৈরি করুন', 1);
    if (!confirm('৩০ জন ডেমো শিক্ষার্থী, ৩টি ব্যাচ (রুটিনসহ), ৪ জন স্টাফ, হাজিরা, ফি, খরচ, পরীক্ষা-ফলাফল, বেতন কিস্তি, ছুটির আবেদন ও ৫টি ডেমো লগইন (শিক্ষক, সিনিয়র শিক্ষক, রিসিপশন, ম্যানেজার, শিক্ষার্থী) তৈরি হবে। পরে এক ক্লিকে মুছে ফেলা যাবে। চালিয়ে যাবেন?')) return;
    const rnd = mb(20260101), R = (a, b) => a + Math.floor(rnd() * (b - a + 1));
    const dm = (id, data) => ({ id, data: { ...data, demo: true } });
    const m0 = monthNow(), t0 = today(), todayDay = +t0.slice(8);
    if (!S.settings.name) save('settings', 'main', { name: 'ডেমো কোচিং সেন্টার', address: 'ঢাকা', phone: '01000000000', director: 'পরিচালক' });

    const staff = [
      ['t1', 'মোঃ রফিকুল ইসলাম', 'সিনিয়র শিক্ষক', 'fixed', 12000, 0], ['t2', 'সাবিনা ইয়াসমিন', 'শিক্ষক', 'perClass', 0, 500],
      ['t3', 'আনিসুর রহমান', 'শিক্ষক', 'mixed', 5000, 200], ['t4', 'কামাল হোসেন', 'অফিস সহকারী', 'fixed', 8000, 0]
    ].map(([k, name, post, salaryType, fixedPay, rate]) => dm('demo_' + k, { name, post, salaryType, fixedPay, rate, role: 'teacher', phone: '0100000000' + k.slice(1), joinDate: daysAgo(400), status: 'active' }));
    const bt = [
      ['b1', 'নবম শ্রেণি - বিজ্ঞান', 'নবম', 1500, 'শুক্রবার', 'সকাল ১০:৪০টা - ০১:০০টা পর্যন্ত'],
      ['b2', 'দশম শ্রেণি - গণিত', 'দশম', 1800, 'শুক্রবার', 'বিকাল ০৪:০০টা - ০৬:০০টা পর্যন্ত'],
      ['b3', 'অষ্টম শ্রেণি - ইংরেজি', 'অষ্টম', 1200, 'বৃহস্পতিবার', 'সকাল ০৯:০০টা - ১২:০০টা পর্যন্ত']
    ];
    const SUBJ = ['বাংলা', 'ইংরেজি', 'গণিত', 'বিজ্ঞান'];
    const batches = bt.map(([k, name, className, monthlyFee, off, time]) => dm('demo_' + k, { name, className, status: 'active', routine: { from: daysAgo(30), time, note: '১। সময়মতো উপস্থিত থাকবে।\n২। প্রতিদিন খাতা ও কলম আনবে।', days: Object.fromEntries(DAYS_FULL.map((dn, di) => [dn, dn === off ? { off: true, cells: [] } : { cells: di % 3 === 1 ? ['পরীক্ষা'] : [SUBJ[di % 4], 'ক্লাস:- ' + SUBJ[(di + 1) % 4]] }])) } }));
    const studs = NAMES.map((name, i) => {
      const b = bt[i % 3]; const n = String(i + 1).padStart(2, '0');
      return { id: 'demo_s' + n, name, stdId: 'DEMO' + n, batchId: 'demo_' + b[0], roll: ({ 'নবম': 9, 'দশম': 10, 'অষ্টম': 8 }[b[2]]) * 100 + Math.floor(i / 3) + 1, guardianName: 'অভিভাবক ' + (i + 1), guardianPhone: '01000000' + String(101 + i), phone: '', grade: String({ 'নবম': 9, 'দশম': 10, 'অষ্টম': 8 }[b[2]]), school: 'ডেমো স্কুল', admissionDate: addM(monthNow(), -2) + '-05', monthlyFee: b[3], status: 'active', address: 'ঢাকা', prev: '' };
    });
    const sItems = studs.map(({ id, ...data }) => dm(id, data));
    saveMany('staff', staff, 'ডেমো'); saveMany('batches', batches, 'ডেমো'); saveMany('students', sItems, 'ডেমো');

    // হাজিরা: আজসহ গত ১০ দিন
    const att = [];
    for (let d = 0; d < 10; d++) { const date = daysAgo(d); studs.forEach(s => { const r = rnd(); att.push(dm(`${date}_${s.id}`, { date, studentId: s.id, batchId: s.batchId, status: r < .86 ? 'P' : r < .96 ? 'A' : 'L' })) }) }
    saveMany('attendance', att, 'ডেমো');

    // ফি: গত ২ মাস + চলতি মাস
    const led = [];
    studs.forEach((s, i) => {
      const fee = s.monthlyFee;
      [-2, -1, 0].forEach((k, j) => {
        const month = addM(m0, k), cdate = month + '-01';
        const r = rnd(), paidChance = k === 0 ? .5 : .85; if (r > paidChance) return;
        const day = k === 0 ? R(1, Math.max(1, todayDay)) : R(5, 20); const pdate = `${month}-${String(day).padStart(2, '0')}`;
        const amount = rnd() < .15 ? Math.round(fee / 2) : fee;
        led.push(dm(`demo_p_${i}_${j}`, { type: 'payment', studentId: s.id, head: 'মাসিক ফি', month, amount, discount: 0, method: ['ক্যাশ', 'বিকাশ', 'নগদ'][R(0, 2)], date: pdate, note: '', receiptNo: `DEMO-${String(i + 1).padStart(2, '0')}${j}`, by: 'ডেমো' }));
      });
    });
    saveMany('ledger', led, 'ডেমো');

    // খরচ
    const ex = [['বাড়িভাড়া', 15000, 'বাড়িওয়ালা', 0], ['ইউটিলিটি বিল', 2200, 'বিদ্যুৎ অফিস', 0], ['প্রিন্টিং ও স্টেশনারি', 1800, 'প্রেস', 0], ['মার্কেটিং', 3000, 'লিফলেট', 0], ['বাড়িভাড়া', 15000, 'বাড়িওয়ালা', -1], ['প্রিন্টিং ও স্টেশনারি', 1400, 'প্রেস', -1]];
    const exRows = ex.map(([category, amount, payee, k], i) => { const month = addM(m0, k); const day = k === 0 ? Math.max(1, Math.min(todayDay, 3 + i)) : 5 + i; return dm('demo_x' + i, { date: `${month}-${String(day).padStart(2, '0')}`, category, amount, payee, note: 'ডেমো খরচ', voucherNo: 'DV-0' + (i + 1) }) });
    saveMany('expenses', exRows, 'ডেমো');
    saveMany('incomes', [dm('demo_i1', { date: today(), category: 'পুরাতন সামগ্রী বিক্রয়', amount: 1500, payee: 'পুরাতন বেঞ্চ বিক্রি', note: '', receiptNo: 'I-DEMO1' }), dm('demo_i2', { date: daysAgo(1), category: 'বকেয়া আদায় (বাইরের)', amount: 3000, payee: 'আজিজ সাহেব', note: 'পুরাতন পাওনা', receiptNo: 'I-DEMO2' }), dm('demo_i3', { date: daysAgo(2), category: 'ঋণ গ্রহণ (লোন)', amount: 20000, payee: 'বন্ধু', note: 'ঋণ', loan: true, receiptNo: 'I-DEMO3' })], 'ডেমো');
    saveMany('holidays', [dm('demo_h1', { date: daysAgo(10), reason: 'ডেমো ছুটি' })], 'ডেমো');

    // পরীক্ষা, নম্বর, রেজাল্ট
    const subjects = [['বাংলা', 100], ['ইংরেজি', 100], ['গণিত', 100], ['বাংলাদেশ ও বিশ্বপরিচয়', 100], ['বিজ্ঞান', 100], ['ইসলাম ও নৈতিক শিক্ষা', 100], ['ড্রয়িং ও কম্পিউটার', 50]].map(([name, full]) => ({ name, full, pass: Math.ceil(full * .33) }));
    const e1 = { id: 'demo_e1', name: 'অ্যানুয়াল মডেল টেস্ট (ডেমো)', type: 'model', date: daysAgo(6), time: '10:00', batchId: 'demo_b1', invigilator: 'মোঃ রফিকুল ইসলাম', subjects, syllabus: 'সম্পূর্ণ সিলেবাস' };
    const e2 = { id: 'demo_e2', name: 'সাপ্তাহিক পরীক্ষা - গণিত (ডেমো)', type: 'weekly', date: daysAgo(1), time: '10:00', batchId: 'demo_b1', invigilator: 'সাবিনা ইয়াসমিন', subjects: [{ name: 'গণিত', full: 30, pass: 10 }], syllabus: '' };
    saveMany('exams', [e1, e2].map(({ id, ...d }) => dm(id, d)), 'ডেমো');
    const es = studs.filter(s => s.batchId === 'demo_b1');
    const mkFor = ex => es.map(s => { const sc = {}; ex.subjects.forEach(su => { if (rnd() > .03) sc[su.name] = Math.round(su.full * (rnd() < .06 ? .25 : .4 + rnd() * .58)) }); return { examId: ex.id, studentId: s.id, scores: sc } });
    const m1 = mkFor(e1), m2 = mkFor(e2);
    saveMany('marks', [...m1, ...m2].map(m => dm(`${m.examId}_${m.studentId}`, m)), 'ডেমো');
    const rows = calcResults(e1, es, m1);
    saveMany('results', rows.filter(r => r.entered).map(r => dm(`demo_e1_${r.s.id}`, { examId: e1.id, studentId: r.s.id, examName: e1.name, date: e1.date, scores: r.sc, total: r.tot, full: r.full, pct: +r.pct.toFixed(1), gpa: r.gpa, grade: r.grade, pos: r.pos, status: r.status })), 'ডেমো');

    // নোটিশ, স্টাফের কাজ ও হাজিরা
    saveMany('notices', [dm('demo_n1', { title: 'নতুন ব্যাচ শুরু (ডেমো)', body: 'আগামী সপ্তাহ থেকে নতুন ব্যাচের ক্লাস শুরু হবে।', audience: 'সবাই', date: t0 }), dm('demo_n2', { title: 'মডেল টেস্টের নির্দেশনা (ডেমো)', body: 'পরীক্ষার্থীরা অ্যাডমিট কার্ড সাথে আনবে।', audience: 'শিক্ষার্থী/অভিভাবক', date: daysAgo(1) })], 'ডেমো');
    const wr = []; for (let d = 0; d < Math.min(todayDay, 10); d++) { wr.push(dm(`demo_w_a${d}`, { staffId: 'demo_t2', date: daysAgo(d), classes: R(1, 2), note: 'গণিত' })) }
    saveMany('workRecords', wr, 'ডেমো');
    const sa = []; const rt = (h, mi) => String(h).padStart(2, '0') + ':' + String(mi + R(0, 9)).padStart(2, '0') + ':' + String(R(0, 59)).padStart(2, '0');
    for (let d = 0; d < Math.min(todayDay, 20); d++) { const dt = daysAgo(d), fr = new Date(dt + 'T00:00:00').getDay() === 5; ['demo_t1', 'demo_t2', 'demo_t3', 'demo_t4'].forEach(t => {
      if (fr || (t === 'demo_t3' && (d === 1 || d === 2)) || (t === 'demo_t2' && d === 4)) return;
      const times = t === 'demo_t1' ? [rt(8, 0), rt(11, 0), rt(14, 0), rt(16, 0), rt(18, 0), rt(20, 0)] : [rt(8, 0), rt(13, 0)]; if (d === 0 && t === 'demo_t2') times.pop();
      sa.push(dm(`${dt}_${t}`, { date: dt, staffId: t, status: 'P', times, inTime: times[0].slice(0, 5), outTime: times.length > 1 ? times[times.length - 1].slice(0, 5) : '' })) }) }
    saveMany('staffAtt', sa, 'ডেমো');
    saveMany('salaryPayments', [dm('demo_sp1', { staffId: 'demo_t1', month: m0, date: t0, amount: 6000, note: 'প্রথম কিস্তি', by: 'ডেমো' }), dm('demo_sp2', { staffId: 'demo_t1', month: m0, date: t0, amount: 3000, note: 'দ্বিতীয় কিস্তি', by: 'ডেমো' })], 'ডেমো');
    saveMany('leaves', [dm('demo_lv1', { staffId: 'demo_t2', staffName: 'সাবিনা ইয়াসমিন', from: daysAgo(-3), to: daysAgo(-2), reason: 'পারিবারিক কাজ', substitute: 'আনিসুর রহমান', status: 'pending', ts: new Date().toISOString() })], 'ডেমো');
    // ক্যাশবুক: শুরুর ব্যালেন্স ও গত কয়েক দিনের ক্লোজ (একটিতে ইচ্ছাকৃত পার্থক্য)
    { const fromD = daysAgo(40); const dayTot = d => { let inc = 0, out = 0, sal = 0; led.forEach(x => { if (x.data.type === 'payment' && x.data.date === d) inc += x.data.amount }); exRows.forEach(x => { if (x.data.date === d) out += x.data.amount }); if (d === t0) sal += 9000; return { inc, out, sal } };
      const rows = [dm('open', { from: fromD, opening: 20000 })]; let bal = 20000; const all = []; for (let k = 40; k >= 1; k--) { const d = daysAgo(k), t = dayTot(d); bal += t.inc - t.out - t.sal; all.push([d, t, bal]) }
      all.slice(-6, -1).forEach(([d, t, b], idx) => rows.push(dm('d_' + d, { date: d, system: b, inc: t.inc, out: t.out, sal: t.sal, counted: idx === 2 ? b - 150 : b, diff: idx === 2 ? -150 : 0, note: idx === 2 ? 'ডেমো: ১৫০ টাকা কম' : '', by: 'ডেমো', closedAt: new Date().toISOString() })));
      saveMany('cashbook', rows, 'ডেমো') }

    toast('ডেমো ডেটা তৈরি হচ্ছে… কয়েক সেকেন্ড অপেক্ষা করুন');
    // টেস্টের জন্য ডেমো লগইন (শিক্ষক, সিনিয়র শিক্ষক, ম্যানেজার, শিক্ষার্থী)
    const want = [['01000000001', 'মোঃ রফিকুল ইসলাম', 'teacher', { staffId: 'demo_t1' }], ['01000000002', 'সাবিনা ইয়াসমিন', 'teacher', { staffId: 'demo_t2' }], ['demoattendance', 'হাজিরা মোবাইল (ডেমো)', 'operator', {}], ['demomanager', 'ডেমো ম্যানেজার', 'manager', {}], ['demo01', studs[0].name, 'student', { studentId: 'demo_s01' }]];
    const creds = [];
    for (const [loginId, name, role, link] of want) for (let v = 1; v <= 6; v++) { try { creds.push(await window.__createLogin({ loginId, name, role, ver: v, demo: true, ...link })); break } catch (e) { if (!/আগে থেকেই/.test(e.message)) break } }
    if (creds.length) window.__showCreds(creds);
    setTimeout(() => go('dashboard'), 2500);
  };

  async function delQuery(q) {
    const snap = await q.get(); for (let i = 0; i < snap.docs.length; i += 400) { const b = db.batch(); snap.docs.slice(i, i + 400).forEach(d => b.delete(d.ref)); await b.commit() }
    return snap.size;
  }
  A.clearDemo = async () => {
    if (!has('admin')) return;
    if (!navigator.onLine) return toast('মুছতে ইন্টারনেট লাগবে', 1);
    if (!confirm('সব ডেমো ডেটা (এবং ডেমো শিক্ষার্থীদের নামে করা সব ফি/হাজিরা/নম্বর এন্ট্রি) মুছে যাবে। আপনার আসল ডেটা মুছবে না। চালিয়ে যাবেন?')) return;
    toast('মুছে ফেলা হচ্ছে…'); let n = 0;
    try {
      const ids = (await getAll('students', ['demo', '==', true])).map(s => s.id);
      for (const c of DEMO_COLLS) n += await delQuery(col(c).where('demo', '==', true));
      for (let i = 0; i < ids.length; i += 10) { const ch = ids.slice(i, i + 10); for (const c of ['ledger', 'attendance', 'marks', 'results']) n += await delQuery(col(c).where('studentId', 'in', ch)) }
      audit('ডেমো ডেটা মোছা', 'demo', '', n + 'টি');
      toast(bn(n) + 'টি ডেমো রেকর্ড মুছে গেছে'); setTimeout(() => go(S.page === 'settings' ? 'settings' : 'dashboard'), 800);
    } catch (e) { toast('মুছতে সমস্যা: ' + e.message, 1) }
  };

  /* ===== সব ডেটা মুছে নতুন শুরু (আসল ডেটা) ===== */
  A.wipeAll = () => {
    if (!has('admin') || S.role !== 'admin') return toast('শুধু এডমিন পারবেন', 1);
    modal('⚠ সব ডেটা মুছে নতুন শুরু', `<p style="color:#b42318"><b>এটি ফেরত আনা যাবে না।</b> শিক্ষার্থী, হাজিরা, ফি/লেজার, খরচ, বেতন, ক্যাশবুক, পরীক্ষা/নম্বর/ফলাফল, নোটিশ, ছুটি, স্টাফ-হাজিরা, ডেমো ডেটা — সব মুছে যাবে। আপনার প্রতিষ্ঠানের তথ্য (নাম, ঠিকানা, লোগো), সেটিংস এবং এডমিন/ম্যানেজার লগইন থাকবে।</p>
      <label class="f"><span><input type="checkbox" name="b" checked> ব্যাচ ও রুটিনও মুছুন</span></label>
      <label class="f"><span><input type="checkbox" name="s" checked> শিক্ষক/স্টাফ (ও তাদের লগইন) মুছুন</span></label>
      <p class="mut">নিশ্চিত করতে নিচে <b>মুছুন</b> লিখুন:</p>${F('', 'ok', '')}`,
      async d => {
        if ((d.ok || '').trim() !== 'মুছুন') throw new Error('"মুছুন" লিখুন');
        if (!navigator.onLine) throw new Error('মুছতে ইন্টারনেট লাগবে');
        setTimeout(() => runWipe(!!d.b, !!d.s), 50);
      }, { saveText: 'সব মুছে ফেলুন' });
  };
  async function runWipe(delBatches, delStaff) {
    toast('মুছে ফেলা হচ্ছে… অপেক্ষা করুন'); let n = 0;
    const failed = []; const wipeCol = async c => { try { n += await delQuery(col(c)) } catch (e) { failed.push(c) } };
    try {
      const cols = ['students', 'sp', 'attendance', 'ledger', 'expenses', 'incomes', 'holidays', 'payroll', 'salaryPayments', 'workRecords', 'staffAtt', 'leaves', 'exams', 'marks', 'results', 'notices', 'smsLog', 'cashbook'];
      if (delBatches) cols.push('batches');
      for (const c of cols) await wipeCol(c);
      /* লগইন: শিক্ষার্থী (ও ঐচ্ছিক স্টাফ) ইউজার মুছি; একই আইডি আবার বানাতে loginMap-এর ভার্সন এক ধাপ বাড়াই */
      const us = await getAll('users');
      for (const u of us) {
        const isStu = u.role === 'student', isStaffLogin = !['admin', 'manager', 'accountant', 'student'].includes(u.role);
        if (!(isStu || (delStaff && isStaffLogin))) continue;
        await col('users').doc(u.id).delete(); n++;
        if (u.loginId) await col('loginMap').doc(u.loginId).set({ v: (u.ver || 1) + 1 }); 
      }
      if (delStaff) {
        const st = await getAll('staff'); for (const s of st) { if (s.role === 'admin' || s.role === 'manager') continue; await col('staff').doc(s.id).delete(); n++ }
      }
      audit('সব ডেটা মুছে নতুন শুরু', 'system', '', n + 'টি রেকর্ড');
      if (failed.length) { toast('মুছতে পারেনি: ' + failed.join(', ') + ' — firestore.rules Publish করা আছে কি দেখুন। বাকি সব মুছে গেছে (' + bn(n) + 'টি)', 1); return }
      toast(bn(n) + 'টি রেকর্ড মুছে গেছে। নতুন করে শুরু করুন'); setTimeout(() => location.reload(), 1500);
    } catch (e) { toast('মুছতে সমস্যা: ' + e.message, 1) }
  }

  const demoPanel = () => `<div class="panel"><h3>🧪 ডেমো ডেটা (টেস্টের জন্য) <span class="pill g">সংস্করণ ${window.APP_VER}</span></h3><p class="mut">৩০ জন ডেমো শিক্ষার্থী (আইডি DEMO01 – DEMO30), ৩টি ব্যাচ (রুটিনসহ), স্টাফ, হাজিরা, ফি/বকেয়া, খরচ, ৭ বিষয়ের মডেল টেস্ট ও ফলাফল, বেতন কিস্তি, ছুটির আবেদন এবং ৪টি ডেমো লগইন তৈরি হবে: সিনিয়র শিক্ষক <b>01000000001</b>, শিক্ষক <b>01000000002</b>, রিসিপশন <b>01000000004</b>, ম্যানেজার <b>demomanager</b>, শিক্ষার্থী <b>demo01</b> (পাসওয়ার্ড তৈরির সময় একবার দেখাবে)। ডেমো অভিভাবকদের নম্বর সবই অকার্যকর, তাই টেস্টে কোনো আসল মানুষের কাছে SMS যাবে না। টেস্ট শেষে নিচের বাটনে সব মুছে ফেলুন।</p><button class="btn pri" data-act="seedDemo">ডেমো ডেটা তৈরি করুন</button> <button class="btn red" data-act="clearDemo">ডেমো ডেটা মুছুন</button></div>`;
  const _set = P.settings; P.settings = async () => { await _set(); main().insertAdjacentHTML('afterbegin', `<div class="panel"><b>সফটওয়্যার সংস্করণ:</b> ${window.APP_VER}</div>`); main().insertAdjacentHTML('beforeend', (S.role === 'admin' ? '<div class="panel" style="border-color:#f3b4ae"><h3>🗑 নতুন করে শুরু</h3><p class="mut">টেস্ট শেষে সব এন্ট্রি মুছে আসল ডেটা দিয়ে শুরু করতে।</p><button class="btn" style="color:#b42318" data-act="wipeAll">সব ডেটা মুছে নতুন শুরু</button></div>' : '')) };
  /* অফলাইনে ভর্তি হওয়া শিক্ষার্থীদের লগইন, ইন্টারনেট থাকলে এডমিন/ম্যানেজার ড্যাশবোর্ড খুললেই নিজে থেকে তৈরি হয় (পাসওয়ার্ড = অভিভাবকের মোবাইল) */
  async function autoFillLogins() {
    if (!has('admin') || window.__autoLg || !navigator.onLine || !window.__createLogin) return; window.__autoLg = 1;
    try {
      const have = new Set((await getAll('users')).filter(u => u.role === 'student').map(u => u.studentId));
      const miss = S.students.filter(s => s.status !== 'inactive' && /^\d{6}$/.test(String(s.stdId || '')) && !have.has(s.id));
      let ok = 0; for (const s of miss.slice(0, 60)) { try { await window.__createLogin({ loginId: String(s.stdId), name: s.name, role: 'student', studentId: s.id }); ok++ } catch (e) { } }
      if (ok) toast(bn(ok) + ' জন শিক্ষার্থীর লগইন তৈরি হয়েছে (পাসওয়ার্ড = অভিভাবকের মোবাইল নম্বর)');
    } catch (e) { console.warn('autoFillLogins', e) }
  }
  const _dash = P.dashboard;
  P.dashboard = async () => { if (S.role === 'operator') return go('attendance'); await _dash(); autoFillLogins(); if (has('admin') && !S.students.length) main().insertAdjacentHTML('afterbegin', '<div class="panel" style="border-color:#7ee0b2">👋 এখনো কোনো তথ্য নেই। সফটওয়্যার ঘুরে দেখতে ডেমো ডেটা তৈরি করতে পারেন। <button class="btn pri sm" data-act="seedDemo">ডেমো ডেটা তৈরি করুন</button></div>') };


  /* ================= রোল অনুমতি (শিক্ষক / শিক্ষার্থী) ================= */
  const PERM_DEF = {
    teacher: [['students', 'শিক্ষার্থীর তালিকা ও প্রোফাইল দেখা'], ['batches', 'ব্যাচ ও রুটিন দেখা'], ['attendance', 'হাজিরা নেওয়া ও রিপোর্ট দেখা'], ['exams', 'পরীক্ষা তৈরি/এডিট ও অ্যাডমিট কার্ড ছাপা'], ['marks', 'নম্বর এন্ট্রি করা'], ['results', 'রেজাল্ট দেখা, কার্ড ছাপা ও প্রকাশ করা']],
    student: [['me_attendance', 'নিজের উপস্থিতি দেখা'], ['me_results', 'নিজের ফলাফল দেখা'], ['me_fees', 'নিজের ফি ও বকেয়া দেখা'], ['me_notices', 'নোটিশ দেখা'], ['me_routine', 'নিজের ব্যাচের রুটিন দেখা']]
  };
  const br = r => r === 'senior_teacher' ? 'teacher' : r;
  const DEF_ON = { teacher: ['students', 'batches', 'exams', 'marks', 'results'], student: ['me_attendance', 'me_results', 'me_fees', 'me_notices', 'me_routine'] };
  const permList = role => DEF_ON[role] || [];
  window.permOK = k => S.role === 'operator' ? ['attendance'].includes(k) : ['teacher', 'senior_teacher', 'student'].includes(S.role) ? permList(br(S.role)).includes(k) : true;
  const PAGE_PERM = { dashboard: 'dashboard', students: 'students', student: 'students', batches: 'batches', attendance: 'attendance', exams: 'exams', marks: 'marks', results: 'results' };
  const STU_PAGES = { myroutine: 'me_routine', myatt: 'me_attendance', myres: 'me_results', myfee: 'me_fees' };
  window.pageAllowed = p => {
    if (S.role === 'operator') return ['attendance', 'staffatt', 'notices'].includes(p);
    if (S.role === 'staff') return ['dashboard', 'notices', 'leaves', 'batches'].includes(p);
    if (isTeacherRole()) return p === 'dashboard' || p === 'notices' || p === 'leaves' || (p !== 'student' && (!PAGE_PERM[p] || permOK(PAGE_PERM[p])));
    if (S.role === 'student') return p === 'me' || (p === 'notices' && permOK('me_notices')) || (STU_PAGES[p] && permOK(STU_PAGES[p]));
    return true;
  };
  window.btName = b => { const n = staffName(b.teacherId); return n !== '-' ? n : (b.teacherName || '-') };

  const _go = go;
  go = function (p, a) {
    if (!S.role || pageAllowed(p)) return _go(p, a);
    if (p === 'dashboard' || p === 'me') { const f = $('#side a'); if (f) return _go(f.dataset.go); main().innerHTML = '<div class="panel">আপনাকে কোনো পেজ দেখার অনুমতি দেওয়া হয়নি। অ্যাডমিনের সাথে যোগাযোগ করুন।</div>'; return }
    toast('এই পেজে আপনার অনুমতি নেই', 1);
  };
  const _bm = buildMenu;
  buildMenu = function () { _bm(); if (S.role) $$('#side a').forEach(a => { if (!pageAllowed(a.dataset.go)) a.remove() }) };
  const _nt = P.notices;
  P.notices = async () => { await _nt(); if (isTeacherRole()) $$('[data-act=newNotice]').forEach(b => b.remove()) };

  const _us = P.users;
  P.users = async () => { await (window.__usersBase || _us)() };

})();
