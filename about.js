'use strict';
(window.__parts = window.__parts || []).push('about.js');
/* ===== অ্যাপ সম্পর্কে: তথ্য আসে window.APP_ABOUT (version.js) থেকে ===== */
(() => {
  const AB = window.APP_ABOUT || {}, CR = AB.creator || {};
  const E = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const okUrl = u => /^(https?:|mailto:|tel:)/i.test(String(u || '').trim());
  const SV = {
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    code: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8zM7.5 8.5h.01"/>',
    cal: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>',
    wa: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'
  };
  const svg = (k, size) => k === 'fb'
    ? `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H8v3h2.6V21z"/></svg>`
    : `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SV[k] || SV.link}</svg>`;
  const COL = { fb: '#1877f2', wa: '#25d366' };

  const css = document.createElement('style');
  css.textContent = `
#aboutWrap{text-align:center;padding:0 16px 24px}
#aboutBtn{display:inline-flex;align-items:center;gap:12px;margin:22px 0 10px;padding:10px 26px 10px 18px;border:0;border-radius:999px;cursor:pointer;color:#fff;font-weight:700;text-align:left;background:linear-gradient(135deg,#0f6b4f,#1e9e60);box-shadow:0 4px 14px #0f6b4f55;animation:aboutPulse 2.6s ease-out infinite}
#aboutBtn small{display:block;font-size:.78em;font-weight:400;opacity:.85}
#aboutBtn b{display:block;font-size:1.02em}
@keyframes aboutPulse{0%{box-shadow:0 4px 14px #0f6b4f55,0 0 0 0 #1e9e6a99}70%{box-shadow:0 4px 14px #0f6b4f55,0 0 0 14px #1e9e6a00}100%{box-shadow:0 4px 14px #0f6b4f55,0 0 0 0 #1e9e6a00}}
@media(prefers-reduced-motion:reduce){#aboutBtn{animation:none}}
#aboutOv{position:fixed;inset:0;background:#0008;z-index:1000;display:flex;align-items:center;justify-content:center;padding:14px}
#aboutOv[hidden]{display:none!important}
.abCard{background:#fff;width:100%;max-width:380px;border-radius:16px;box-shadow:0 12px 40px #0006;max-height:90vh;overflow-y:auto;color:#1b2523}
.abHead{background:linear-gradient(135deg,#0f6b4f,#1e9e60);color:#fff;text-align:center;padding:22px 16px 18px;border-radius:16px 16px 0 0}
.abIc{width:64px;height:64px;border-radius:50%;background:#fff3;display:flex;align-items:center;justify-content:center;margin:0 auto 10px}
.abHead .l{font-size:.9em;opacity:.9}
.abHead .n{font-size:1.35em;font-weight:700;margin-top:2px}
.abHead .bio{font-size:.85em;opacity:.9;margin-top:4px}
.abBody{padding:14px 16px 16px}
.abH{font-size:.8em;color:#6b7a76;font-weight:600;margin:6px 0 8px}
.abLink{display:flex;align-items:center;gap:12px;border:1px solid #d9e1de;border-radius:12px;padding:10px 12px;margin-bottom:8px;text-decoration:none;color:inherit}
.abLink:hover{background:#f4f8f6}
.abBox{width:40px;height:40px;border-radius:10px;display:flex;align-items:center;justify-content:center;color:#fff;flex-shrink:0}
.abLink b,.abRow b{display:block}
.abLink small,.abRow small{display:block;color:#6b7a76;font-size:.8em}
.abRow{display:flex;align-items:center;gap:12px;margin-bottom:8px}
.abClose{display:block;margin:14px auto 0;padding:9px 26px;border:1px solid #d9e1de;background:#fff;border-radius:999px;cursor:pointer}
@media print{#aboutWrap,#aboutOv{display:none!important}}`;
  document.head.appendChild(css);

  /* নিচের বোতাম (#wrap এর ভেতরে, তাই লগইন পাতায় দেখা যায় না) */
  const wrap = document.createElement('div'); wrap.id = 'aboutWrap';
  wrap.innerHTML = `<button type="button" id="aboutBtn" aria-label="অ্যাপ সম্পর্কে" data-act="aboutApp">${svg('info', 26)}<span><b>অ্যাপ সম্পর্কে</b><small>নির্মাতা ও যোগাযোগ</small></span></button>`;
  const mainEl = document.getElementById('main'); if (mainEl && mainEl.parentNode) mainEl.parentNode.appendChild(wrap);

  const ov = document.createElement('div'); ov.id = 'aboutOv'; ov.hidden = true; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'অ্যাপ সম্পর্কে');
  document.body.appendChild(ov);

  const build = () => {
    const links = (Array.isArray(CR.links) ? CR.links : []).filter(l => l && okUrl(l.u) && (l.t || l.s));
    const head = `<div class="abHead"><div class="abIc">${svg('code', 32)}</div>${CR.lead ? `<div class="l">${E(CR.lead)}</div>` : ''}<div class="n">${E(CR.name || AB.appName || '')}</div>${CR.bio ? `<div class="bio">${E(CR.bio)}</div>` : ''}</div>`;
    const contact = links.length ? `<div class="abH">যোগাযোগ করতে নিচে চাপুন</div>` + links.map(l => `<a class="abLink" href="${E(l.u.trim())}" target="_blank" rel="noopener noreferrer"><span class="abBox" style="background:${COL[l.i] || '#0f6b4f'}">${svg(l.i, 22)}</span><span><b>${E(l.t || '')}</b>${l.s ? `<small>${E(l.s)}</small>` : ''}</span></a>`).join('') : '';
    const rows = [AB.ver ? ['tag', 'সংস্করণ', AB.ver, '#0f6b4f'] : null, AB.date ? ['cal', 'সর্বশেষ আপডেট', AB.date, '#d98a00'] : null].filter(Boolean);
    const info = rows.length ? `<div class="abH" style="margin-top:14px">অ্যাপের তথ্য</div>` + rows.map(r => `<div class="abRow"><span class="abBox" style="background:${r[3]}">${svg(r[0], 22)}</span><span><small>${E(r[1])}</small><b>${E(r[2])}</b></span></div>`).join('') : '';
    ov.innerHTML = `<div class="abCard">${head}<div class="abBody">${contact}${info}<button type="button" class="abClose" id="abX">বন্ধ করুন</button></div></div>`;
  };
  const open = () => { build(); ov.hidden = false; const x = document.getElementById('abX'); if (x) x.focus() };
  const close = () => { ov.hidden = true };
  window.closeAbout = close;
  ov.addEventListener('click', e => { if (e.target === ov || e.target.id === 'abX') close() });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !ov.hidden) close() });
  A.aboutApp = () => { document.body.classList.remove('menu'); ov.hidden ? open() : close() };

  /* বিদ্যমান সাইড-মেনুতে একই নামে আইটেম */
  const _bm = buildMenu;
  buildMenu = function () {
    _bm();
    const s = document.getElementById('side'); if (!s) return;
    const a = document.createElement('a'); a.setAttribute('data-act', 'aboutApp'); a.innerHTML = `<span style="display:inline-block;vertical-align:-5px;margin-right:6px">${svg('info', 20)}</span>অ্যাপ সম্পর্কে`; s.appendChild(a);
  };
  /* লগইন পাতা দেখালে কার্ড বন্ধ */
  if (typeof showLogin === 'function') { const _sl = showLogin; showLogin = function (m) { close(); return _sl(m) } }
})();
