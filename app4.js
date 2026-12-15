'use strict';
(window.__parts = window.__parts || []).push('app4.js');
/* app4.js: রোল, অটো লগইন, পাসওয়ার্ড, স্টাফ, হাজিরা (ইন/আউট), ছুটি, বেতন (কিস্তি), শিক্ষক ড্যাশবোর্ড */
(() => {
  Object.assign(ROLES, { admin: 'অ্যাডমিন', manager: 'ম্যানেজার', teacher: 'স্টাফ', senior_teacher: 'স্টাফ', operator: 'হাজিরা মোবাইল', staff: 'স্টাফ', accountant: 'ম্যানেজার', student: 'শিক্ষার্থী/অভিভাবক' });
  delete SAL.revenue; SAL.fixed = 'ফিক্সড বেতন'; SAL.perClass = 'ক্লাসভিত্তিক (প্রতি ক্লাস)'; SAL.mixed = 'ফিক্সড + ক্লাসভিত্তিক';
  document.head.insertAdjacentHTML('beforeend', '<style>.rt{border-collapse:collapse;width:100%}.rt td{border:1px solid #333;padding:8px 6px;text-align:center;white-space:normal;font-size:15px}.rt tr td:first-child{width:12%}#sat1 th,#sat1 td{white-space:nowrap}.tcell{display:flex;align-items:center;gap:6px;min-width:190px}.tcell input{width:125px!important;min-width:0;flex:none;padding:6px 8px}.tcell .btn{flex:none}</style>');

  /* ---- মেনু ও রোল ---- */
  MENU.forEach(m => { if (m[3].includes('admin') && !['users', 'audit', 'settings'].includes(m[0])) m[3].push('manager'); if (m[3].includes('teacher')) m[3].push('senior_teacher') });
  MENU.splice(MENU.findIndex(m => m[0] === 'exams'), 0, ['leaves', '📝', 'ছুটির আবেদন', ['admin', 'manager', 'accountant', 'operator', 'teacher', 'senior_teacher']]);
  const monthAdd = (m, k) => { const [y, mo] = m.split('-').map(Number); const d = new Date(y, mo - 1 + k, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` };
  const hhmm = () => new Date().toTimeString().slice(0, 5);
  const toMin = t => { if (!t) return null; const [h, m] = t.split(':').map(Number); return h * 60 + m };
  /* শিফট হিসাব: শিফট "08:00-11:00" লাইন; দিনের punches [{i,o}] */
  /* সাপ্তাহিক শিডিউল: প্রতি লাইন "[দিন,দিন] HH:MM-HH:MM"; দিন না লিখলে শুক্র ছাড়া প্রতিদিন। */
  const DAYN = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহস্পতি', 'শুক্র', 'শনি'];
  const parseLine = x => { const m = String(x).match(/(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/); if (!m) return null; const a = toMin(m[1]), b = toMin(m[2]); if (a == null || b == null || b <= a) return null; const dt = String(x).slice(0, m.index).split(/[\s,،]+/).filter(Boolean); const days = new Set(); dt.forEach(k => { const i = DAYN.findIndex(n => k.length >= 2 && n.startsWith(k)); if (i >= 0) days.add(i) }); return { days: days.size ? days : null, a, b } };
  window.parseShiftLine = parseLine;
  const shiftsOf = s => (s.shifts || []).map(parseLine).filter(Boolean);
  const shiftsFor = (s, d) => { const dow = d ? new Date(d + 'T00:00:00').getDay() : -1; return shiftsOf(s).filter(r => r.days ? r.days.has(dow) : dow !== 5).map(r => [r.a, r.b]) };
  window.shiftsFor = shiftsFor;
  const monthSched = (s, m) => { let tot = 0; const n = new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate(); for (let d = 1; d <= n; d++) tot += shiftsFor(s, m + '-' + String(d).padStart(2, '0')).reduce((x, r) => x + r[1] - r[0], 0); return tot };
  const punchesOf = a => (a.punches && a.punches.length ? a.punches : (a.inTime && a.outTime ? [{ i: a.inTime, o: a.outTime }] : [])).map(p => [toMin(p.i), toMin(p.o)]).filter(p => p[0] != null && p[1] != null && p[1] > p[0]);
  const GRACE = 5, isFri = d => !!d && new Date(d + 'T00:00:00').getDay() === 5;
  window.isFri = isFri;
  /* যে দিন শিডিউলে নেই (শুক্র বা ওই শিক্ষকের অফ-ডে) সেদিন কাজ করলে পুরো সময় ওভারটাইম। শিডিউলের দিনে প্রতি শিফটে ৫ মিনিট পর্যন্ত দেরি ছাড়; ৫ মিনিটের বেশি হলে পুরোটাই কর্তন */
  window.shiftDay = (s, a) => { if (!shiftsOf(s).length || a.status !== 'P') return null; const sh = shiftsFor(s, a.date), pu = punchesOf(a); const sched = sh.reduce((x, r) => x + r[1] - r[0], 0);
    if (!sh.length) return { sched: 0, deficit: 0, extra: pu.reduce((x, p) => x + p[1] - p[0], 0) };
    if (!pu.length) return { sched, deficit: 0, extra: 0, none: true };
    let cov = 0, def = 0; sh.forEach(r => { let c = 0; pu.forEach(p => c += Math.max(0, Math.min(r[1], p[1]) - Math.max(r[0], p[0]))); cov += c; const d = r[1] - r[0] - c; def += d > GRACE ? d : 0 });
    const tot = pu.reduce((x, p) => x + p[1] - p[0], 0); return { sched, deficit: def, extra: Math.max(0, tot - cov) } };
  const hhmm2 = n => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
  const hoursOf = (a, b) => { const x = toMin(a), y = toMin(b); return x == null || y == null || y < x ? '' : ((y - x) / 60).toFixed(1) };

  /* ---- লগইন তৈরি ---- */
  const lid = x => String(x || '').trim().toLowerCase().replace(/\s+/g, '');
  const loginEmail = (id, v) => id.includes('@') ? id : (v > 1 ? `${id}.v${v}@coaching.local` : `${id}@coaching.local`);
  const loginOf = u => u.loginId || String(u.email || '').replace('@coaching.local', '').replace(/\.v\d+$/, '');
  const defaultPw = () => { const p = String((S.sms || {}).defaultPassword || '').trim(); return p.length >= 6 ? p : String(Math.floor(100000 + Math.random() * 900000)) };
  const phonePw = st => { for (const v of [st.guardianPhone, st.phone]) { const p = String(v || '').replace(/\D/g, ''); if (p.length >= 6) return p } return '' };
  async function createLogin({ loginId, name, role, studentId = '', staffId = '', ver = 1, active = true, demo = false, pw = '' }) {
    if (!navigator.onLine) throw new Error('লগইন তৈরিতে ইন্টারনেট লাগবে');
    if (ver === 1) { try { const mm = await col('loginMap').doc(loginId).get(); if (mm.exists) ver = mm.data().v || 1 } catch (e) {} }
    /* শিক্ষার্থীর পাসওয়ার্ড = অভিভাবকের (না থাকলে নিজের) মোবাইল নম্বর; প্রথম লগইনে বদলাতে হয় */
    if (!pw && role === 'student' && studentId) { const st = (S.students || []).find(x => x.id === studentId); if (st) pw = phonePw(st) }
    const password = pw || defaultPw(), email = loginEmail(loginId, ver);
    const app2 = firebase.initializeApp(cfg, 'sec' + Date.now() + Math.floor(Math.random() * 1000)); let uid;
    try { const c = await app2.auth().createUserWithEmailAndPassword(email, password); uid = c.user.uid; await app2.auth().signOut() }
    catch (e) { throw new Error(e.code === 'auth/email-already-in-use' ? `আইডি "${loginId}" আগে থেকেই আছে` : e.message) }
    finally { try { app2.delete() } catch (e) {} }
    await col('users').doc(uid).set({ name, email, loginId, role, studentId, staffId, active, mustChange: true, ver, ...(demo ? { demo: true } : {}) });
    if (ver > 1) await col('loginMap').doc(loginId).set({ v: ver, ...(demo ? { demo: true } : {}) });
    audit('লগইন তৈরি', 'users', uid, loginId + ' · ' + role);
    return { uid, loginId, password, name, role };
  }
  window.__createLogin = createLogin;
  function showCreds(list) {
    S._creds = list;
    modal('লগইন তথ্য', `<p class="mut">এই আইডি-পাসওয়ার্ড দিয়ে লগইন করতে হবে। প্রথমবার লগইনে নিজের পছন্দের পাসওয়ার্ড দিতে হবে। এই পেজ বন্ধ করলে পাসওয়ার্ড আর দেখা যাবে না, তাই এখনই লিখে বা প্রিন্ট করে নিন।</p>${TB('crt', ['নাম', 'রোল', 'লগইন আইডি', 'পাসওয়ার্ড'], list.map(c => [esc(c.name), ROLES[c.role] || c.role, `<b>${esc(c.loginId)}</b>`, `<b>${esc(c.password)}</b>`]))}<div class="acts"><button type="button" class="btn" data-act="printCreds">🖨 প্রিন্ট</button><button type="button" class="btn pri" data-x>ঠিক আছে</button></div>`, null, { wide: true });
  }
  window.__showCreds = showCreds;
  A.printCreds = () => printHtml(centerHead('লগইন তথ্য') + (S._creds || []).map(c => `<div class="slip"><b>${esc(c.name)}</b> (${ROLES[c.role] || c.role})<br>লিংক: ${esc(location.origin + location.pathname)}<br>লগইন আইডি: <b>${esc(c.loginId)}</b> &nbsp; পাসওয়ার্ড: <b>${esc(c.password)}</b><br><span style="font-size:12px">প্রথমবার লগইনে নতুন পাসওয়ার্ড দিতে হবে।</span></div>`).join(''));

  /* ---- শিক্ষার্থী: শিক্ষক-ভিউ (sp) + অটো লগইন ---- */
  const SP_KEYS = ['name', 'stdId', 'batchId', 'roll', 'status', 'demo'];
  const mirrorSp = (id, data) => { const o = {}; SP_KEYS.forEach(k => { if (data[k] !== undefined) o[k] = data[k] }); if (Object.keys(o).length) col('sp').doc(id).set(o, { merge: true }).catch(() => {}) };
  const _save = save, _saveMany = saveMany, _remove = remove;
  save = function (c, id, data) { const rid = _save(c, id, data); if (c === 'students') { mirrorSp(rid, data); if (!id && data.stdId) autoStudentLogin(rid, data) } return rid };
  saveMany = function (c, items, label) { _saveMany(c, items, label); if (c === 'students') items.forEach(it => it.id && mirrorSp(it.id, it.data)) };
  remove = function (c, id, msg) { const ok = _remove(c, id, msg); if (ok && c === 'students') { col('sp').doc(id).delete().catch(() => {}); col('users').where('studentId', '==', id).get().then(s => s.docs.forEach(d => d.ref.delete())).catch(() => {}) } return ok };
  async function autoStudentLogin(id, data) {
    if (!navigator.onLine) return toast('অফলাইন: লগইন পরে "ইউজার ও রোল" পেজ থেকে তৈরি করুন');
    try { showCreds([await createLogin({ loginId: lid(data.stdId), name: data.name, role: 'student', studentId: id, pw: phonePw(data) })]) } catch (e) { toast('শিক্ষার্থীর লগইন তৈরি হয়নি: ' + e.message, 1) }
  }

  /* ---- পাসওয়ার্ড পরিবর্তন ---- */
  function pwModal(force) {
    const old = $('#pwov'); if (old) old.remove();
    const ov = document.createElement('div'); ov.className = 'ov'; ov.id = 'pwov';
    ov.innerHTML = `<div class="dlg"><div class="dh"><b>${force ? 'নতুন পাসওয়ার্ড দিন (প্রথমবার)' : 'পাসওয়ার্ড পরিবর্তন'}</b>${force ? '' : '<button type="button" class="x" data-c>✕</button>'}</div><form class="db"><p class="mut">${force ? 'নিরাপত্তার জন্য এখন নিজের পছন্দের একটি পাসওয়ার্ড দিন।' : ''}</p>${F('নতুন পাসওয়ার্ড (কমপক্ষে ৬)', 'p1', '', 'password', 'required minlength="6"')}${F('আবার লিখুন', 'p2', '', 'password', 'required minlength="6"')}<div class="acts"><button class="btn pri">সেভ করুন</button></div></form></div>`;
    document.body.appendChild(ov); const c = $('[data-c]', ov); if (c) c.onclick = () => ov.remove();
    $('form', ov).onsubmit = async e => {
      e.preventDefault(); const d = fd(e.target); if (d.p1 !== d.p2) return toast('দুটি পাসওয়ার্ড মিলছে না', 1);
      try { await auth.currentUser.updatePassword(d.p1); await col('users').doc(S.user.uid).update({ mustChange: false }); S.user.mustChange = false; ov.remove(); toast('পাসওয়ার্ড পরিবর্তন হয়েছে') }
      catch (er) { toast(er.code === 'auth/requires-recent-login' ? 'নিরাপত্তার জন্য লগআউট করে আবার লগইন করে চেষ্টা করুন' : er.message, 1) }
    };
  }
  $('#logout').insertAdjacentHTML('beforebegin', '<button class="btn sm" id="pwBtn" title="পাসওয়ার্ড পরিবর্তন">🔑</button>'); $('#pwBtn').onclick = () => pwModal(false);

  const _sa = startApp;
  startApp = function (prof) {
    _sa(prof);
    if (prof.mustChange) pwModal(true);
    col('users').doc(prof.uid).onSnapshot(s => {
      if (!s.exists) return; const u = s.data();
      if (u.active === false) { auth.signOut().then(() => location.reload()); return }
      if (u.role !== S.role) { toast('আপনার রোল পরিবর্তন হয়েছে, নতুন অ্যাক্সেস লোড হচ্ছে…'); setTimeout(() => location.reload(), 900) }
      S.user = { ...S.user, ...u, uid: prof.uid };
    }, () => {});
    setTimeout(() => { if (S.role === 'admin' && S.students.length && !(S.settings || {}).spSynced) { S.students.forEach(s => mirrorSp(s.id, s)); save('settings', 'main', { spSynced: 1 }) } }, 5000);
  };

  /* ---- ইউজার ও রোল পেজ ---- */
  window.__usersBase = async () => {
    const u = await getAll('users'); S._us = u;
    main().innerHTML = `<div class="bar"><button class="btn pri" data-act="newUser">+ এডমিন / ম্যানেজার ইউজার</button><button class="btn" data-act="newAttDev">📱 হাজিরা মোবাইল ইউজার</button></div><p class="mut">শিক্ষার্থী ও শিক্ষক/স্টাফ যোগ করলে তার লগইন নিজে থেকেই তৈরি হয়। শিক্ষার্থীর আইডি = লগইন আইডি। শিক্ষক/স্টাফের মোবাইল নম্বর = লগইন আইডি।</p>` +
      TBAR('ut', 'ইউজার তালিকা') + TB('ut', ['নাম', 'লগইন আইডি', 'রোল', 'সংযুক্ত', 'অবস্থা', '~'], u.map(x => [esc(x.name), esc(loginOf(x)), ROLES[x.role] || x.role, x.studentId ? 'শিক্ষার্থী' : x.staffId ? 'স্টাফ/শিক্ষক' : '-', (x.active === false ? '<span class="pill r">বন্ধ</span>' : '<span class="pill g">সক্রিয়</span>') + (x.mustChange ? ' <span class="pill o">পাসওয়ার্ড বদলায়নি</span>' : ''), `~<button class="btn sm" data-act="editUser" data-id="${x.id}">এডিট</button> <button class="btn sm" data-act="resetPw" data-id="${x.id}">🔑 রিসেট</button>`]));
  };
  const roleOpts = () => [['admin', 'এডমিন'], ['manager', 'ম্যানেজার']];
  A.newUser = () => modal('নতুন ইউজার', `${F('নাম *', 'name', '', 'text', 'required')}${F('লগইন আইডি * (ইংরেজি/সংখ্যা)', 'login', '', 'text', 'required')}${SEL('রোল', 'role', roleOpts(), 'manager')}`, async d => {
    const c = await createLogin({ loginId: lid(d.login), name: d.name, role: d.role }); setTimeout(() => { showCreds([c]); P.users() }, 50);
  }, { saveText: 'তৈরি করুন' });
  A.newAttDev = () => modal('হাজিরা মোবাইল ইউজার', `<p class="mut">পুরনো মোবাইলে এই আইডি দিয়ে লগইন করে রাখলে সেখান থেকে শুধু শিক্ষার্থী ও শিক্ষক/স্টাফের দৈনিক হাজিরা নেওয়া যাবে। আর কিছু দেখা যাবে না।</p>${F('নাম', 'name', 'হাজিরা মোবাইল', 'text', 'required')}${F('লগইন আইডি * (ইংরেজি/সংখ্যা)', 'login', 'attendance1', 'text', 'required')}`, async d => {
    const c = await createLogin({ loginId: lid(d.login), name: d.name, role: 'operator' }); setTimeout(() => { showCreds([c]); P.users() }, 50);
  }, { saveText: 'তৈরি করুন' });
  A.editUser = d => { const x = S._us.find(y => y.id === d.id); modal('ইউজার সম্পাদনা', `${F('নাম', 'name', x.name)}${SEL('রোল', 'role', [['admin', 'এডমিন'], ['manager', 'ম্যানেজার'], ['teacher', 'স্টাফ'], ['operator', 'হাজিরা মোবাইল'], ['student', 'শিক্ষার্থী']], ['senior_teacher', 'staff'].includes(x.role) ? 'teacher' : x.role === 'accountant' ? 'manager' : x.role)}${SEL('অবস্থা', 'active', [['true', 'সক্রিয়'], ['false', 'বন্ধ']], String(x.active !== false))}`, async f => {
    if (x.id === S.user.uid && (f.role !== S.role || f.active === 'false')) throw new Error('নিজের রোল/অ্যাক্সেস বদলানো যাবে না');
    await col('users').doc(x.id).set({ name: f.name, role: f.role, active: f.active === 'true' }, { merge: true }); audit('ইউজার পরিবর্তন', 'users', x.id, f.role); P.users() }) };
  async function resetLogin(u, uid) {
    if (uid === S.user.uid) throw new Error('নিজের পাসওয়ার্ড 🔑 বাটন থেকে বদলান');
    if (!String(u.email || '').endsWith('@coaching.local')) { await auth.sendPasswordResetEmail(u.email); toast('রিসেট ইমেইল পাঠানো হয়েছে'); return null }
    const c = await createLogin({ loginId: loginOf(u), name: u.name, role: u.role, studentId: u.studentId || '', staffId: u.staffId || '', ver: (u.ver || 1) + 1, active: u.active !== false });
    await col('users').doc(uid).delete(); audit('পাসওয়ার্ড রিসেট', 'users', c.uid, loginOf(u)); return c;
  }
  A.resetPw = async d => { const u = S._us.find(y => y.id === d.id); if (!u || !confirm(`${u.name} এর পাসওয়ার্ড রিসেট করবেন? নতুন পাসওয়ার্ড তৈরি হবে এবং আগেরটি আর কাজ করবে না।`)) return; const c = await resetLogin(u, d.id); if (c) { showCreds([c]); setTimeout(() => P.users(), 500) } };
  A.bulkLogins = async () => {
    const us = await getAll('users'); const hasS = new Set(us.map(x => x.studentId).filter(Boolean)), hasF = new Set(us.map(x => x.staffId).filter(Boolean));
    const need = [...S.students.filter(s => !hasS.has(s.id) && s.stdId && s.status !== 'inactive').map(s => ({ loginId: lid(s.stdId), name: s.name, role: 'student', studentId: s.id })),
      ...S.staff.filter(s => !hasF.has(s.id) && String(s.phone || '').replace(/\D/g, '').length >= 6 && s.status !== 'inactive').map(s => ({ loginId: String(s.phone).replace(/\D/g, ''), name: s.name, role: s.role || 'teacher', staffId: s.id }))];
    if (!need.length) return toast('সবার লগইন আগে থেকেই আছে');
    if (!confirm(`${bn(need.length)} জনের লগইন তৈরি হবে। চলবে?`)) return;
    const done = [], fail = []; for (let i = 0; i < need.length; i++) { toast(`লগইন তৈরি হচ্ছে… ${bn(i + 1)}/${bn(need.length)}`); try { done.push(await createLogin(need[i])) } catch (e) { fail.push(need[i].name + ': ' + e.message) } }
    if (done.length) showCreds(done); if (fail.length) toast(bn(fail.length) + 'টি তৈরি হয়নি: ' + fail[0], 1); setTimeout(() => P.users(), 600);
  };

  /* ---- শিক্ষক/স্টাফ ---- */
  const acctRole = ui => ui === 'admin' || ui === 'manager' ? ui : 'teacher';
  window.baseSalary = (s, cls) => s.salaryType === 'perClass' ? num(s.rate) * cls : s.salaryType === 'mixed' ? num(s.fixedPay) + num(s.rate) * cls : (s.fixedPay !== undefined && s.fixedPay !== '' ? num(s.fixedPay) : num(s.rate));
  staffForm = function (s = {}) {
    const ui0 = s.role === 'admin' ? 'admin' : s.role === 'manager' || s.role === 'accountant' ? 'manager' : 'staff';
    const uiOpts = S.role === 'admin' ? [['staff', 'স্টাফ'], ['manager', 'ম্যানেজার'], ['admin', 'এডমিন']] : [['staff', 'স্টাফ']];
    modal(s.id ? 'স্টাফ সম্পাদনা' : 'নতুন শিক্ষক / স্টাফ', `<div class="grid">${F('নাম *', 'name', s.name, 'text', 'required')}${F('পদবি', 'post', s.post)}${F('মোবাইল * (এটিই লগইন আইডি)', 'phone', s.phone, 'tel', 'required')}${F('নিয়োগের তারিখ', 'joinDate', s.joinDate, 'date')}${F('ঠিকানা', 'address', s.address)}
     ${TA('সাপ্তাহিক শিডিউল (প্রতি লাইনে একটি; দিন না লিখলে শুক্র ছাড়া প্রতিদিন) যেমন: 08:00-11:00 অথবা শনি,সোম,বুধ 14:00-16:00', 'shifts', (s.shifts || []).join('\n'))}${F('বাড়তি সময়ের রেট (ঘণ্টা প্রতি টাকা, ফাঁকা = ৩২)', 'otRate', s.otRate ?? '', 'number')}
     ${SEL('সফটওয়্যারে ভূমিকা', 'uiRole', uiOpts, ui0)}${SEL('বেতনের ধরন', 'salaryType', Object.entries(SAL), s.salaryType || 'fixed')}${F('ফিক্সড বেতন (মাসিক টাকা)', 'fixedPay', s.fixedPay ?? (s.salaryType === 'perClass' ? '' : (s.rate ?? '')), 'number')}${F('রেট (প্রতি ক্লাস টাকা)', 'rate', s.salaryType === 'perClass' || s.salaryType === 'mixed' ? (s.rate ?? '') : '', 'number')}${SEL('অবস্থা', 'status', [['active', 'সক্রিয়'], ['inactive', 'নিষ্ক্রিয়']], s.status || 'active')}</div>${s.id ? '' : '<p class="mut">সেভ করলে এই মোবাইল নম্বর দিয়ে লগইন নিজে থেকেই তৈরি হবে।</p>'}`,
      async d => {
        const phone = d.phone.replace(/\D/g, ''); if (phone.length < 6) throw new Error('সঠিক মোবাইল নম্বর দিন');
        const role = acctRole(d.uiRole);
        const data = { name: d.name.trim(), post: d.post, phone, joinDate: d.joinDate, address: d.address, role, salaryType: d.salaryType, fixedPay: num(d.fixedPay), rate: num(d.rate), shifts: String(d.shifts || '').split('\n').map(x => x.trim().replace(/\s+/g, ' ')).filter(x => window.parseShiftLine(x)), otRate: d.otRate === '' || d.otRate == null ? '' : num(d.otRate), status: d.status };
        const id = save('staff', s.id, data);
        if (!s.id) createLogin({ loginId: phone, name: data.name, role, staffId: id }).then(c => showCreds([c])).catch(e => toast('লগইন তৈরি হয়নি: ' + e.message, 1));
        else if (s.role !== role || s.status !== d.status || s.name !== data.name) col('users').where('staffId', '==', id).get().then(q => q.docs.forEach(x => x.ref.update({ role, name: data.name, active: d.status !== 'inactive' }))).catch(e => toast('রোল আপডেট হয়নি: ' + e.message, 1));
      });
  };
  A.resetStaffPw = async d => { const q = await col('users').where('staffId', '==', d.id).get(); if (q.empty) return toast('এই স্টাফের লগইন নেই। "ইউজার ও রোল" থেকে বানান', 1); const x = q.docs[0]; if (!confirm('পাসওয়ার্ড রিসেট করবেন?')) return; const c = await resetLogin(x.data(), x.id); if (c) showCreds([c]) };
  P.staff = () => {
    main().innerHTML = `<div class="tabs"><button class="tab on" data-tab="l">প্রোফাইল</button><button class="tab" data-tab="w">কাজের রেকর্ড (ক্লাস সংখ্যা)</button></div><div id="tabc"></div>`;
    const list = () => { const draw = () => $('#tabc').innerHTML = '<div class="bar"><button class="btn pri" data-act="newStaff">+ নতুন শিক্ষক / স্টাফ</button></div>' + TBAR('stf', 'শিক্ষক ও স্টাফ তালিকা') + TB('stf', ['নাম', 'পদবি', 'মোবাইল (লগইন আইডি)', 'রোল', 'বেতনের ধরন', 'ফিক্সড বেতন', 'রেট/ক্লাস', 'অবস্থা', '~'], S.staff.map(s => [esc(s.name), esc(s.post || ''), esc(s.phone || ''), ROLES[s.role] || 'স্টাফ', SAL[s.salaryType] || '', s.salaryType === 'perClass' ? '—' : money(s.fixedPay ?? s.rate), s.salaryType === 'fixed' ? '—' : money(s.rate), s.status === 'inactive' ? '<span class="pill">নিষ্ক্রিয়</span>' : '<span class="pill g">সক্রিয়</span>', `~<button class="btn sm" data-act="editStaff" data-id="${s.id}">এডিট</button> <button class="btn sm" data-act="resetStaffPw" data-id="${s.id}">🔑</button> <button class="btn sm red" data-act="delStaff" data-id="${s.id}">✕</button>`])); draw(); S.refresh = draw };
    const work = () => { $('#tabc').innerHTML = `<div class="bar"><input type="month" id="wm" value="${monthNow()}"><button class="btn pri" data-act="newWork">+ রেকর্ড যোগ</button></div><div id="wout"></div>`;
      const draw = async () => { const m = $('#wm').value; const r = (await getRange('workRecords', m + '-01', m + '-31')).sort((a, b) => a.date.localeCompare(b.date)); const sum = {}; r.forEach(x => sum[x.staffId] = (sum[x.staffId] || 0) + num(x.classes));
        $('#wout').innerHTML = `<div class="cards">${Object.entries(sum).map(([k, v]) => `<div class="card"><div class="n">${bn(v)}</div><div class="l">${esc(staffName(k))} (ক্লাস)</div></div>`).join('')}</div>` + TB('wt', ['তারিখ', 'নাম', 'ক্লাস', 'বিবরণ', '~'], r.map(x => [fmtDate(x.date), esc(staffName(x.staffId)), bn(x.classes), esc(x.note || ''), `~<button class="btn sm red" data-act="delWork" data-id="${x.id}">✕</button>`])) };
      $('#wm').onchange = draw; draw(); S.refresh = draw };
    tabs(t => t === 'l' ? list() : work()); list();
  };

  /* ---- স্টাফ হাজিরা (ইন/আউট) ---- */
  const pairHtml = (p, k, hint) => `<div class="tcell prs" style="margin-bottom:4px"><small class="mut" style="min-width:42px">${hint ? esc(hint) : 'দফা ' + bn(k + 1)}</small><span class="pr"><input type="time" class="sin" value="${p.i || ''}"><button type="button" class="btn sm" data-act="nowT">এখন</button> <input type="time" class="sout" value="${p.o || ''}"><button type="button" class="btn sm" data-act="nowT">এখন</button></span></div>`;
  P.staffatt = () => {
    main().innerHTML = `<div class="tabs"><button class="tab on" data-tab="e">এন্ট্রি (ইন/আউট)</button><button class="tab" data-tab="r">মাসিক সারসংক্ষেপ</button></div><div id="tabc"></div>`;
    const entry = () => {
      $('#tabc').innerHTML = `<div class="bar"><input type="date" id="sd" value="${today()}"><button class="btn pri" id="sgo">লোড</button></div><div id="sl"></div>`;
      $('#sgo').onclick = async () => {
        const d = $('#sd').value; const ex = Object.fromEntries((await getAll('staffAtt', ['date', '==', d])).map(x => [x.staffId, x])); const st = S.staff.filter(s => s.status !== 'inactive');
        $('#sl').innerHTML = TB('sat1', ['নাম', 'অবস্থা', 'আসা – যাওয়া (প্রতি দফা)'], st.map(s => { const x = ex[s.id] || {}; const sh = shiftsFor(s, d).map(r => hhmm2(r[0]) + '-' + hhmm2(r[1])), pu = (x.punches && x.punches.length ? x.punches : (x.inTime || x.outTime ? [{ i: x.inTime, o: x.outTime }] : [])); const n = Math.max(sh.length, pu.length, 1); return [`<span data-sid="${s.id}" style="white-space:normal;min-width:130px;display:inline-block"><b>${esc(s.name)}</b><br><small class="mut">${esc(s.post || '')}${sh.length ? '<br>শিফট: ' + sh.join(', ') : ''}</small></span>`, `<select class="sst" style="width:120px;min-width:110px">${opt([['P', 'উপস্থিত'], ['A', 'অনুপস্থিত'], ['L', 'ছুটি']], x.status || 'P')}</select>`, Array.from({ length: n }, (_, k) => pairHtml(pu[k] || {}, k, sh[k])).join('') + '<button type="button" class="btn sm" data-act="addPair">+ আরেক দফা</button>'] }))+ '<div class="acts"><button class="btn pri" id="ssv">সেভ করুন</button></div>';
        $('#ssv').onclick = () => { saveMany('staffAtt', $$('#sat1 tbody tr').map(tr => ({ id: `${d}_${$('[data-sid]', tr).dataset.sid}`, data: { date: d, staffId: $('[data-sid]', tr).dataset.sid, status: $('.sst', tr).value, ...(() => { const pu = $$('.prs', tr).map(q => ({ i: $('.sin', q).value, o: $('.sout', q).value })).filter(p => p.i || p.o); return { punches: pu, inTime: pu.length ? pu[0].i : '', outTime: pu.length ? pu[pu.length - 1].o : '' } })() } })), 'স্টাফ হাজিরা ' + d); toast('সেভ হয়েছে') };
      };
    };
    const rep = () => {
      $('#tabc').innerHTML = `<div class="bar"><input type="month" id="sm" value="${monthNow()}"><button class="btn pri" id="srg">দেখুন</button></div><div id="so"></div>`;
      $('#srg').onclick = async () => { const m = $('#sm').value; const r = await getRange('staffAtt', m + '-01', m + '-31'); const c = {}; r.forEach(x => { const o = c[x.staffId] = c[x.staffId] || { P: 0, A: 0, L: 0, h: 0 }; o[x.status]++; o.h += (x.punches && x.punches.length) ? x.punches.reduce((q, p) => q + num(hoursOf(p.i, p.o)), 0) : num(hoursOf(x.inTime, x.outTime)) });
        $('#so').innerHTML = TBAR('sat', 'স্টাফ হাজিরা - ' + monthName(m)) + TB('sat', ['নাম', 'উপস্থিত', 'অনুপস্থিত', 'ছুটি', 'মোট ঘণ্টা'], S.staff.map(s => { const x = c[s.id] || { P: 0, A: 0, L: 0, h: 0 }; return [esc(s.name), bn(x.P), bn(x.A), bn(x.L), bn(x.h.toFixed(1))] })) };
    };
    tabs(t => t === 'e' ? entry() : rep()); entry();
  };
  A.nowT = (d, el) => { const i = $('input', el.closest('.tcell')); i.value = hhmm(); if (i.classList.contains('sin')) $('.sst', el.closest('tr')).value = 'P' };
  A.addPair = (d, el) => { el.insertAdjacentHTML('beforebegin', pairHtml({}, el.dataset.n = (+el.dataset.n || 0) + 1)) };

  /* ---- ছুটির আবেদন ---- */
  const LS = { pending: '<span class="pill o">অপেক্ষমাণ</span>', approved: '<span class="pill g">অনুমোদিত</span>', rejected: '<span class="pill r">বাতিল</span>' };
  P.leaves = async () => {
    const sid = S.user.staffId, adm = has('admin');
    const all = adm ? await getAll('leaves') : (sid ? await getAll('leaves', ['staffId', '==', sid]) : []); S._lv = all.sort((a, b) => (b.ts || '').localeCompare(a.ts || ''));
    main().innerHTML = (sid ? `<div class="panel"><h3>নতুন ছুটির আবেদন</h3><form id="lvf"><div class="grid">${F('শুরুর তারিখ', 'from', today(), 'date', 'required')}${F('শেষ তারিখ', 'to', today(), 'date', 'required')}</div>${F('বদলি ডিউটিতে কে থাকবেন (ঐচ্ছিক)', 'substitute', '')}${TA('কারণ', 'reason', '', 'required')}<button class="btn pri">আবেদন জমা দিন</button></form></div>` : (adm ? '' : '<div class="panel">আপনার অ্যাকাউন্ট কোনো স্টাফ প্রোফাইলের সাথে যুক্ত নয়। অ্যাডমিনের সাথে যোগাযোগ করুন।</div>')) +
      `<div class="panel"><h3>${adm ? 'সব আবেদন' : 'আমার আবেদন'}</h3>${TB('lvt', [...(adm ? ['নাম'] : []), 'শুরু', 'শেষ', 'কারণ', 'বদলি ডিউটি', 'অবস্থা', ...(adm ? ['~'] : [])], S._lv.map(l => [...(adm ? [esc(l.staffName || staffName(l.staffId))] : []), fmtDate(l.from), fmtDate(l.to), `<div style="white-space:normal;max-width:260px">${esc(l.reason || '')}</div>`, esc(l.substitute || '—'), LS[l.status] || '', ...(adm ? [l.status === 'pending' ? `~<button class="btn sm" data-act="lvOk" data-id="${l.id}">✔ অনুমোদন</button> <button class="btn sm red" data-act="lvNo" data-id="${l.id}">✕ বাতিল</button>` : '~'] : [])]))}</div>`;
    const f = $('#lvf'); if (f) f.onsubmit = e => { e.preventDefault(); const d = fd(f); if (d.to < d.from) return toast('শেষ তারিখ আগে হতে পারে না', 1); save('leaves', null, { staffId: sid, staffName: S.user.name, from: d.from, to: d.to, reason: d.reason, substitute: (d.substitute || '').trim(), status: 'pending', ts: new Date().toISOString() }); toast('আবেদন জমা হয়েছে'); setTimeout(() => P.leaves(), 700) };
  };
  const decide = (d, st) => { const l = S._lv.find(x => x.id === d.id); save('leaves', d.id, { status: st, decidedBy: S.user.name, decidedAt: new Date().toISOString() });
    if (st === 'approved') { const items = []; for (let t = new Date(l.from + 'T00:00:00'), i = 0; tzDate(t) <= l.to && i < 90; t.setDate(t.getDate() + 1), i++) items.push({ id: `${tzDate(t)}_${l.staffId}`, data: { date: tzDate(t), staffId: l.staffId, status: 'L' } }); saveMany('staffAtt', items, 'ছুটি অনুমোদন: ' + (l.staffName || '')) }
    toast(st === 'approved' ? 'অনুমোদিত, হাজিরায় ছুটি বসেছে' : 'বাতিল করা হয়েছে'); l.status = st; setTimeout(() => P.leaves(), 400) };
  A.lvOk = d => decide(d, 'approved'); A.lvNo = d => decide(d, 'rejected');

  /* ---- শিক্ষকের ড্যাশবোর্ড ---- */
  async function teacherDash(append) {
    const sid = S.user.staffId, t = today(), m = monthNow();
    if (!sid) { if (append) return; main().innerHTML = '<div class="panel">আপনার অ্যাকাউন্ট কোনো শিক্ষক প্রোফাইলের সাথে যুক্ত নয়। অ্যাডমিনের সাথে যোগাযোগ করুন।</div>'; return }
    const [att, lv, nt] = await Promise.all([getAll('staffAtt', ['staffId', '==', sid]), getAll('leaves', ['staffId', '==', sid]), getAll('notices')]);
    const mine = att.filter(a => (a.date || '').startsWith(m)).sort((a, b) => b.date.localeCompare(a.date)), td = att.find(a => a.date === t) || {};
    const c = { P: 0, A: 0, L: 0 }; mine.forEach(a => c[a.status]++);
    const html = `<div class="cards"><div class="card"><div class="n">${td.inTime ? t12(td.inTime) : '—'}</div><div class="l">আজকের ইন-টাইম</div></div><div class="card"><div class="n">${td.outTime ? t12(td.outTime) : '—'}</div><div class="l">আজকের আউট-টাইম</div></div><div class="card"><div class="n">${bn(c.P)}</div><div class="l">এ মাসে উপস্থিত</div></div><div class="card ${c.A ? 'red' : ''}"><div class="n">${bn(c.A)}</div><div class="l">অনুপস্থিত</div></div><div class="card"><div class="n">${bn(c.L)}</div><div class="l">ছুটি</div></div></div>
     <div class="panel"><h3>এ মাসের আমার হাজিরা</h3>${TB('tdt', ['তারিখ', 'অবস্থা', 'ইন', 'আউট', 'ঘণ্টা'], mine.map(a => [fmtDate(a.date), ATT_L[a.status] || '', a.inTime ? t12(a.inTime) : '—', a.outTime ? t12(a.outTime) : '—', bn(hoursOf(a.inTime, a.outTime) || '—')]))}</div>
     <div class="panel"><h3>ছুটির আবেদন</h3><div class="mut">অপেক্ষমাণ: ${bn(lv.filter(x => x.status === 'pending').length)}টি · অনুমোদিত: ${bn(lv.filter(x => x.status === 'approved').length)}টি</div><div style="margin-top:8px"><button class="btn pri" data-go="leaves">+ ছুটির আবেদন করুন</button></div></div>
     <div class="panel"><h3>সাম্প্রতিক নোটিশ</h3>${nt.sort((a, b) => (b.date || '').localeCompare(a.date || '')).filter(n => n.audience !== 'শিক্ষার্থী/অভিভাবক').slice(0, 4).map(n => `<div style="margin-bottom:8px"><b>${esc(n.title)}</b> <span class="mut">${fmtDate(n.date)}</span><div style="white-space:pre-line">${esc(n.body)}</div></div>`).join('') || '<span class="mut">কোনো নোটিশ নেই</span>'}</div>`;
    if (append) main().insertAdjacentHTML('beforeend', '<h3 style="margin:16px 0 8px">আমার নিজের হাজিরা (স্টাফ হিসেবে)</h3>' + html); else main().innerHTML = html;
  }
  const _dash = P.dashboard; P.dashboard = async () => { if (isTeacherRole()) return teacherDash(); await _dash(); if (S.role === 'manager') await teacherDash(true) };

  /* ---- বেতন (কিস্তিতে পরিশোধ, বাকি পরের মাসে যোগ) ---- */
  let PR = null;
  P.payroll = () => { main().innerHTML = `<div class="bar"><input type="month" id="pm" value="${monthNow()}"><button class="btn pri" id="pgo">বেতন শিট</button></div><div id="pout"></div>`; $('#pgo').onclick = loadPay; loadPay() };
  async function loadPay() {
    const m = $('#pm').value, pm = monthAdd(m, -1);
    const [wr, saved, prev, pays, ppays, sa] = await Promise.all([getRange('workRecords', m + '-01', m + '-31'), getAll('payroll', ['month', '==', m]), getAll('payroll', ['month', '==', pm]), getAll('salaryPayments', ['month', '==', m]), getAll('salaryPayments', ['month', '==', pm]), getRange('staffAtt', m + '-01', m + '-31').catch(() => [])]);
    PR = { m, wr, saved, prev, pays, ppays, sa }; drawPay();
  }
  const sumBy = (arr, k = 'staffId') => { const o = {}; arr.forEach(p => o[p[k]] = (o[p[k]] || 0) + num(p.amount)); return o };
  function payData(s) {
    const { m, wr, saved, prev, pays, ppays } = PR; const v = saved.find(x => x.staffId === s.id) || {}, pv = prev.find(x => x.staffId === s.id);
    const cls = wr.filter(r => r.staffId === s.id).reduce((a, r) => a + num(r.classes), 0);
    const calc = baseSalary(s, cls);
    const carry = pv ? Math.max(0, num(pv.net) + num(pv.carry) - (sumBy(ppays)[s.id] || 0)) : 0;
    const fixedPart = s.salaryType === 'perClass' ? 0 : (s.salaryType === 'mixed' ? num(s.fixedPay) : (s.fixedPay !== undefined && s.fixedPay !== '' ? num(s.fixedPay) : num(s.rate)));
    const hasSh = shiftsOf(s).length > 0, mySa = PR.sa.filter(x => x.staffId === s.id);
    const msch = hasSh ? monthSched(s, m) : 0, perMin = hasSh && msch ? fixedPart / msch : 0;
    const absDays = mySa.filter(x => x.status === 'A' && (hasSh ? shiftsFor(s, x.date).length > 0 : !isFri(x.date)));
    const absN = absDays.length, autoAbs = hasSh ? Math.round(absDays.reduce((q, x) => q + shiftsFor(s, x.date).reduce((y, r) => y + r[1] - r[0], 0), 0) * perMin) : Math.round(fixedPart / 30 * absN);
    let lateMin = 0, extraMin = 0, autoLate = 0, autoOt = 0;
    if (hasSh) { mySa.forEach(x => { const r = window.shiftDay(s, x); if (r) { lateMin += r.deficit; extraMin += r.extra } }); autoLate = Math.round(lateMin * perMin); autoOt = Math.round(extraMin / 60 * (s.otRate === '' || s.otRate == null ? 32 : num(s.otRate))) }
    return { v, cls, absN, autoAbs, lateMin, extraMin, late: v.late !== undefined ? num(v.late) : autoLate, ot: v.ot !== undefined ? num(v.ot) : autoOt, abs: v.abs !== undefined ? num(v.abs) : autoAbs, base: v.base !== undefined ? num(v.base) : calc, carry, paid: sumBy(pays)[s.id] || 0, mine: pays.filter(p => p.staffId === s.id) };
  }
  function drawPay() {
    const { m, sa } = PR; const absd = {}; sa.filter(x => x.status === 'A' && !isFri(x.date)).forEach(x => absd[x.staffId] = (absd[x.staffId] || 0) + 1);
    const rows = S.staff.filter(s => s.status !== 'inactive').map(s => {
      const d = payData(s), inp = (k, val) => `<input type="number" class="pi" data-k="${k}" value="${num(val)}" style="width:90px">`;
      return `<tr data-sid="${s.id}" data-carry="${d.carry}" data-paid="${d.paid}"><td>${esc(s.name)}<div class="mut" style="font-size:12px">${esc(s.post || '')}</div></td><td>${SAL[s.salaryType] || ''}${s.salaryType === 'perClass' || s.salaryType === 'mixed' ? ' (' + bn(d.cls) + ' ক্লাস)' : ''}${absd[s.id] ? `<div class="mut" style="font-size:12px">ছুটি ছাড়া অনুপস্থিত ${bn(absd[s.id])} দিন</div>` : ''}</td><td>${inp('base', d.base)}</td><td>${inp('ot', d.ot)}${d.extraMin ? `<div class="mut" style="font-size:11px">বাড়তি ${bn(d.extraMin)} মিনিট</div>` : ''}</td><td>${inp('bonus', d.v.bonus)}</td><td>${inp('late', d.late)}${d.lateMin ? `<div class="mut" style="font-size:11px">দেরি/আগে গেছেন ${bn(d.lateMin)} মিনিট (স্বয়ংক্রিয়)</div>` : ''}</td><td>${inp('abs', d.abs)}${d.absN ? `<div class="mut" style="font-size:11px">স্বয়ংক্রিয়: ${bn(d.absN)} দিন অনুপস্থিত। না কাটতে চাইলে ০ দিন</div>` : ''}</td><td>${inp('adv', d.v.adv)}</td><td>${inp('ded', d.v.ded)}</td><td>${d.carry ? money(d.carry) : '—'}</td><td class="pay"><b></b></td><td>${money(d.paid)}</td><td class="rem"><b></b></td><td class="np"><button class="btn sm" data-act="paySave">সেভ</button> <button class="btn sm" data-act="payAdd">💵 পেমেন্ট</button> <button class="btn sm" data-act="slip">স্লিপ</button></td></tr>`;
    }).join('');
    $('#pout').innerHTML = TBAR('pt', 'বেতন শিট - ' + monthName(m)) + `<p class="mut">"সেভ" চেপে হিসাব রাখুন, তারপর "পেমেন্ট" দিয়ে এক বা একাধিক কিস্তিতে টাকা দিন। যা বাকি থাকবে তা পরের মাসের শিটে নিজে থেকে যোগ হবে। ছুটি ছাড়া অনুপস্থিত থাকলে ফিক্সড বেতনের (শিডিউল থাকলে মিনিট অনুপাতে, না থাকলে ÷৩০) কর্তন নিজে থেকে বসে; শুক্রবার/অফ-ডেতে কাজ করলে ওভারটাইম; পরে মাফ করতে চাইলে ওই ঘরে ০ লিখে "সেভ" দিন।</p><div class="tw"><table id="pt"><thead><tr><th>নাম</th><th>ধরন</th><th>মূল বেতন</th><th>ওভারটাইম</th><th>বোনাস</th><th>দেরি/আগে যাওয়ার কর্তন</th><th>অনুপস্থিতি কর্তন</th><th>অগ্রিম কর্তন</th><th>অন্য কর্তন</th><th>আগের বাকি</th><th>মোট প্রদেয়</th><th>প্রদত্ত</th><th>বাকি</th><th class="np"></th></tr></thead><tbody>${rows}</tbody><tfoot><tr><td colspan="10">মোট</td><td id="pt1"></td><td id="pt2"></td><td id="pt3"></td><td class="np"></td></tr></tfoot></table></div>`;
    const calc = tr => { const g = k => num($(`[data-k=${k}]`, tr).value); const net = g('base') + g('ot') + g('bonus') - g('late') - g('abs') - g('adv') - g('ded'), pay = net + num(tr.dataset.carry), rem = pay - num(tr.dataset.paid); $('.pay b', tr).textContent = money(pay); $('.rem b', tr).textContent = money(rem); return [pay, num(tr.dataset.paid), rem] };
    const all = () => { let a = 0, b = 0, c = 0; $$('#pt tbody tr').forEach(tr => { const [x, y, z] = calc(tr); a += x; b += y; c += z }); $('#pt1').textContent = money(a); $('#pt2').textContent = money(b); $('#pt3').textContent = money(c) };
    $('#pt').oninput = all; all();
  }
  const payVals = tr => { const g = k => num($(`[data-k=${k}]`, tr).value); const r = { month: PR.m, staffId: tr.dataset.sid, base: g('base'), ot: g('ot'), bonus: g('bonus'), late: g('late'), abs: g('abs'), adv: g('adv'), ded: g('ded'), carry: num(tr.dataset.carry) }; r.net = r.base + r.ot + r.bonus - r.late - r.abs - r.adv - r.ded; return r };
  A.paySave = (d, el) => { const r = payVals(el.closest('tr')); save('payroll', `${r.month}_${r.staffId}`, r); const i = PR.saved.findIndex(x => x.staffId === r.staffId); if (i >= 0) PR.saved[i] = { ...PR.saved[i], ...r }; else PR.saved.push(r); toast('বেতন সেভ হয়েছে') };
  A.payAdd = (d, el) => {
    const tr = el.closest('tr'), r = payVals(tr), sid = r.staffId, due = r.net + r.carry - num(tr.dataset.paid); A.paySave(d, el);
    const mine = () => PR.pays.filter(p => p.staffId === sid);
    modal('বেতন পেমেন্ট: ' + esc(staffName(sid)), `<div class="cards"><div class="card"><div class="n">${money(r.net + r.carry)}</div><div class="l">মোট প্রদেয়</div></div><div class="card"><div class="n">${money(num(tr.dataset.paid))}</div><div class="l">এ পর্যন্ত দেওয়া</div></div><div class="card ${due > 0 ? 'red' : ''}"><div class="n">${money(due)}</div><div class="l">বাকি</div></div></div>${mine().length ? TB('pph', ['তারিখ', 'পরিমাণ', 'নোট'], mine().map(p => [fmtDate(p.date), money(p.amount), esc(p.note || '')])) : ''}<div class="grid" style="margin-top:10px">${F('এখন কত দিচ্ছেন', 'amount', Math.max(0, due), 'number', 'required min="1"')}${F('তারিখ', 'date', today(), 'date')}${F('নোট', 'note')}</div>`,
      async f => { if (num(f.amount) <= 0) throw new Error('পরিমাণ দিন'); const row = { staffId: sid, month: PR.m, date: f.date, amount: num(f.amount), note: f.note, by: S.user.name }; row.id = save('salaryPayments', null, row); PR.pays.push(row); drawPay(); toast('পেমেন্ট সংরক্ষিত'); }, { saveText: 'পেমেন্ট দিন' });
  };
  A.slip = (d, el) => {
    const tr = el.closest('tr'), r = payVals(tr), s = byId(S.staff, r.staffId), mine = PR.pays.filter(p => p.staffId === r.staffId).sort((a, b) => a.date.localeCompare(b.date)), paid = mine.reduce((a, p) => a + num(p.amount), 0);
    printHtml(centerHead('বেতন পে-স্লিপ - ' + monthName(r.month)) + `<div class="slip"><p>নাম: <b>${esc(s.name)}</b> · পদবি: ${esc(s.post || '')} · বিষয়: ${esc(s.subject || '')}</p><table style="width:100%"><tr><td>মূল বেতন</td><td>${money(r.base)}</td></tr><tr><td>ওভারটাইম</td><td>${money(r.ot)}</td></tr><tr><td>বোনাস</td><td>${money(r.bonus)}</td></tr><tr><td>দেরি/আগে যাওয়ার কর্তন</td><td>− ${money(r.late)}</td></tr><tr><td>ছুটি ছাড়া অনুপস্থিতির কর্তন</td><td>− ${money(r.abs)}</td></tr><tr><td>অগ্রিম কর্তন</td><td>− ${money(r.adv)}</td></tr><tr><td>অন্যান্য কর্তন</td><td>− ${money(r.ded)}</td></tr><tr><td>এ মাসের নিট</td><td>${money(r.net)}</td></tr><tr><td>আগের মাসের বাকি</td><td>+ ${money(r.carry)}</td></tr><tr><th>মোট প্রদেয়</th><th>${money(r.net + r.carry)}</th></tr>${mine.map(p => `<tr><td>পরিশোধ (${fmtDate(p.date)}) ${esc(p.note || '')}</td><td>− ${money(p.amount)}</td></tr>`).join('')}<tr><th>বাকি</th><th>${money(r.net + r.carry - paid)}</th></tr></table>${sigBlock('গ্রহীতার স্বাক্ষর', 'অনুমোদনকারী')}</div>`);
  };

  window.t12 = window.t12 || (t => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return bn(((h + 11) % 12) + 1) + ':' + bn(String(m).padStart(2, '0')) + (h >= 12 ? ' PM' : ' AM') });

  /* সব পাসওয়ার্ড ঘরে 👁 দেখা/লুকানোর বাটন */
  const addEye = root => (root.querySelectorAll ? root.querySelectorAll('input[type=password]:not([data-eye])') : []).forEach(inp => {
    inp.dataset.eye = '1'; const b = document.createElement('button'); b.type = 'button'; b.textContent = '👁 দেখুন'; b.className = 'btn sm'; b.style.cssText = 'margin-top:4px;display:block';
    b.onclick = e => { e.preventDefault(); e.stopPropagation(); const show = inp.type === 'password'; inp.type = show ? 'text' : 'password'; b.textContent = show ? '🙈 লুকান' : '👁 দেখুন' };
    inp.insertAdjacentElement('afterend', b);
  });
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => n.nodeType === 1 && (n.matches && n.matches('input[type=password]') ? addEye(n.parentNode) : addEye(n))))).observe(document.body, { childList: true, subtree: true });
  addEye(document);
})();
