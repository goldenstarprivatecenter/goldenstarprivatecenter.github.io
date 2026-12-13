'use strict';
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
     <div class="idb" style="padding:4px 6px">${s.photo ? `<img src="${s.photo}" style="width:20mm;height:24mm">` : '<div style="width:20mm;height:24mm;border:1px solid #999"></div>'}<div><b style="font-size:13px">${esc(s.name)}</b><br>আইডি: ${bn(s.stdId)}<br>ব্যাচ: ${esc(batchName(s.batchId))} · রোল: ${bn(s.roll || '')}<br>অভিভাবক: ${bn(s.guardianPhone || '')}</div></div>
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
  const DEMO_COLLS = ['students', 'batches', 'staff', 'attendance', 'ledger', 'expenses', 'exams', 'marks', 'results', 'notices', 'workRecords', 'staffAtt', 'payroll'];

  A.seedDemo = async () => {
    if (!has('admin')) return;
    if (!navigator.onLine) return toast('ডেমো ডেটা তৈরিতে ইন্টারনেট লাগবে', 1);
    if (S.students.some(s => s.demo)) return toast('ডেমো ডেটা আগে থেকেই আছে। আগে মুছে আবার তৈরি করুন', 1);
    if (!confirm('৩০ জন ডেমো শিক্ষার্থী, ৩টি ব্যাচ, ৪ জন স্টাফ, হাজিরা, ফি, খরচ ও পরীক্ষার নমুনা তথ্য তৈরি হবে। পরে এক ক্লিকে মুছে ফেলা যাবে। চালিয়ে যাবেন?')) return;
    const rnd = mb(20260101), R = (a, b) => a + Math.floor(rnd() * (b - a + 1));
    const dm = (id, data) => ({ id, data: { ...data, demo: true } });
    const m0 = monthNow(), t0 = today(), todayDay = +t0.slice(8);
    if (!S.settings.name) save('settings', 'main', { name: 'ডেমো কোচিং সেন্টার', address: 'ঢাকা', phone: '01000000000', director: 'পরিচালক' });

    const staff = [
      ['t1', 'মোঃ রফিকুল ইসলাম', 'সিনিয়র শিক্ষক', 'বিজ্ঞান', 'fixed', 12000], ['t2', 'সাবিনা ইয়াসমিন', 'শিক্ষক', 'গণিত', 'perClass', 500],
      ['t3', 'আনিসুর রহমান', 'শিক্ষক', 'ইংরেজি', 'revenue', 20], ['t4', 'কামাল হোসেন', 'অফিস সহকারী', 'অফিস', 'fixed', 8000]
    ].map(([k, name, post, subject, salaryType, rate]) => dm('demo_' + k, { name, post, subject, salaryType, rate, phone: '01000000' + R(100, 999), joinDate: daysAgo(400), status: 'active' }));
    const bt = [
      ['b1', 'নবম শ্রেণি - বিজ্ঞান', 'নবম', 'বিজ্ঞান', 't1', 'রুম ১', ['শনি', 'সোম', 'বুধ'], '16:00', '17:30', 1500],
      ['b2', 'দশম শ্রেণি - গণিত', 'দশম', 'গণিত', 't2', 'রুম ২', ['রবি', 'মঙ্গল', 'বৃহঃ'], '17:00', '18:30', 1800],
      ['b3', 'অষ্টম শ্রেণি - ইংরেজি', 'অষ্টম', 'ইংরেজি', 't3', 'রুম ১', ['শনি', 'মঙ্গল'], '15:00', '16:00', 1200]
    ];
    const batches = bt.map(([k, name, className, subject, tk, room, days, startTime, endTime, monthlyFee]) => dm('demo_' + k, { name, className, subject, teacherId: 'demo_' + tk, teacherName: staff.find(x => x.id === 'demo_' + tk).data.name, room, days, startTime, endTime, monthlyFee, status: 'active' }));
    const studs = NAMES.map((name, i) => {
      const b = bt[i % 3]; const n = String(i + 1).padStart(2, '0');
      return { id: 'demo_s' + n, name, stdId: 'DEMO' + n, batchId: 'demo_' + b[0], roll: Math.floor(i / 3) + 1, guardianName: 'অভিভাবক ' + (i + 1), guardianPhone: '01000000' + String(101 + i), phone: '', grade: b[2], school: 'ডেমো স্কুল', admissionDate: daysAgo(120 + i), monthlyFee: b[9], discount: i % 7 === 0 ? 200 : 0, status: 'active', address: 'ঢাকা', prev: '' };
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
      const fee = s.monthlyFee - s.discount;
      [-2, -1, 0].forEach((k, j) => {
        const month = addM(m0, k), cdate = month + '-01';
        led.push(dm(`demo_c_${i}_${j}`, { type: 'charge', studentId: s.id, head: 'মাসিক ফি', month, amount: fee, date: cdate, auto: true }));
        const r = rnd(), paidChance = k === 0 ? .5 : .85; if (r > paidChance) return;
        const day = k === 0 ? R(1, Math.max(1, todayDay)) : R(5, 20); const pdate = `${month}-${String(day).padStart(2, '0')}`;
        const amount = rnd() < .15 ? Math.round(fee / 2) : fee;
        led.push(dm(`demo_p_${i}_${j}`, { type: 'payment', studentId: s.id, head: 'মাসিক ফি', month, amount, discount: 0, method: ['ক্যাশ', 'বিকাশ', 'নগদ'][R(0, 2)], date: pdate, note: '', receiptNo: `DEMO-${String(i + 1).padStart(2, '0')}${j}`, by: 'ডেমো' }));
      });
    });
    saveMany('ledger', led, 'ডেমো');

    // খরচ
    const ex = [['বাড়িভাড়া', 15000, 'বাড়িওয়ালা', 0], ['ইউটিলিটি বিল', 2200, 'বিদ্যুৎ অফিস', 0], ['প্রিন্টিং ও স্টেশনারি', 1800, 'প্রেস', 0], ['মার্কেটিং', 3000, 'লিফলেট', 0], ['বাড়িভাড়া', 15000, 'বাড়িওয়ালা', -1], ['প্রিন্টিং ও স্টেশনারি', 1400, 'প্রেস', -1]];
    saveMany('expenses', ex.map(([category, amount, payee, k], i) => { const month = addM(m0, k); const day = k === 0 ? Math.max(1, Math.min(todayDay, 3 + i)) : 5 + i; return dm('demo_x' + i, { date: `${month}-${String(day).padStart(2, '0')}`, category, amount, payee, note: 'ডেমো খরচ', voucherNo: 'DV-0' + (i + 1) }) }), 'ডেমো');

    // পরীক্ষা, নম্বর, রেজাল্ট
    const subjects = [{ name: 'বাংলা', full: 100, pass: 33 }, { name: 'ইংরেজি', full: 100, pass: 33 }, { name: 'গণিত', full: 100, pass: 33 }];
    const e1 = { id: 'demo_e1', name: 'মাসিক পরীক্ষা (ডেমো)', type: 'monthly', date: daysAgo(6), time: '16:00', batchId: '', subjects, syllabus: 'প্রথম তিন অধ্যায়' };
    const e2 = { id: 'demo_e2', name: 'মডেল টেস্ট (ডেমো)', type: 'model', date: daysAgo(-7), time: '10:00', batchId: '', subjects, syllabus: 'সম্পূর্ণ সিলেবাস' };
    saveMany('exams', [e1, e2].map(({ id, ...d }) => dm(id, d)), 'ডেমো');
    const marks = studs.map(s => { const sc = {}; subjects.forEach(su => sc[su.name] = rnd() < .05 ? R(15, 32) : R(40, 98)); return { examId: 'demo_e1', studentId: s.id, scores: sc } });
    saveMany('marks', marks.map(m => dm(`demo_e1_${m.studentId}`, m)), 'ডেমো');
    const rows = calcResults(e1, studs, marks);
    saveMany('results', rows.map(r => dm(`demo_e1_${r.s.id}`, { examId: e1.id, studentId: r.s.id, examName: e1.name, date: e1.date, scores: r.sc, total: r.tot, full: r.full, pct: +r.pct.toFixed(1), gpa: r.gpa, grade: r.grade, pos: r.pos, status: r.status })), 'ডেমো');

    // নোটিশ, স্টাফের কাজ ও হাজিরা
    saveMany('notices', [dm('demo_n1', { title: 'নতুন ব্যাচ শুরু (ডেমো)', body: 'আগামী সপ্তাহ থেকে নতুন ব্যাচের ক্লাস শুরু হবে।', audience: 'সবাই', date: t0 }), dm('demo_n2', { title: 'মডেল টেস্টের নির্দেশনা (ডেমো)', body: 'পরীক্ষার্থীরা অ্যাডমিট কার্ড সাথে আনবে।', audience: 'শিক্ষার্থী/অভিভাবক', date: daysAgo(1) })], 'ডেমো');
    const wr = []; for (let d = 0; d < Math.min(todayDay, 10); d++) { wr.push(dm(`demo_w_a${d}`, { staffId: 'demo_t2', date: daysAgo(d), classes: R(1, 2), note: 'গণিত' })) }
    saveMany('workRecords', wr, 'ডেমো');
    const sa = []; for (let d = 0; d < 5; d++) ['demo_t1', 'demo_t2', 'demo_t3', 'demo_t4'].forEach(t => sa.push(dm(`${daysAgo(d)}_${t}`, { date: daysAgo(d), staffId: t, status: rnd() < .9 ? 'P' : 'A' })));
    saveMany('staffAtt', sa, 'ডেমো');

    toast('ডেমো ডেটা তৈরি হচ্ছে… কয়েক সেকেন্ড অপেক্ষা করুন');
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

  const demoPanel = () => `<div class="panel"><h3>🧪 ডেমো ডেটা (টেস্টের জন্য)</h3><p class="mut">৩০ জন ডেমো শিক্ষার্থী (আইডি DEMO01 – DEMO30, বারকোডসহ আইডি কার্ড প্রিন্ট করা যাবে), ৩টি ব্যাচ, স্টাফ, ১০ দিনের হাজিরা, ৩ মাসের ফি/বকেয়া, খরচ ও পরীক্ষার ফলাফল তৈরি হবে। ডেমো অভিভাবকদের নম্বর সবই অকার্যকর, তাই টেস্টে কোনো আসল মানুষের কাছে SMS যাবে না। টেস্ট শেষে নিচের বাটনে সব মুছে ফেলুন।</p><button class="btn pri" data-act="seedDemo">ডেমো ডেটা তৈরি করুন</button> <button class="btn red" data-act="clearDemo">ডেমো ডেটা মুছুন</button></div>`;
  const _set = P.settings; P.settings = async () => { await _set(); main().insertAdjacentHTML('beforeend', demoPanel()) };
  const _dash = P.dashboard;
  P.dashboard = async () => { await _dash(); if (has('admin') && !S.students.length) main().insertAdjacentHTML('afterbegin', '<div class="panel" style="border-color:#7ee0b2">👋 এখনো কোনো তথ্য নেই। সফটওয়্যার ঘুরে দেখতে ডেমো ডেটা তৈরি করতে পারেন। <button class="btn pri sm" data-act="seedDemo">ডেমো ডেটা তৈরি করুন</button></div>') };


  /* ================= রোল অনুমতি (শিক্ষক / শিক্ষার্থী) ================= */
  const PERM_DEF = {
    teacher: [['dashboard', 'ড্যাশবোর্ড দেখা'], ['students', 'শিক্ষার্থীর তালিকা ও প্রোফাইল দেখা'], ['batches', 'ব্যাচ ও রুটিন দেখা'], ['attendance', 'হাজিরা নেওয়া ও রিপোর্ট দেখা'], ['exams', 'পরীক্ষা তৈরি/এডিট ও অ্যাডমিট কার্ড ছাপা'], ['marks', 'নম্বর এন্ট্রি করা'], ['results', 'রেজাল্ট দেখা, কার্ড ছাপা ও প্রকাশ করা'], ['notices_post', 'নোটিশ বোর্ডে নোটিশ দেওয়া']],
    student: [['me_attendance', 'নিজের উপস্থিতি দেখা'], ['me_results', 'নিজের ফলাফল দেখা'], ['me_fees', 'নিজের ফি ও বকেয়া দেখা'], ['me_notices', 'নোটিশ দেখা']]
  };
  const permList = role => { const p = (S.perms || {})[role]; return Array.isArray(p) ? p : PERM_DEF[role].map(x => x[0]) };
  window.permOK = k => ['teacher', 'student'].includes(S.role) ? permList(S.role).includes(k) : true;
  const PAGE_PERM = { dashboard: 'dashboard', students: 'students', student: 'students', batches: 'batches', attendance: 'attendance', exams: 'exams', marks: 'marks', results: 'results' };
  window.pageAllowed = p => {
    if (S.role === 'teacher') return p === 'notices' || !PAGE_PERM[p] || permOK(PAGE_PERM[p]);
    if (S.role === 'student') return p === 'me' || (p === 'notices' && permOK('me_notices'));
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
  P.notices = async () => { await _nt(); if (S.role === 'teacher' && !permOK('notices_post')) $$('[data-act=newNotice]').forEach(b => b.remove()) };

  const permPanel = () => `<div class="panel"><h3>🔐 শিক্ষক ও শিক্ষার্থী/অভিভাবক কী কী করতে পারবে</h3><p class="mut">টিক দেওয়া কাজগুলো ঐ রোলের সবাই করতে পারবে। অ্যাডমিন, অ্যাকাউন্ট্যান্ট ও রিসিপশনের অনুমতি নির্দিষ্ট। সেভ করলে সঙ্গে সঙ্গে কার্যকর হয়।</p><form id="pf">${[['teacher', 'শিক্ষক'], ['student', 'শিক্ষার্থী / অভিভাবক']].map(([r, l]) => `<h4 style="margin:12px 0 4px">${l}</h4>${PERM_DEF[r].map(([k, t]) => `<label style="display:block;padding:4px 0"><input type="checkbox" name="${r}" value="${k}" ${permList(r).includes(k) ? 'checked' : ''}> ${t}</label>`).join('')}`).join('')}<div class="acts"><button class="btn pri">অনুমতি সেভ করুন</button></div></form></div>`;
  const _us = P.users;
  P.users = async () => { await _us(); main().insertAdjacentHTML('beforeend', permPanel()); $('#pf').onsubmit = e => { e.preventDefault(); const f = new FormData(e.target); save('settings', 'perms', { teacher: f.getAll('teacher'), student: f.getAll('student') }); toast('অনুমতি সেভ হয়েছে') } };

  boot();
})();
