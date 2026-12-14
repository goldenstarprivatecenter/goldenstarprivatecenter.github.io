// সংস্করণ: প্রতিবার আপডেটে এটি বদলাবে
window.APP_VER = 'v5.3 · ১৪-১২-২০২৬ (সকাল ১১:১৫)';
document.addEventListener('DOMContentLoaded', () => {
  const t = document.createElement('div'); t.id = 'verTag'; t.textContent = 'সংস্করণ ' + window.APP_VER;
  t.style.cssText = 'position:fixed;right:8px;bottom:6px;font-size:11px;color:#888;background:rgba(255,255,255,.85);padding:2px 6px;border-radius:6px;z-index:5;pointer-events:none';
  document.body.appendChild(t);
});
