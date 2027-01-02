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
  const isFri = d => !!d && new Date(d + 'T00:00:00').getDay() === 5;
  window.isFri = isFri;
  /* পাঞ্চ: staffAtt/{date_staffId} এ times = ['07:03:04', ...] (HH:MM:SS) */
  const t12s = t => { if (!t) return ''; const [h, m, s] = t.split(':').map(Number); return String(h % 12 || 12).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s || 0).padStart(2, '0') + ' ' + (h < 12 ? 'AM' : 'PM') };
  const timesOf = a => (a.times && a.times.length ? a.times : [a.inTime, a.outTime].filter(Boolean).map(x => x.length === 5 ? x + ':00' : x)).slice().sort();
  window.timesOf = timesOf; window.t12s = t12s;
  const hoursOf = (a, b) => { const x = toMin(a), y = toMin(b); return x == null || y == null || y < x ? '' : ((y - x) / 60).toFixed(1) };

  /* ---- লগইন তৈরি ---- */
  const lid = x => String(x || '').trim().toLowerCase().replace(/\s+/g, '');
  const loginEmail = (id, v) => id.includes('@') ? id : (v > 1 ? `${id}.v${v}@coaching.local` : `${id}@coaching.local`);
  const loginOf = u => u.loginId || String(u.email || '').replace('@coaching.local', '').replace(/\.v\d+$/, '');
  const defaultPw = () => String(Math.floor(100000 + Math.random() * 900000));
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
    return { uid, loginId: /^[st]\d{6}$/.test(loginId) ? loginId.toUpperCase() : loginId, password, name, role };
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
      `<div class="bar"><input id="usq" placeholder="🔍 নাম / আইডি / মোবাইল দিয়ে খুঁজুন" style="min-width:240px"><select id="usr"><option value="">সব রোল</option><option value="g1">এডমিন</option><option value="g2">ম্যানেজার</option><option value="g3">স্টাফ/শিক্ষক</option><option value="g4">হাজিরা মোবাইল</option><option value="g5">শিক্ষার্থী</option></select><span class="mut" id="usc"></span></div><div id="utb"></div>`;
    const grp = x => x.role === 'admin' ? 1 : (x.role === 'manager' || x.role === 'accountant') ? 2 : x.role === 'student' || x.studentId ? 5 : x.role === 'operator' && !x.staffId ? 4 : 3;
    const nat = (p, q) => String(p).localeCompare(String(q), 'en', { numeric: true, sensitivity: 'base' });
    const us = u.slice().sort((p, q) => grp(p) - grp(q) || nat(loginOf(p), loginOf(q)) || nat(p.name || '', q.name || ''));
    const rowOf = x => [esc(x.name), esc(loginOf(x)), ROLES[x.role] || x.role, x.studentId ? 'শিক্ষার্থী' : x.staffId ? 'স্টাফ/শিক্ষক' : '-', (x.active === false ? '<span class="pill r">বন্ধ</span>' : '<span class="pill g">সক্রিয়</span>') + (x.mustChange ? ' <span class="pill o">পাসওয়ার্ড বদলায়নি</span>' : ''), `~<button class="btn sm" data-act="editUser" data-id="${x.id}">এডিট</button> <button class="btn sm" data-act="resetPw" data-id="${x.id}">🔑 রিসেট</button>${x.id === S.user.uid ? '' : ` <button class="btn sm red" data-act="delUser" data-id="${x.id}">✕ মুছুন</button>`}`];
    const draw = () => { const q = ($('#usq').value || '').trim().toLowerCase(), g = $('#usr').value;
      const l = us.filter(x => (!g || 'g' + grp(x) === g) && (!q || [x.name, loginOf(x), x.email].join(' ').toLowerCase().includes(q)));
      $('#usc').textContent = bn(l.length) + ' / ' + bn(us.length) + ' জন';
      $('#utb').innerHTML = TBAR('ut', 'ইউজার তালিকা') + TB('ut', ['ক্রম', 'নাম', 'লগইন আইডি', 'রোল', 'সংযুক্ত', 'অবস্থা', '~'], l.map((x, n) => [bn(n + 1), ...rowOf(x)])) };
    $('#usq').oninput = draw; $('#usr').onchange = draw; draw();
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
  A.delUser = async d => {
    const u = S._us.find(y => y.id === d.id); if (!u || d.id === S.user.uid) return;
    if (!confirm(`"${u.name}" (${loginOf(u)}) ইউজারটি মুছবেন? এর লগইন বন্ধ হয়ে যাবে। শিক্ষার্থী/স্টাফের তথ্য মুছবে না।`)) return;
    try {
      await col('users').doc(d.id).delete();
      if (u.loginId) await col('loginMap').doc(u.loginId).set({ v: (u.ver || 1) + 1 }).catch(() => { });
      audit('ইউজার মুছেছেন', 'users', d.id, u.name); toast('ইউজার মুছে গেছে'); P.users();
    } catch (e) { toast('মুছতে সমস্যা: ' + e.message, 1) }
  };
  A.resetPw = async d => { const u = S._us.find(y => y.id === d.id); if (!u || !confirm(`${u.name} এর পাসওয়ার্ড রিসেট করবেন? নতুন পাসওয়ার্ড তৈরি হবে এবং আগেরটি আর কাজ করবে না।`)) return; const c = await resetLogin(u, d.id); if (c) { showCreds([c]); setTimeout(() => P.users(), 500) } };
  A.bulkLogins = async () => {
    const us = await getAll('users'); const hasS = new Set(us.map(x => x.studentId).filter(Boolean)), hasF = new Set(us.map(x => x.staffId).filter(Boolean));
    const need = [...S.students.filter(s => !hasS.has(s.id) && s.stdId && s.status !== 'inactive').map(s => ({ loginId: lid(s.stdId), name: s.name, role: 'student', studentId: s.id, pw: phonePw(s) })),
      ...S.staff.filter(s => !hasF.has(s.id) && s.tId && String(s.phone || '').replace(/\D/g, '').length >= 6 && s.status !== 'inactive').map(s => ({ loginId: lid(s.tId), name: s.name, role: s.role || 'teacher', staffId: s.id, pw: String(s.phone).replace(/\D/g, '') }))];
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
    const m = modal(s.id ? 'স্টাফ সম্পাদনা' : 'নতুন শিক্ষক / স্টাফ', `<div class="grid">${F('নাম *', 'name', s.name, 'text', 'required')}${F('পদবি', 'post', s.post)}${s.id ? `<label class="f"><span>স্টাফ আইডি (লগইন আইডি)</span><input value="${esc(s.tId || 'নেই — সেটিংস থেকে আইডি যোগ করুন')}" disabled></label>` : ''}${F('মোবাইল * (এটিই প্রথম পাসওয়ার্ড)', 'phone', s.phone, 'tel', 'required')}${F('নিয়োগের তারিখ', 'joinDate', s.joinDate, 'date')}${F('ঠিকানা', 'address', s.address)}
     ${SEL('সফটওয়্যারে ভূমিকা', 'uiRole', uiOpts, ui0)}${SEL('বেতনের ধরন', 'salaryType', Object.entries(SAL), s.salaryType || 'fixed')}${F('ফিক্সড বেতন (মাসিক টাকা)', 'fixedPay', s.fixedPay ?? (s.salaryType === 'perClass' ? '' : (s.rate ?? '')), 'number')}${F('রেট (প্রতি ক্লাস টাকা)', 'rate', s.salaryType === 'perClass' || s.salaryType === 'mixed' ? (s.rate ?? '') : '', 'number')}${SEL('অবস্থা', 'status', [['active', 'সক্রিয়'], ['inactive', 'নিষ্ক্রিয়']], s.status || 'active')}</div>
     <label class="f"><span>ছবি</span><input type="file" id="sph" accept="image/*"></label><input type="hidden" name="photo" value="${esc(s.photo || '')}"><img id="sphv" class="av" style="width:70px;height:86px;border-radius:6px;${s.photo ? '' : 'display:none'}" src="${esc(s.photo || '')}">${s.id ? '' : '<p class="mut">সেভ করলে স্টাফ আইডি (T...) নিজে তৈরি হবে। লগইন আইডি = স্টাফ আইডি, প্রথম পাসওয়ার্ড = মোবাইল নম্বর।</p>'}`,
      async d => {
        const phone = d.phone.replace(/\D/g, ''); if (phone.length < 6) throw new Error('সঠিক মোবাইল নম্বর দিন');
        const role = acctRole(d.uiRole);
        const data = { name: d.name.trim(), post: d.post, phone, joinDate: d.joinDate, address: d.address, role, salaryType: d.salaryType, fixedPay: num(d.fixedPay), rate: num(d.rate), status: d.status, photo: d.photo || '' };
        if (!s.id) data.tId = nextStaffId();
        const id = save('staff', s.id, data);
        if (!s.id) createLogin({ loginId: lid(data.tId), name: data.name, role, staffId: id, pw: phone }).then(c => showCreds([c])).catch(e => toast('লগইন তৈরি হয়নি: ' + e.message, 1));
        else if (s.role !== role || s.status !== d.status || s.name !== data.name) col('users').where('staffId', '==', id).get().then(q => q.docs.forEach(x => x.ref.update({ role, name: data.name, active: d.status !== 'inactive' }))).catch(e => toast('রোল আপডেট হয়নি: ' + e.message, 1));
      });
    $('#sph', m).onchange = async e => { if (!e.target.files[0]) return; const x = await shrinkImage(e.target.files[0], 240, 300); $('[name=photo]', m).value = x; const v = $('#sphv', m); v.src = x; v.style.display = '' };
  };
  A.resetStaffPw = async d => { const q = await col('users').where('staffId', '==', d.id).get(); if (q.empty) return toast('এই স্টাফের লগইন নেই। "ইউজার ও রোল" থেকে বানান', 1); const x = q.docs[0]; if (!confirm('পাসওয়ার্ড রিসেট করবেন?')) return; const c = await resetLogin(x.data(), x.id); if (c) showCreds([c]) };
  P.staff = () => {
    main().innerHTML = `<div class="tabs"><button class="tab on" data-tab="l">প্রোফাইল</button><button class="tab" data-tab="w">কাজের রেকর্ড (ক্লাস সংখ্যা)</button></div><div id="tabc"></div>`;
    const list = () => { const draw = () => $('#tabc').innerHTML = '<div class="bar"><button class="btn pri" data-act="newStaff">+ নতুন শিক্ষক / স্টাফ</button><button class=\"btn\" data-act=\"staffSheet\">🖨 মাসিক হাজিরা শিট (প্রিন্ট)</button><button class=\"btn\" data-act=\"staffCardsAll\">🪪 আইডি কার্ড (সবার)</button><button class=\"btn\" data-act=\"xlsStaffExp\">⬇ Excel এক্সপোর্ট</button><button class=\"btn\" data-act=\"xlsStaffImp\">⬆ Excel ইমপোর্ট</button></div>' + TBAR('stf', 'শিক্ষক ও স্টাফ তালিকা') + TB('stf', ['ক্রম', '~ছবি', 'আইডি (লগইন)', 'নাম', 'পদবি', 'মোবাইল', 'রোল', 'বেতনের ধরন', 'ফিক্সড বেতন', 'রেট/ক্লাস', 'অবস্থা', '~'], S.staff.map((s, n) => [bn(n + 1), '~' + photoImg(s), esc(s.tId || '—'), esc(s.name), esc(s.post || ''), esc(s.phone || ''), ROLES[s.role] || 'স্টাফ', SAL[s.salaryType] || '', s.salaryType === 'perClass' ? '—' : money(s.fixedPay ?? s.rate), s.salaryType === 'fixed' ? '—' : money(s.rate), s.status === 'inactive' ? '<span class="pill">নিষ্ক্রিয়</span>' : '<span class="pill g">সক্রিয়</span>', `~<button class="btn sm" data-act="editStaff" data-id="${s.id}">এডিট</button> <button class="btn sm" data-act="staffCard" data-id="${s.id}">🪪</button> <button class="btn sm" data-act="resetStaffPw" data-id="${s.id}">🔑</button> <button class="btn sm red" data-act="delStaff" data-id="${s.id}">✕</button>`])); draw(); S.refresh = draw };
    const work = () => { $('#tabc').innerHTML = `<div class="bar"><input type="month" id="wm" value="${monthNow()}"><button class="btn pri" data-act="newWork">+ রেকর্ড যোগ</button></div><div id="wout"></div>`;
      const draw = async () => { const m = $('#wm').value; const r = (await getRange('workRecords', m + '-01', m + '-31')).sort((a, b) => a.date.localeCompare(b.date)); const sum = {}; r.forEach(x => sum[x.staffId] = (sum[x.staffId] || 0) + num(x.classes));
        $('#wout').innerHTML = `<div class="cards">${Object.entries(sum).map(([k, v]) => `<div class="card"><div class="n">${bn(v)}</div><div class="l">${esc(staffName(k))} (ক্লাস)</div></div>`).join('')}</div>` + TB('wt', ['তারিখ', 'নাম', 'ক্লাস', 'বিবরণ', '~'], r.map(x => [fmtDate(x.date), esc(staffName(x.staffId)), bn(x.classes), esc(x.note || ''), `~<button class="btn sm red" data-act="delWork" data-id="${x.id}">✕</button>`])) };
      $('#wm').onchange = draw; draw(); S.refresh = draw };
    tabs(t => t === 'l' ? list() : work()); list();
  };


  /* ===== ম্যানুয়াল মাসিক হাজিরা শিট (খালি, জনপ্রতি এক পাতা) ===== */
  const EN_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], EN_MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const dmy = d => d ? d.split('-').reverse().join('-') : '';
  const sheetCss = '<style>@page{size:A4 portrait;margin:8mm}.sh{page-break-after:always;page-break-inside:avoid;max-height:279mm;overflow:hidden;font-family:"Noto Sans Bengali",Arial,sans-serif;font-size:12px}.sh:last-child{page-break-after:auto}.sh .ph{text-align:center;line-height:1.3;border-bottom:2px solid #000;padding-bottom:3px}.sh .ph img{height:16mm;float:left}.sh .ph b{font-size:24px}.sh .info{display:flex;justify-content:space-between;margin:6px 0;font-weight:700;font-size:13px}.sh table{width:100%;border-collapse:collapse}.sh th,.sh td{border:1px solid #000;padding:0 3px;text-align:center;height:var(--rh,6.4mm);font-size:11px;line-height:1.15}.sh th{height:auto;padding:3px}.sh td.fr{background:#eee}.sh .ft{display:flex;justify-content:space-between;margin-top:6px;font-weight:700;font-size:12px}</style>';
  A.staffSheet = () => modal('মাসিক হাজিরা শিট প্রিন্ট (খালি)', `<div class="grid"><label class="f"><span>মাস</span><input type="month" name="m" value="${monthNow()}"></label>${SEL('কার জন্য', 'who', [['all', 'সব সক্রিয় স্টাফ (জনপ্রতি এক পাতা)'], ...S.staff.filter(s => s.status !== 'inactive').map(s => [s.id, s.name])], 'all')}</div>`, async d => {
    const m = d.m || monthNow(), [Y, M] = m.split('-').map(Number), n = new Date(Y, M, 0).getDate(), c = S.settings || {};
    const st = S.staff.filter(s => s.status !== 'inactive' && (d.who === 'all' || s.id === d.who)); if (!st.length) throw new Error('কোনো স্টাফ নেই');
    const pages = st.map(s => { let fri = 0;
      const rows = Array.from({ length: n }, (_, i) => { const dow = new Date(m + '-' + String(i + 1).padStart(2, '0') + 'T00:00:00').getDay(), isF = dow === 5; if (isF) fri++; const f = isF ? ' class="fr"' : ''; return `<tr><td>${i + 1}.</td><td${f}>${EN_DAYS[dow]}</td><td${f}></td><td${f}></td><td${f}></td><td></td><td></td><td></td><td></td></tr>` }).join('');
      return `<div class="sh" style="--rh:${(Math.min(7.6, 194 / n)).toFixed(2)}mm"><div class="ph">${c.logo ? `<img src="${c.logo}">` : ''}${c.slogan ? `<div style="font-size:12px">“${esc(c.slogan)}”</div>` : ''}<b>${esc(c.name || '')}</b><div>${esc(c.address || '')}</div>${c.phone ? `<div>মোবাইল নম্বর : ${esc(c.phone)}</div>` : ''}</div>
        <div class="info"><div>Name:- ${esc(s.name)}<br>Mobile Number:- ${esc(s.phone || '')}</div><div>Designation:- ${esc(s.post || '')}<br>Month:- ${EN_MON[M - 1]}, Year: ${Y}${s.joinDate ? ' (' + dmy(s.joinDate) + ')' : ''}</div></div>
        <table><thead><tr><th rowspan="2">Date</th><th rowspan="2">Day</th><th colspan="3">Official Working Hour</th><th colspan="3">Overtime</th><th rowspan="2">Signature</th></tr><tr><th>In Time</th><th>Out Time</th><th>Total Hour</th><th>Start Time</th><th>End Time</th><th>Total OT</th></tr></thead><tbody>${rows}</tbody></table>
        <div class="ft"><span>Total Working Day:</span><span>Total Day Off: ${fri}</span><span>Total Absent Day:</span><span>Total OT:</span></div></div>`; });
    setTimeout(() => printHtml(sheetCss + pages.join('')), 80);
  }, { saveText: '🖨 প্রিন্ট' });


  /* ===== শিক্ষার্থীদের খালি মাসিক হাজিরা শিট (ল্যান্ডস্কেপ, ব্যাচ ধরে) ===== */
  const stuSheetCss = '<style>@page{size:A4 landscape;margin:8mm}.ss{page-break-after:always;font-family:"Noto Sans Bengali",Arial,sans-serif;height:193mm;position:relative}.ss:last-child{page-break-after:auto}.ss h2{text-align:center;margin:0 0 3mm;font-size:20px}.ss table{width:100%;border-collapse:collapse;table-layout:fixed}.ss th,.ss td{border:1px solid #000;padding:0 2px;text-align:center;font-size:10px;overflow:hidden;white-space:nowrap}.ss th{height:7mm;font-size:10px}.ss td{height:var(--rh,8mm)}.ss td.l{text-align:left;padding-left:3px}.ss td.fr{background:#eee}.ss .fo{position:absolute;bottom:0;left:0;right:0;display:flex;justify-content:space-between;font-size:10px;padding:0 6mm}.cv{page-break-after:always;height:193mm;text-align:center;font-family:"Noto Sans Bengali",Arial,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center}.cv img{height:55mm;margin-bottom:14mm}.cv h1{font-size:46px;margin:0;letter-spacing:2px;line-height:1.3}</style>';
  A.stuSheet = () => modal('শিক্ষার্থী হাজিরা শিট প্রিন্ট (খালি)', `<div class="grid"><label class="f"><span>মাস</span><input type="month" name="m" value="${monthNow()}"></label>${SEL('ব্যাচ', 'b', S.batches.filter(b => b.status !== 'inactive').map(b => [b.id, ORDN[b.grade] ? ORDN[b.grade] + ' শ্রেণি - ' + b.name : b.name]), '', 'সব ব্যাচ (ব্যাচ ধরে আলাদা)')}${SEL('প্রথমে কভার পাতা', 'cover', [['1', 'হ্যাঁ'], ['0', 'না']], '1')}</div><p class="mut">ক্রম → আইডি → নাম → মোবাইল → তারিখ (১…শেষ) → মোট। ওই মাসে হাজিরার তথ্য থাকলে P (উপস্থিত) / A (অনুপস্থিত) / L (ছুটি) বসে যাবে ও মোট (উপস্থিত) হিসাব হবে; তথ্য না থাকলে ঘর খালি থাকবে।</p>`, async d => {
    const m = d.m || monthNow(), [Y, M] = m.split('-').map(Number), n = new Date(Y, M, 0).getDate(), c = S.settings || {};
    const bs = S.batches.filter(b => b.status !== 'inactive' && (!d.b || b.id === d.b)).map(b => ({ b, l: activeStudents().filter(s => s.batchId === b.id).sort(byRoll) })).filter(x => x.l.length);
    if (!bs.length) throw new Error('কোনো শিক্ষার্থী নেই');
    const per = 20, p2 = x => String(x).padStart(2, '0'); let html = ''; const att = {}; (await getRange('attendance', m + '-01', m + '-31')).forEach(r => { att[r.studentId + '|' + r.date] = r.status });
    if (d.cover === '1') html += `<div class="cv">${c.logo ? `<img src="${c.logo}">` : ''}<h1>STUDENT ATTENDANCE SHEET</h1><h1>${EN_MON[M - 1].toUpperCase()} - ${Y}</h1></div>`;
    const days = Array.from({ length: n }, (_, i) => i + 1); const has1 = s => days.some(x => att[s.id + '|' + m + '-' + p2(x)]);
    bs.forEach(({ b, l }) => { const title = (ORDN[b.grade] ? ORDN[b.grade] + ' শ্রেণি' : 'শ্রেণি') + ' – ' + esc(b.name) + (/ব্যাচ/.test(b.name) ? '' : ' ব্যাচ'); const pc = Math.ceil(l.length / per);
      for (let p = 0; p < pc; p++) { const part = l.slice(p * per, p * per + per); while (part.length < per) part.push(null);
        const cw = n === 31 ? 2.05 : 2.05;
        html += `<div class="ss" style="--rh:${(150 / per).toFixed(2)}mm"><h2>${title}</h2><table><colgroup><col style="width:9mm"><col style="width:24mm"><col style="width:48mm"><col style="width:28mm">${days.map(() => `<col style="width:${(281 - 121) / n}mm">`).join('')}<col style="width:12mm"></colgroup>
          <thead><tr><th>Sl No.</th><th>ID</th><th>Student Name</th><th>Mobile Number</th>${days.map(x => `<th>${p2(x)}</th>`).join('')}<th>Total</th></tr></thead><tbody>${part.map((s, i) => !s ? `<tr><td>&nbsp;</td><td></td><td></td><td></td>${days.map(() => '<td></td>').join('')}<td></td></tr>` : `<tr><td><b>${p2(p * per + i + 1)}</b></td><td>${esc(s.stdId || '')}</td><td class="l">${esc(s.name)}</td><td>${esc(s.guardianPhone || s.phone || '')}</td>${days.map(x => { const v = att[s.id + '|' + m + '-' + p2(x)]; return `<td>${v === 'P' ? 'P' : v === 'A' ? '<b>A</b>' : v === 'L' ? 'L' : ''}</td>` }).join('')}<td><b>${has1(s) ? days.filter(x => att[s.id + '|' + m + '-' + p2(x)] === 'P').length : ''}</b></td></tr>`).join('')}</tbody></table>
          <div class="fo"><span>${esc(c.name || '')}</span><span>${p + 1} / ${pc}</span><span>Daily Student Attendance</span></div></div>`; } });
    setTimeout(() => printHtml(stuSheetCss + html, 'হাজিরা শিট ' + EN_MON[M - 1] + ' ' + Y), 80);
  }, { saveText: '🖨 প্রিন্ট' });

  /* ---- স্টাফ হাজিরা: পাঞ্চ ---- */
  const nowHMS = () => { const d = new Date(); return [d.getHours(), d.getMinutes(), d.getSeconds()].map(x => String(x).padStart(2, '0')).join(':') };
  const noteHtml = n => n ? esc(n).replace(/\n/g, '<br>') : '<span class="mut">—</span>';
  async function doPunch(staffId, date, time, note) {
    const id = `${date}_${staffId}`; let ex = {}; try { const s = await col('staffAtt').doc(id).get(); if (s.exists) ex = s.data() } catch (e) { }
    const times = (ex.status === 'P' || !ex.status || ex.times) && ex.status !== 'A' && ex.status !== 'L' ? timesOf(ex) : [];
    const tm = x => { const p = x.split(':').map(Number); return p[0] * 3600 + p[1] * 60 + (p[2] || 0) };
    if (times.length && Math.abs(tm(time) - tm(times[times.length - 1])) < 60) return { dup: true, times };
    times.push(time); times.sort(); const nt = note ? (ex.note ? ex.note + '\n' : '') + time.slice(0, 5) + ' — ' + note : (ex.note || '');
    save('staffAtt', id, { date, staffId, status: 'P', times, note: nt, inTime: times[0].slice(0, 5), outTime: times.length > 1 ? times[times.length - 1].slice(0, 5) : '' });
    return times;
  }
  const dayTimesHtml = (ts) => ts.length ? ts.map(t12s).join(', ') : '<span class="mut">—</span>';
  P.staffatt = () => {
    const mgr = has('admin');
    main().innerHTML = `<div class="tabs"><button class="tab on" data-tab="p">পাঞ্চ</button><button class="tab" data-tab="d">দিনের তালিকা</button><button class="tab" data-tab="r">মাসিক রিপোর্ট</button></div><div id="tabc"></div>`;
    const punch = () => {
      const act = S.staff.filter(s => s.status !== 'inactive');
      $('#tabc').innerHTML = (isHol(today()) ? `<div class="panel" style="max-width:560px;margin:0 auto 10px;border-color:#e0b252">🏖 আজ কোচিং ছুটি${holReason(today()) ? ' — ' + esc(holReason(today())) : ''}</div>` : '') + `<div class="panel" style="max-width:560px;margin:0 auto;text-align:center"><h3 style="text-align:left">🕘 হাজিরা</h3><div id="clk" style="font-size:clamp(30px,10vw,50px);font-weight:300;margin:6px 0;white-space:nowrap"></div><div class="mut" id="clkd"></div>
        <select id="pst" style="width:100%;margin:12px 0;font-size:17px;padding:10px"><option value="">— নিজের নাম বাছাই করুন —</option>${act.map(s => `<option value="${s.id}">${esc(s.name)}${s.post ? ' (' + esc(s.post) + ')' : ''}</option>`).join('')}</select>
        <input id="pnote" placeholder="📝 নোট (ঐচ্ছিক) — যেমন: ২য় শিফট / ৩য় শিফট, ঢোকার বা বের হওয়ার সময়" style="width:100%;margin:0 0 12px;font-size:15px;padding:10px"><button class="btn pri" id="pgo" style="width:100%;font-size:18px;padding:12px">Punch In / Out</button><div id="pmsg" style="margin-top:12px"></div></div><div class="panel" id="ptd"></div>`;
      const tick = () => { const c = $('#clk'); if (!c) return clearInterval(S._clk); const d = new Date(); c.textContent = t12s(nowHMS()); $('#clkd').textContent = fmtDate(today()) + ' · ' + dayOfDate(today()) };
      clearInterval(S._clk); tick(); S._clk = setInterval(tick, 1000);
      const today_ = async () => { const r = await getAll('staffAtt', ['date', '==', today()]); const by = Object.fromEntries(r.map(x => [x.staffId, x])); $('#ptd').innerHTML = '<h3>আজকের পাঞ্চ</h3>' + TB('ptd1', ['নাম', 'পাঞ্চ সময়', 'সংখ্যা', 'নোট'], act.filter(s => by[s.id] && timesOf(by[s.id]).length).map(s => { const ts = timesOf(by[s.id]); return [esc(s.name), dayTimesHtml(ts), bn(ts.length), '~' + noteHtml(by[s.id].note)] })) };
      $('#pgo').onclick = async () => {
        const sid = $('#pst').value; if (!sid) return toast('আগে নিজের নাম বাছাই করুন', 1);
        const time = nowHMS(), r0 = await doPunch(sid, today(), time, ($('#pnote').value || '').trim()), s = stu_(sid); if (r0.dup) { $('#pmsg').innerHTML = '<div style="background:#fff3cd;border-radius:10px;padding:10px">⚠ এইমাত্র পাঞ্চ হয়েছে (১ মিনিটের মধ্যে দ্বিতীয়বার নেওয়া হয়নি)</div>'; return } const ts = r0;
        $('#pmsg').innerHTML = `<div style="background:#e6f5ec;border-radius:10px;padding:10px"><b>✔ ${esc(s ? s.name : '')}</b><br>পাঞ্চ হয়েছে: <b>${t12s(time)}</b><div class="mut" style="margin-top:4px">আজ মোট ${bn(ts.length)} বার · ${ts.map(t12s).join(', ')}</div></div>`;
        $('#pst').value = ''; $('#pnote').value = ''; toast('পাঞ্চ হয়েছে'); today_();
      };
      today_();
    };
    const stu_ = id => S.staff.find(x => x.id === id);
    const day = () => {
      $('#tabc').innerHTML = `<div class="bar"><input type="date" id="sd" value="${today()}"><button class="btn pri" id="sgo">দেখুন</button></div><div id="sl"></div>`;
      $('#sgo').onclick = async () => {
        const d = $('#sd').value, r = await getAll('staffAtt', ['date', '==', d]), by = Object.fromEntries(r.map(x => [x.staffId, x]));
        const act = S.staff.filter(s => s.status !== 'inactive');
        $('#sl').innerHTML = TBAR('sdl', 'স্টাফ হাজিরা - ' + fmtDate(d)) + TB('sdl', ['নাম', 'অবস্থা', 'পাঞ্চ সময়', 'সংখ্যা', 'নোট', mgr ? '~' : ''].filter(Boolean), act.map(s => { const x = by[s.id], ts = x ? timesOf(x) : [], st = !x ? (isFri(d) ? 'শুক্রবার (ছুটি)' : 'অনুপস্থিত') : x.status === 'L' ? 'ছুটি' : x.status === 'A' ? 'অনুপস্থিত' : 'উপস্থিত'; return [esc(s.name), st, dayTimesHtml(ts), bn(ts.length), '~' + noteHtml(x && x.note), ...(mgr ? [`~<button class="btn sm" data-act="punchEdit" data-sid="${s.id}" data-date="${d}">✎ সংশোধন</button>`] : [])] }));
        S.refresh = () => $('#sgo').click();
      }; $('#sgo').click();
    };
    const rep = () => {
      $('#tabc').innerHTML = `<div class="bar"><input type="month" id="sm" value="${monthNow()}"><select id="ss">${S.staff.filter(s => s.status !== 'inactive').map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select><button class="btn pri" id="srg">দেখুন</button></div><div id="so"></div>`;
      $('#srg').onclick = async () => {
        const m = $('#sm').value, sid = $('#ss').value, s = stu_(sid); if (!s) return; const r = (await getRange('staffAtt', m + '-01', m + '-31')).filter(x => x.staffId === sid), by = Object.fromEntries(r.map(x => [x.date, x]));
        const n = new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate(); let pres = 0, punches = 0, fri = 0;
        const rows = Array.from({ length: n }, (_, i) => { const d = m + '-' + String(i + 1).padStart(2, '0'), x = by[d], ts = x ? timesOf(x) : []; if (isFri(d)) fri++; if (x && x.status === 'P' && ts.length) pres++; punches += ts.length; return [fmtDate(d), dayOfDate(d), x && x.status === 'L' ? 'ছুটি' : dayTimesHtml(ts), ts.length ? bn(ts.length) : '', '~' + (x && x.note ? noteHtml(x.note) : '')] });
        const ab = absentDays(s, m, r);
        $('#so').innerHTML = `<div class="cards"><div class="card"><div class="n">${bn(pres)}</div><div class="l">উপস্থিত দিন</div></div><div class="card ${ab ? 'red' : ''}"><div class="n">${bn(ab)}</div><div class="l">ছুটি ছাড়া অনুপস্থিত</div></div><div class="card"><div class="n">${bn(punches)}</div><div class="l">মোট পাঞ্চ</div></div><div class="card"><div class="n">${bn(fri)}</div><div class="l">শুক্রবার (ছুটি)</div></div></div>` + TBAR('srp', s.name + ' - পাঞ্চ রিপোর্ট ' + monthName(m)) + TB('srp', ['তারিখ', 'বার', 'পাঞ্চ সময়', 'সংখ্যা', 'নোট'], rows);
      };
    };
    tabs(t => t === 'p' ? punch() : t === 'd' ? day() : rep()); punch();
  };
  A.punchEdit = (d) => { const sid = d.sid, date = d.date, s = S.staff.find(x => x.id === sid);
    col('staffAtt').doc(`${date}_${sid}`).get().then(sn => { const x = sn.exists ? sn.data() : {}; const ts = timesOf(x);
      modal('পাঞ্চ সংশোধন - ' + (s ? s.name : '') + ' · ' + fmtDate(date), `${SEL('অবস্থা', 'status', [['P', 'উপস্থিত (পাঞ্চ আছে)'], ['A', 'অনুপস্থিত'], ['L', 'ছুটি']], x.status || 'P')}<label class="f"><span>পাঞ্চের সময় (প্রতি লাইনে একটি, ২৪ ঘণ্টা HH:MM বা HH:MM:SS)</span><textarea name="times" rows="6">${ts.join('\n')}</textarea></label><label class="f"><span>নোট (শিফট/সময় ইত্যাদি, ঐচ্ছিক)</span><textarea name="note" rows="3">${esc(x.note || '')}</textarea></label>`, async f => {
        const times = f.times.split('\n').map(z => z.trim()).filter(z => /^\d{1,2}:\d{2}(:\d{2})?$/.test(z)).map(z => { const p = z.split(':'); return String(+p[0]).padStart(2, '0') + ':' + p[1] + ':' + (p[2] || '00') }).sort();
        save('staffAtt', `${date}_${sid}`, { date, staffId: sid, status: f.status, times: f.status === 'P' ? times : [], inTime: f.status === 'P' && times[0] ? times[0].slice(0, 5) : '', outTime: f.status === 'P' && times.length > 1 ? times[times.length - 1].slice(0, 5) : '', note: (f.note || '').trim() }); setTimeout(() => S.refresh && S.refresh(), 300);
      }) }) };
  /* বিনা-ছুটিতে অনুপস্থিত দিন: মাসের (নিয়োগের পর, গতকাল পর্যন্ত) শুক্র বাদে যে দিন পাঞ্চ/ছুটি নেই */
  window.absentDays = (s, m, recs) => { const n = new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate(), by = Object.fromEntries((recs || []).filter(x => x.staffId === s.id).map(x => [x.date, x])); let c = 0;
    for (let i = 1; i <= n; i++) { const d = m + '-' + String(i).padStart(2, '0'); if (d >= today() || isFri(d) || isHol(d) || (s.joinDate && d < s.joinDate)) continue; const x = by[d]; if (x && x.status === 'L') continue; if (x && x.status === 'P' && timesOf(x).length) continue; c++ } return c };

  /* ---- ছুটির আবেদন ---- */
  const LS = { pending: '<span class="pill o">অপেক্ষমাণ</span>', approved: '<span class="pill g">অনুমোদিত</span>', rejected: '<span class="pill r">বাতিল</span>' };
  P.leaves = async () => {
    const sid = S.user.staffId, adm = has('admin');
    const all = adm ? await getAll('leaves') : (sid ? await getAll('leaves', ['staffId', '==', sid]) : []); S._lv = all.sort((a, b) => (b.ts || '').localeCompare(a.ts || ''));
    const stOpts = (S.staff || []).filter(x => x.status !== 'inactive').map(x => [x.id, x.name]);
    const officePanel = adm ? `<div class="panel"><h3>অফিস থেকে ছুটি দিন (শিক্ষক/স্টাফ আবেদন না করলে)</h3><p class="mut">এখানে ছুটি দিলে সাথে সাথে অনুমোদিত হবে এবং ঐ দিনগুলো হাজিরায় "ছুটি" বসবে (বেতন কাটা যাবে না)।</p><form id="lvo"><div class="grid">${SEL('শিক্ষক / স্টাফ', 'staffId', [['', '— বাছাই করুন —'], ...stOpts], '')}${F('শুরুর তারিখ', 'from', today(), 'date', 'required')}${F('শেষ তারিখ', 'to', today(), 'date', 'required')}</div>${F('বদলি ডিউটিতে কে থাকবেন (ঐচ্ছিক)', 'substitute', '')}${TA('কারণ', 'reason', '', 'required')}<button class="btn pri">ছুটি দিন</button></form></div>` : '';
    main().innerHTML = officePanel + (sid ? `<div class="panel"><h3>নতুন ছুটির আবেদন</h3><form id="lvf"><div class="grid">${F('শুরুর তারিখ', 'from', today(), 'date', 'required')}${F('শেষ তারিখ', 'to', today(), 'date', 'required')}</div>${F('বদলি ডিউটিতে কে থাকবেন (ঐচ্ছিক)', 'substitute', '')}${TA('কারণ', 'reason', '', 'required')}<button class="btn pri">আবেদন জমা দিন</button></form></div>` : (adm ? '' : '<div class="panel">আপনার অ্যাকাউন্ট কোনো স্টাফ প্রোফাইলের সাথে যুক্ত নয়। অ্যাডমিনের সাথে যোগাযোগ করুন।</div>')) +
      `<div class="panel"><h3>${adm ? 'সব আবেদন' : 'আমার আবেদন'}</h3>${TB('lvt', [...(adm ? ['নাম'] : []), 'শুরু', 'শেষ', 'কারণ', 'বদলি ডিউটি', 'অবস্থা', ...(adm ? ['~'] : [])], S._lv.map(l => [...(adm ? [esc(l.staffName || staffName(l.staffId))] : []), fmtDate(l.from), fmtDate(l.to), `<div style="white-space:normal;max-width:260px">${esc(l.reason || '')}</div>`, esc(l.substitute || '—'), (LS[l.status] || '') + (l.byOffice ? ' <span class="pill">অফিস থেকে</span>' : ''), ...(adm ? [l.status === 'pending' ? `~<button class="btn sm" data-act="lvOk" data-id="${l.id}">✔ অনুমোদন</button> <button class="btn sm red" data-act="lvNo" data-id="${l.id}">✕ বাতিল</button>` : '~'] : [])]))}</div>`;
    const fo = $('#lvo'); if (fo) fo.onsubmit = e => { e.preventDefault(); const d = fd(fo); if (!d.staffId) return toast('শিক্ষক/স্টাফ বাছাই করুন', 1); if (d.to < d.from) return toast('শেষ তারিখ আগে হতে পারে না', 1);
      const st = (S.staff || []).find(x => x.id === d.staffId); if (!st) return toast('স্টাফ পাওয়া যায়নি', 1);
      const now = new Date().toISOString(); save('leaves', null, { staffId: d.staffId, staffName: st.name, from: d.from, to: d.to, reason: d.reason, substitute: (d.substitute || '').trim(), status: 'approved', byOffice: true, appliedBy: S.user.name, decidedBy: S.user.name, decidedAt: now, ts: now });
      markLeave(d.staffId, d.from, d.to, 'অফিস থেকে ছুটি: ' + st.name); toast('ছুটি দেওয়া হয়েছে, হাজিরায় বসেছে'); setTimeout(() => P.leaves(), 700) };
    const f = $('#lvf'); if (f) f.onsubmit = e => { e.preventDefault(); const d = fd(f); if (d.to < d.from) return toast('শেষ তারিখ আগে হতে পারে না', 1); save('leaves', null, { staffId: sid, staffName: S.user.name, from: d.from, to: d.to, reason: d.reason, substitute: (d.substitute || '').trim(), status: 'pending', ts: new Date().toISOString() }); toast('আবেদন জমা হয়েছে'); setTimeout(() => P.leaves(), 700) };
  };
  const markLeave = (staffId, from, to, label) => { const items = []; for (let t = new Date(from + 'T00:00:00'), i = 0; tzDate(t) <= to && i < 90; t.setDate(t.getDate() + 1), i++) items.push({ id: `${tzDate(t)}_${staffId}`, data: { date: tzDate(t), staffId, status: 'L' } }); saveMany('staffAtt', items, label) };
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
    const html = `<div class="cards"><div class="card"><div class="n">${bn(timesOf(td).length)}</div><div class="l">আজকের পাঞ্চ</div></div><div class="card"><div class="n">${bn(c.P)}</div><div class="l">এ মাসে উপস্থিত</div></div><div class="card ${c.A ? 'red' : ''}"><div class="n">${bn(c.A)}</div><div class="l">অনুপস্থিত</div></div><div class="card"><div class="n">${bn(c.L)}</div><div class="l">ছুটি</div></div></div>
     <div class="panel"><h3>এ মাসের আমার হাজিরা</h3>${TB('tdt', ['তারিখ', 'অবস্থা', 'পাঞ্চ সময়'], mine.map(a => [fmtDate(a.date), ATT_L[a.status] || '', timesOf(a).map(t12s).join(', ') || '—']))}</div>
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
    const carry = v.carryOv !== undefined ? num(v.carryOv) : (pv ? Math.max(0, num(pv.net) + num(pv.carry) - (sumBy(ppays)[s.id] || 0)) : 0);
    const fixedPart = s.salaryType === 'perClass' ? 0 : (s.salaryType === 'mixed' ? num(s.fixedPay) : (s.fixedPay !== undefined && s.fixedPay !== '' ? num(s.fixedPay) : num(s.rate)));
    const absN = absentDays(s, m, PR.sa), autoAbs = Math.round(fixedPart / 30 * absN);
    return { v, cls, absN, autoAbs, ot: num(v.ot), abs: v.abs !== undefined ? num(v.abs) : autoAbs, base: v.base !== undefined ? num(v.base) : calc, carry, paid: sumBy(pays)[s.id] || 0, mine: pays.filter(p => p.staffId === s.id) };
  }
  function drawPay() {
    const { m, sa } = PR; const absd = {}; sa.filter(x => x.status === 'A' && !isFri(x.date)).forEach(x => absd[x.staffId] = (absd[x.staffId] || 0) + 1);
    const rows = S.staff.filter(s => s.status !== 'inactive').map(s => {
      const d = payData(s), inp = (k, val) => `<input type="number" class="pi" data-k="${k}" value="${num(val)}" style="width:90px">`;
      return `<tr data-sid="${s.id}" data-carry="${d.carry}" data-paid="${d.paid}"><td>${esc(s.name)}<div class="mut" style="font-size:12px">${esc(s.post || '')}</div></td><td>${SAL[s.salaryType] || ''}${s.salaryType === 'perClass' || s.salaryType === 'mixed' ? ' (' + bn(d.cls) + ' ক্লাস)' : ''}${absd[s.id] ? `<div class="mut" style="font-size:12px">ছুটি ছাড়া অনুপস্থিত ${bn(absd[s.id])} দিন</div>` : ''}</td><td>${inp('base', d.base)}</td><td>${inp('ot', d.ot)}</td><td>${inp('bonus', d.v.bonus)}</td><td>${inp('abs', d.abs)}${d.absN ? `<div class="mut" style="font-size:11px">স্বয়ংক্রিয়: ${bn(d.absN)} দিন অনুপস্থিত। না কাটতে চাইলে ০ দিন</div>` : ''}</td><td>${inp('adv', d.v.adv)}</td><td>${inp('ded', d.v.ded)}</td><td>${d.carry ? money(d.carry) : '—'}${d.v.carryOv !== undefined ? '<div class="mut" style="font-size:11px">হাতে দেওয়া</div>' : ''}<div class="np"><button class="btn sm" data-act="payOpen">✎ আগের বকেয়া</button></div></td><td class="pay"><b></b></td><td>${money(d.paid)}</td><td class="rem"><b></b></td><td class="np"><button class="btn sm" data-act="paySave">সেভ</button> <button class="btn sm" data-act="payAdd">💵 পেমেন্ট</button> <button class="btn sm" data-act="slip">স্লিপ</button></td></tr>`;
    }).join('');
    $('#pout').innerHTML = TBAR('pt', 'বেতন শিট - ' + monthName(m)) + `<p class="mut">"সেভ" চেপে হিসাব রাখুন, তারপর "পেমেন্ট" দিয়ে এক বা একাধিক কিস্তিতে টাকা দিন। যা বাকি থাকবে তা পরের মাসের শিটে নিজে থেকে যোগ হবে। ছুটি ছাড়া যেসব কর্মদিবসে (শুক্র বাদে) পাঞ্চ নেই, সেগুলোর কর্তন (ফিক্সড বেতন ÷ ৩০ × দিন) নিজে থেকে বসে। ওভারটাইম ও অন্যান্য হিসাব আপনি নিজে ঘরে বসান; পরে মাফ করতে চাইলে ওই ঘরে ০ লিখে "সেভ" দিন।</p><div class="tw"><table id="pt"><thead><tr><th>নাম</th><th>ধরন</th><th>মূল বেতন</th><th>ওভারটাইম</th><th>বোনাস</th><th>অনুপস্থিতি কর্তন</th><th>অগ্রিম কর্তন</th><th>অন্য কর্তন</th><th>আগের বাকি</th><th>মোট প্রদেয়</th><th>প্রদত্ত</th><th>বাকি</th><th class="np"></th></tr></thead><tbody>${rows}</tbody><tfoot><tr><td colspan="9">মোট</td><td id="pt1"></td><td id="pt2"></td><td id="pt3"></td><td class="np"></td></tr></tfoot></table></div>`;
    const calc = tr => { const g = k => num($(`[data-k=${k}]`, tr).value); const net = g('base') + g('ot') + g('bonus') - g('abs') - g('adv') - g('ded'), pay = net + num(tr.dataset.carry), rem = pay - num(tr.dataset.paid); $('.pay b', tr).textContent = money(pay); $('.rem b', tr).textContent = money(rem); return [pay, num(tr.dataset.paid), rem] };
    const all = () => { let a = 0, b = 0, c = 0; $$('#pt tbody tr').forEach(tr => { const [x, y, z] = calc(tr); a += x; b += y; c += z }); $('#pt1').textContent = money(a); $('#pt2').textContent = money(b); $('#pt3').textContent = money(c) };
    $('#pt').oninput = all; all();
  }
  const payVals = tr => { const g = k => num($(`[data-k=${k}]`, tr).value); const r = { month: PR.m, staffId: tr.dataset.sid, base: g('base'), ot: g('ot'), bonus: g('bonus'), abs: g('abs'), adv: g('adv'), ded: g('ded'), carry: num(tr.dataset.carry) }; r.net = r.base + r.ot + r.bonus - r.abs - r.adv - r.ded; return r };
  /* সফটওয়্যার চালুর আগের (বা যেকোনো) বকেয়া বেতন হাতে বসানো */
  A.payOpen = (d, el) => {
    const tr = el.closest('tr'), sid = tr.dataset.sid, cur = num(tr.dataset.carry);
    modal('আগের বকেয়া বেতন: ' + esc(staffName(sid)) + ' — ' + monthName(PR.m), `<p class="mut">এই মাসের শিটে যে বকেয়া আগে থেকে যোগ হবে সেটা লিখুন (যেমন সফটওয়্যার চালুর আগের মাসের বাকি)। ০ দিলে কোনো বকেয়া থাকবে না। পরের মাসগুলোতে বাকি নিজে থেকে চলতে থাকবে।</p>${F('আগের বকেয়া (৳)', 'amt', cur, 'number', 'min="0" required')}`,
      async f => { const amt = num(f.amt), id = `${PR.m}_${sid}`; save('payroll', id, { month: PR.m, staffId: sid, carryOv: amt, carry: amt }); const i = PR.saved.findIndex(x => x.staffId === sid); if (i >= 0) PR.saved[i] = { ...PR.saved[i], carryOv: amt, carry: amt }; else PR.saved.push({ id, month: PR.m, staffId: sid, carryOv: amt, carry: amt }); drawPay(); toast('আগের বকেয়া বসানো হয়েছে') });
  };
  A.paySave = (d, el) => { const r = payVals(el.closest('tr')); save('payroll', `${r.month}_${r.staffId}`, r); const i = PR.saved.findIndex(x => x.staffId === r.staffId); if (i >= 0) PR.saved[i] = { ...PR.saved[i], ...r }; else PR.saved.push(r); toast('বেতন সেভ হয়েছে') };
  A.payAdd = (d, el) => {
    const tr = el.closest('tr'), r = payVals(tr), sid = r.staffId, due = r.net + r.carry - num(tr.dataset.paid); A.paySave(d, el);
    const mine = () => PR.pays.filter(p => p.staffId === sid);
    modal('বেতন পেমেন্ট: ' + esc(staffName(sid)), `<div class="cards"><div class="card"><div class="n">${money(r.net + r.carry)}</div><div class="l">মোট প্রদেয়</div></div><div class="card"><div class="n">${money(num(tr.dataset.paid))}</div><div class="l">এ পর্যন্ত দেওয়া</div></div><div class="card ${due > 0 ? 'red' : ''}"><div class="n">${money(due)}</div><div class="l">বাকি</div></div></div>${mine().length ? TB('pph', ['তারিখ', 'পরিমাণ', 'নোট'], mine().map(p => [fmtDate(p.date), money(p.amount), esc(p.note || '')])) : ''}<div class="grid" style="margin-top:10px">${F('এখন কত দিচ্ছেন', 'amount', Math.max(0, due), 'number', 'required min="1"')}${F('তারিখ', 'date', today(), 'date')}${F('নোট', 'note')}</div>`,
      async f => { if (num(f.amount) <= 0) throw new Error('পরিমাণ দিন'); const row = { staffId: sid, month: PR.m, date: f.date, amount: num(f.amount), note: f.note, by: S.user.name }; row.id = save('salaryPayments', null, row); PR.pays.push(row); drawPay(); toast('পেমেন্ট সংরক্ষিত'); }, { saveText: 'পেমেন্ট দিন' });
  };
  A.slip = (d, el) => {
    const tr = el.closest('tr'), r = payVals(tr), s = byId(S.staff, r.staffId), mine = PR.pays.filter(p => p.staffId === r.staffId).sort((a, b) => a.date.localeCompare(b.date)), paid = mine.reduce((a, p) => a + num(p.amount), 0);
    printHtml(centerHead('বেতন পে-স্লিপ - ' + monthName(r.month)) + `<div class="slip"><p>নাম: <b>${esc(s.name)}</b> · পদবি: ${esc(s.post || '')} · বিষয়: ${esc(s.subject || '')}</p><table style="width:100%"><tr><td>মূল বেতন</td><td>${money(r.base)}</td></tr><tr><td>ওভারটাইম</td><td>${money(r.ot)}</td></tr><tr><td>বোনাস</td><td>${money(r.bonus)}</td></tr><tr><td>ছুটি ছাড়া অনুপস্থিতির কর্তন</td><td>− ${money(r.abs)}</td></tr><tr><td>অগ্রিম কর্তন</td><td>− ${money(r.adv)}</td></tr><tr><td>অন্যান্য কর্তন</td><td>− ${money(r.ded)}</td></tr><tr><td>এ মাসের নিট</td><td>${money(r.net)}</td></tr><tr><td>আগের মাসের বাকি</td><td>+ ${money(r.carry)}</td></tr><tr><th>মোট প্রদেয়</th><th>${money(r.net + r.carry)}</th></tr>${mine.map(p => `<tr><td>পরিশোধ (${fmtDate(p.date)}) ${esc(p.note || '')}</td><td>− ${money(p.amount)}</td></tr>`).join('')}<tr><th>বাকি</th><th>${money(r.net + r.carry - paid)}</th></tr></table>${sigBlock('গ্রহীতার স্বাক্ষর', 'অনুমোদনকারী')}</div>`);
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
