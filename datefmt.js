'use strict';
(window.__parts = window.__parts || []).push('datefmt.js');
/* datefmt.js: সব তারিখের ঘরে dd/mm/yyyy (দিন/মাস/বছর) ক্রমে দেখানো — ইংরেজি সংখ্যাতেই */
(() => {
  const st = document.createElement('style');
  st.textContent = '.dfw{position:relative;max-width:100%}.dfw.blk{display:block;width:100%}.dfw.inl{display:inline-block;vertical-align:bottom}.dfw input{color:transparent!important}.dfw input::-webkit-datetime-edit{color:transparent}.dfw input:focus{color:transparent}.dfo{position:absolute;left:0;top:0;bottom:0;display:flex;align-items:center;pointer-events:none;color:var(--t,#222);white-space:nowrap;overflow:hidden;right:34px}.dfo.ph{color:#888}';
  document.head.appendChild(st);
  const fmt = v => { if (!v) return 'dd/mm/yyyy'; const p = String(v).split('-'); return p[2] + '/' + p[1] + '/' + p[0] };
  const wrap = i => {
    if (i.dataset.df || !i.offsetWidth || i.closest('.dfw')) return;
    const cs = getComputedStyle(i), par = i.parentElement, full = i.offsetWidth >= par.clientWidth * 0.85, w = document.createElement('span');
    w.className = 'dfw ' + (full ? 'blk' : 'inl'); if (!full) w.style.width = i.offsetWidth + 'px';
    par.insertBefore(w, i); w.appendChild(i); i.style.width = '100%'; i.dataset.df = '1';
    const o = document.createElement('span'); o.className = 'dfo'; o.style.cssText = `padding-left:${parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth)}px;font:${cs.font}`; w.appendChild(o); i._dfo = o;
    i.addEventListener('click', () => { try { i.showPicker && i.showPicker() } catch (_) {} });
  };
  const sync = () => document.querySelectorAll('input[type=date]').forEach(i => { wrap(i); if (i._dfo) { const t = fmt(i.value); if (i._dfo.textContent !== t) { i._dfo.textContent = t; i._dfo.classList.toggle('ph', !i.value) } } });
  setInterval(sync, 350);
})();
