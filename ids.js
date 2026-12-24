'use strict';
(window.__parts = window.__parts || []).push('ids.js');
/* ids.js: স্টাফ আইডি কার্ড, শিক্ষকের "আমার তথ্য", পুরনো আইডিতে S/T যোগ, Excel এক্সপোর্ট/ইমপোর্ট (শিক্ষার্থী ও স্টাফ) */
(() => {
  const lid = x => String(x || '').trim().toLowerCase().replace(/\s+/g, '');
  const B2E = s => String(s ?? '').replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d));
  const phonePw = st => { for (const v of [st.guardianPhone, st.phone]) { const p = String(v || '').replace(/\D/g, ''); if (p.length >= 6) return p } return '' };

  /* ================= স্টাফ আইডি কার্ড ================= */
  window.staffCardHtml = s => {
    const st = S.settings, id = s.tId || '';
    return `<div class="idc"><div class="idh">${st.logo ? `<img src="${st.logo}" style="height:16px;width:auto;border:0;vertical-align:middle;margin-right:4px">` : ''}<b>${esc(st.name || '')}</b></div>
     <div class="idb" style="padding:4px 6px">${s.photo ? `<img src="${s.photo}" style="width:20mm;height:24mm">` : '<div style="width:20mm;height:24mm;border:1px solid #999"></div>'}<div><b style="font-size:13px">${esc(s.name)}</b><br>আইডি: ${esc(id)}<br>পদবি: ${esc(s.post || '')}<br>মোবাইল: ${esc(s.phone || '')}</div></div>
     <div style="padding:0 10px">${id && window.__barcodeSvg ? window.__barcodeSvg(id, '7mm') : ''}<div style="text-align:center;font-size:9px;letter-spacing:2px;line-height:1.2">${esc(id)}</div></div></div>`;
  };
  A.staffCard = d => { const s = byId(S.staff, d.id); if (s) printHtml(`<div class="cardgrid">${staffCardHtml(s)}</div>`, 'স্টাফ আইডি কার্ড') };
  A.staffCardsAll = () => { const l = S.staff.filter(s => s.status !== 'inactive'); if (!l.length) return toast('তালিকা খালি', 1); printHtml(`<div class="cardgrid">${l.map(staffCardHtml).join('')}</div>`, 'স্টাফ আইডি কার্ড') };

  /* ================= শিক্ষক/স্টাফের "আমার তথ্য" ================= */
  MENU.push(['myinfo', '🪪', 'আমার তথ্য', ['teacher', 'senior_teacher', 'staff']]);
  P.myinfo = async () => {
    const sid = S.user && S.user.staffId; if (!sid) { main().innerHTML = '<div class="panel">আপনার অ্যাকাউন্টে স্টাফ তথ্য যুক্ত নেই। অফিসে যোগাযোগ করুন।</div>'; return }
    let s; try { const d = await col('staff').doc(sid).get(); if (!d.exists) throw 0; s = { id: sid, ...d.data() } } catch (e) { main().innerHTML = '<div class="panel">তথ্য পাওয়া যায়নি। অফিসে যোগাযোগ করুন।</div>'; return }
    const row = (k, v) => v ? `<tr><th style="width:38%;text-align:left">${k}</th><td style="text-align:left">${v}</td></tr>` : '';
    main().innerHTML = `<div class="panel" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">${s.photo ? `<img src="${s.photo}" style="width:90px;height:110px;object-fit:cover;border-radius:8px">` : ''}<div><h2 style="margin:0">${esc(s.name)}</h2><div class="mut">আইডি: ${esc(s.tId || '—')}${s.post ? ' · ' + esc(s.post) : ''}</div></div></div>
     <div class="panel"><h3>আমার তথ্য</h3><div class="tw"><table><tbody>${row('নাম', esc(s.name))}${row('স্টাফ আইডি', esc(s.tId || ''))}${row('পদবি', esc(s.post || ''))}${row('মোবাইল', esc(s.phone || ''))}${row('নিয়োগের তারিখ', s.joinDate ? fmtDate(s.joinDate) : '')}${row('ঠিকানা', esc(s.address || ''))}</tbody></table></div>
     <p class="mut" style="margin-top:8px">কোনো তথ্য ভুল থাকলে বা ছবি বদলাতে হলে অফিসকে জানান, তাঁরা সংশোধন করবেন।</p>
     <div class="bar"><button class="btn" id="myCard">🪪 আমার আইডি কার্ড দেখুন / প্রিন্ট</button></div></div>`;
    $('#myCard').onclick = () => printHtml(`<div class="cardgrid">${staffCardHtml(s)}</div>`, 'আইডি কার্ড');
  };

  /* ================= ZIP / XLSX (কোনো লাইব্রেরি ছাড়া) ================= */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 } return b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = t[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0 } })();
  const enc = new TextEncoder();
  function zipStore(files) {
    const parts = [], cen = []; let off = 0;
    const u16 = n => [n & 255, (n >> 8) & 255], u32 = n => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255];
    files.forEach(([name, text]) => {
      const nm = enc.encode(name), data = enc.encode(text), crc = CRC(data);
      const lh = new Uint8Array([0x50, 0x4b, 3, 4, 20, 0, 0, 8, 0, 0, 0, 0, 0x21, 0, ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(nm.length), 0, 0]);
      parts.push(lh, nm, data);
      cen.push(new Uint8Array([0x50, 0x4b, 1, 2, 20, 0, 20, 0, 0, 8, 0, 0, 0, 0, 0x21, 0, ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(nm.length), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...u32(off)]), nm);
      off += lh.length + nm.length + data.length;
    });
    const cl = cen.reduce((a, b) => a + b.length, 0);
    const end = new Uint8Array([0x50, 0x4b, 5, 6, 0, 0, 0, 0, ...u16(files.length), ...u16(files.length), ...u32(cl), ...u32(off), 0, 0]);
    return new Blob([...parts, ...cen, end], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  const X = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  const colName = i => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26) } return s };
  function sheetXml(rows, widths) {
    const cols = widths ? `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>` : '';
    const body = rows.map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => {
      if (v === '' || v == null) return '';
      const ref = colName(ci) + (ri + 1), st = ri === 0 ? ' s="1"' : '';
      return typeof v === 'number' ? `<c r="${ref}"${st}><v>${v}</v></c>` : `<c r="${ref}"${st} t="inlineStr"><is><t xml:space="preserve">${X(v)}</t></is></c>`;
    }).join('')}</row>`).join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>${cols}<sheetData>${body}</sheetData></worksheet>`;
  }
  function makeXlsx(sheets) { /* sheets: [{name, rows, widths}] */
    const f = [
      ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
      ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${X(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
      ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0F6B4F"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
      ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s.rows, s.widths)])
    ];
    return zipStore(f);
  }
  function saveBlob(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove() }, 500) }

  async function inflateRaw(u8) { const s = new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw')); return new Uint8Array(await new Response(s).arrayBuffer()) }
  async function unzip(buf) {
    const u = new Uint8Array(buf), dv = new DataView(buf); let e = u.length - 22;
    while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('ফাইলটি সঠিক Excel (.xlsx) ফাইল নয়');
    const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const out = {}, dec = new TextDecoder();
    for (let i = 0; i < n; i++) {
      const method = dv.getUint16(p + 10, true), csz = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
      const name = dec.decode(u.subarray(p + 46, p + 46 + nl)); p += 46 + nl + el + cl;
      const ds = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true), raw = u.subarray(ds, ds + csz);
      out[name] = { method, raw };
    }
    out.get = async name => { const f = out[name]; if (!f) return null; const d = f.method === 0 ? f.raw : await inflateRaw(f.raw); return dec.decode(d) };
    return out;
  }
  const xmlDoc = t => new DOMParser().parseFromString(t, 'application/xml');
  const byTag = (n, t) => Array.from(n.getElementsByTagNameNS('*', t));
  async function readXlsx(buf) {
    const z = await unzip(buf);
    const wb = xmlDoc(await z.get('xl/workbook.xml') || ''), rels = xmlDoc(await z.get('xl/_rels/workbook.xml.rels') || '');
    const sh = byTag(wb, 'sheet')[0]; if (!sh) throw new Error('শিটে কিছু পাওয়া যায়নি');
    const rid = sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || sh.getAttribute('r:id');
    const rel = byTag(rels, 'Relationship').find(r => r.getAttribute('Id') === rid); let target = rel ? rel.getAttribute('Target') : 'worksheets/sheet1.xml';
    target = target.replace(/^\//, ''); if (!target.startsWith('xl/')) target = 'xl/' + target;
    const shared = []; const ss = await z.get('xl/sharedStrings.xml'); if (ss) byTag(xmlDoc(ss), 'si').forEach(si => shared.push(byTag(si, 't').map(t => t.textContent).join('')));
    const sx = await z.get(target); if (!sx) throw new Error('শিট পড়া যায়নি');
    const rows = [];
    byTag(xmlDoc(sx), 'row').forEach(r => {
      const arr = [];
      byTag(r, 'c').forEach(c => {
        const ref = c.getAttribute('r') || '', m = /^([A-Z]+)/.exec(ref); let ci = 0; if (m) for (const ch of m[1]) ci = ci * 26 + ch.charCodeAt(0) - 64; ci = Math.max(ci - 1, 0);
        const t = c.getAttribute('t'), v = byTag(c, 'v')[0], is = byTag(c, 'is')[0]; let val = '';
        if (t === 's') val = shared[+(v ? v.textContent : 0)] || ''; else if (t === 'inlineStr') val = is ? byTag(is, 't').map(x => x.textContent).join('') : ''; else if (v) val = t === 'str' || t === 'b' || t === 'e' ? v.textContent : (isNaN(+v.textContent) ? v.textContent : +v.textContent);
        arr[ci] = val;
      });
      rows.push(arr);
    });
    return rows;
  }
  function parseCsv(text) {
    text = text.replace(/^\uFEFF/, ''); const rows = []; let r = [], f = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++ } else q = false } else f += c }
      else if (c === '"') q = true; else if (c === ',') { r.push(f); f = '' } else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; r.push(f); rows.push(r); r = []; f = '' } else f += c;
    }
    if (f !== '' || r.length) { r.push(f); rows.push(r) } return rows;
  }
  async function readSheetFile(file) {
    const buf = await file.arrayBuffer();
    if (/\.csv$/i.test(file.name)) return parseCsv(new TextDecoder().decode(buf));
    if (typeof DecompressionStream === 'undefined') throw new Error('এই ব্রাউজারে Excel পড়া যাচ্ছে না। Chrome আপডেট করুন, অথবা ফাইলটি CSV করে দিন');
    return readXlsx(buf);
  }
  const toObjs = rows => { const hi = rows.findIndex(r => r && r.some(x => String(x ?? '').trim() !== '')); if (hi < 0) return []; const h = rows[hi].map(x => String(x ?? '').trim()); return rows.slice(hi + 1).map((r, i) => { const o = { _row: hi + i + 2 }; h.forEach((k, j) => { if (k) o[k] = r[j] ?? '' }); return o }).filter(o => Object.keys(o).some(k => k !== '_row' && String(o[k]).trim() !== '')) };

  /* ---- মান পরিষ্কার ---- */
  const cl = v => String(v ?? '').trim();
  const fixPhone = v => { let p = B2E(cl(v)).replace(/\D/g, ''); if (p.length === 10 && p[0] === '1') p = '0' + p; if (p.length === 13 && p.startsWith('880')) p = '0' + p.slice(3); return p };
  const fixDate = v => {
    if (v === '' || v == null) return '';
    if (typeof v === 'number' && v > 20000 && v < 80000) { const d = new Date(Math.round((v - 25569) * 864e5)); return d.toISOString().slice(0, 10) }
    const s = B2E(cl(v)); let m;
    if ((m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(s))) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
    if ((m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/.exec(s))) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    return '';
  };
  const gradeOf = v => { const n = parseInt(B2E(cl(v)).replace(/\D/g, ''), 10); return GRADES.includes(n) ? n : 0 };
  const stuStatus = v => /নিষ্ক্রিয়|inactive/i.test(cl(v)) ? 'inactive' : 'active';

  /* ================= শিক্ষার্থী: এক্সপোর্ট / টেমপ্লেট ================= */
  const SH = ['আইডি', 'নাম', 'শ্রেণি', 'ব্যাচ', 'রোল', 'অভিভাবকের নাম', 'অভিভাবকের মোবাইল', 'শিক্ষার্থীর মোবাইল', 'স্কুল', 'ভর্তির তারিখ', 'মাসিক ফি', 'ঠিকানা', 'অবস্থা'];
  const SW = [12, 24, 10, 20, 8, 22, 18, 18, 22, 14, 10, 30, 10];
  const stuRow = s => [s.stdId || '', s.name || '', ORDN[s.grade] ? ORDN[s.grade] + ' শ্রেণি' : cl(s.grade), batchName(s.batchId) === '-' ? '' : batchName(s.batchId), num(s.roll) || '', s.guardianName || '', s.guardianPhone || '', s.phone || '', s.school || '', s.admissionDate || '', s.monthlyFee === '' || s.monthlyFee == null ? '' : num(s.monthlyFee), s.address || '', (s.status || 'active') === 'active' ? 'সক্রিয়' : 'নিষ্ক্রিয়'];
  const stuHelp = [['নির্দেশনা — শিক্ষার্থী ইমপোর্ট'],
  ['১. "শিক্ষার্থী" শিটে নিচে নিচে তথ্য লিখুন। প্রথম সারির শিরোনাম বদলাবেন না।'],
  ['২. আইডি ঘর ফাঁকা রাখুন। আপলোডের পর সফটওয়্যার নিজে S দিয়ে আইডি (যেমন S260001) বানাবে।'],
  ['৩. শ্রেণি: ৩ থেকে ১০ (যেমন 3 বা ৩য়)। ব্যাচ: সফটওয়্যারে যে নামে ব্যাচ আছে হুবহু সেই নাম লিখুন।'],
  ['৪. রোল ফাঁকা রাখলে শ্রেণি অনুযায়ী নিজে বসবে (৩য় → ৩০১, ৩০২...)।'],
  ['৫. অভিভাবকের মোবাইল দিন। এটিই শিক্ষার্থীর প্রথম পাসওয়ার্ড হবে। লগইন আইডি = শিক্ষার্থী আইডি।'],
  ['৬. ভর্তির তারিখ ফাঁকা রাখলে আজকের তারিখ বসবে। অবস্থা: সক্রিয় / নিষ্ক্রিয়।'],
  ['৭. আগের এক্সপোর্ট করা ফাইলে আইডি থাকলে সেই শিক্ষার্থীর তথ্য আপডেট হবে, নতুন হবে না। শুধু যে ঘরে কিছু লেখা আছে সেটিই বদলাবে।'],
  ['৮. ছবি এক্সেলে দেওয়া যায় না; ছবি শিক্ষার্থীর এডিট ফর্ম থেকে দিন।']];
  A.xlsStuExp = () => { const l = S.students.slice().sort((a, b) => (a.batchId || '').localeCompare(b.batchId || '') || byRoll(a, b)); saveBlob(makeXlsx([{ name: 'শিক্ষার্থী', rows: [SH, ...l.map(stuRow)], widths: SW }, { name: 'নির্দেশনা', rows: stuHelp, widths: [110] }]), `শিক্ষার্থী_তালিকা_${today()}.xlsx`); toast('Excel ফাইল নামানো হয়েছে') };
  A.xlsStuDemo = () => { const b = (S.batches[0] || {}).name || 'সকাল ব্যাচ'; saveBlob(makeXlsx([{ name: 'শিক্ষার্থী', rows: [SH, ['', 'রহিম উদ্দিন', '৫ম শ্রেণি', b, '', 'করিম উদ্দিন', '01711000000', '', 'রাজশাহী মডেল স্কুল', today(), 500, 'রাজশাহী', 'সক্রিয়'], ['', 'ফাতেমা খাতুন', '৮ম শ্রেণি', b, '', 'আব্দুল জব্বার', '01811000000', '', '', '', 600, '', 'সক্রিয়']], widths: SW }, { name: 'নির্দেশনা', rows: stuHelp, widths: [110] }]), 'শিক্ষার্থী_ইমপোর্ট_নমুনা.xlsx') };

  /* ================= স্টাফ: এক্সপোর্ট / টেমপ্লেট ================= */
  const TH = ['আইডি', 'নাম', 'পদবি', 'মোবাইল', 'ভূমিকা', 'নিয়োগের তারিখ', 'ঠিকানা', 'বেতনের ধরন', 'ফিক্সড বেতন', 'রেট (প্রতি ক্লাস)', 'অবস্থা'];
  const TW = [12, 24, 18, 18, 14, 14, 30, 18, 12, 14, 10];
  const ROLE_BN = { teacher: 'স্টাফ', manager: 'ম্যানেজার', accountant: 'ম্যানেজার', admin: 'এডমিন' };
  const salName = k => ({ fixed: 'ফিক্সড', perClass: 'ক্লাস প্রতি', mixed: 'মিশ্র' }[k] || 'ফিক্সড');
  const salKey = v => { const s = cl(v); return /ক্লাস/.test(s) ? 'perClass' : /মিশ্র/.test(s) ? 'mixed' : 'fixed' };
  const tRow = s => [s.tId || '', s.name || '', s.post || '', s.phone || '', ROLE_BN[s.role] || 'স্টাফ', s.joinDate || '', s.address || '', salName(s.salaryType), s.fixedPay === '' || s.fixedPay == null ? '' : num(s.fixedPay), s.rate === '' || s.rate == null ? '' : num(s.rate), s.status === 'inactive' ? 'নিষ্ক্রিয়' : 'সক্রিয়'];
  const tHelp = [['নির্দেশনা — স্টাফ ইমপোর্ট'],
  ['১. "স্টাফ" শিটে নিচে নিচে তথ্য লিখুন। প্রথম সারির শিরোনাম বদলাবেন না।'],
  ['২. আইডি ঘর ফাঁকা রাখুন। আপলোডের পর সফটওয়্যার নিজে T দিয়ে আইডি (যেমন T260001) বানাবে।'],
  ['৩. মোবাইল নম্বর দিন। এটিই স্টাফের প্রথম পাসওয়ার্ড। লগইন আইডি = স্টাফ আইডি।'],
  ['৪. ভূমিকা: স্টাফ / ম্যানেজার / এডমিন (ম্যানেজার ও এডমিন শুধু এডমিন ইমপোর্ট করতে পারেন; ফাঁকা = স্টাফ)।'],
  ['৫. বেতনের ধরন: ফিক্সড / ক্লাস প্রতি / মিশ্র। ফিক্সড বেতন ও রেট সংখ্যায় লিখুন।'],
  ['৬. আগের এক্সপোর্ট করা ফাইলে আইডি বা একই মোবাইল থাকলে সেই স্টাফের তথ্য আপডেট হবে। আপডেটে ভূমিকা বদলায় না।'],
  ['৭. ছবি এক্সেলে দেওয়া যায় না; ছবি স্টাফের এডিট ফর্ম থেকে দিন।']];
  A.xlsStaffExp = () => { saveBlob(makeXlsx([{ name: 'স্টাফ', rows: [TH, ...S.staff.map(tRow)], widths: TW }, { name: 'নির্দেশনা', rows: tHelp, widths: [110] }]), `স্টাফ_তালিকা_${today()}.xlsx`); toast('Excel ফাইল নামানো হয়েছে') };
  A.xlsStaffDemo = () => saveBlob(makeXlsx([{ name: 'স্টাফ', rows: [TH, ['', 'মো. আলমগীর', 'সহকারী শিক্ষক', '01911000000', 'স্টাফ', today(), 'রাজশাহী', 'ফিক্সড', 8000, '', 'সক্রিয়'], ['', 'নাসরিন সুলতানা', 'শিক্ষিকা', '01611000000', 'স্টাফ', '', '', 'ক্লাস প্রতি', '', 200, 'সক্রিয়']], widths: TW }, { name: 'নির্দেশনা', rows: tHelp, widths: [110] }]), 'স্টাফ_ইমপোর্ট_নমুনা.xlsx');

  /* ================= ইমপোর্ট: প্রিভিউ ও প্রয়োগ ================= */
  const waitFor = async (fn, ms = 6000) => { const t = Date.now(); while (Date.now() - t < ms) { if (fn()) return true; await new Promise(r => setTimeout(r, 150)) } return false };
  const seq = first => { const p = first[0], yy = first.slice(1, 3); let n = +first.slice(3) - 1; return () => p + yy + String(++n).padStart(4, '0') };

  function planStudents(rows) {
    const objs = toObjs(rows), plan = [], errs = []; const nid = seq(nextStdId()), rr = {};
    const byStd = {}; S.students.forEach(s => { if (s.stdId) { const k = String(s.stdId).toUpperCase(); byStd[k] = s; byStd[k.replace(/^S/, '')] = s } });
    objs.forEach(o => {
      const rowNo = o._row, name = cl(o['নাম']); if (!name) return errs.push(`সারি ${rowNo}: নাম নেই`);
      const idRaw = B2E(cl(o['আইডি'])).toUpperCase(), ex = idRaw ? byStd[idRaw] || byStd[idRaw.replace(/^S/, '')] : null;
      if (idRaw && !ex) return errs.push(`সারি ${rowNo} (${name}): আইডি "${idRaw}" সফটওয়্যারে নেই। নতুন হলে আইডি ঘর ফাঁকা রাখুন`);
      const g = cl(o['শ্রেণি']) ? gradeOf(o['শ্রেণি']) : 0; if (cl(o['শ্রেণি']) && !g) return errs.push(`সারি ${rowNo} (${name}): শ্রেণি ৩ থেকে ১০ এর মধ্যে হতে হবে`);
      const bn_ = cl(o['ব্যাচ']); let b = null; if (bn_) { b = S.batches.find(x => cl(x.name).toLowerCase() === bn_.toLowerCase()); if (!b) return errs.push(`সারি ${rowNo} (${name}): ব্যাচ "${bn_}" পাওয়া যায়নি`) }
      const d = {}; const put = (k, v) => { if (v !== '' && v != null) d[k] = v };
      put('name', name); if (g) put('grade', String(g)); if (b) put('batchId', b.id); put('guardianName', cl(o['অভিভাবকের নাম'])); put('guardianPhone', fixPhone(o['অভিভাবকের মোবাইল'])); put('phone', fixPhone(o['শিক্ষার্থীর মোবাইল'])); put('school', cl(o['স্কুল']));
      put('admissionDate', fixDate(o['ভর্তির তারিখ'])); if (cl(o['মাসিক ফি']) !== '') put('monthlyFee', num(B2E(o['মাসিক ফি']))); put('address', cl(o['ঠিকানা'])); if (cl(o['অবস্থা']) !== '') put('status', stuStatus(o['অবস্থা']));
      const rollIn = parseInt(B2E(cl(o['রোল'])), 10);
      if (ex) plan.push({ id: ex.id, data: d, upd: true, name }); else {
        if (!d.grade) return errs.push(`সারি ${rowNo} (${name}): শ্রেণি দিন`); if (!d.batchId) return errs.push(`সারি ${rowNo} (${name}): ব্যাচ দিন`);
        d.roll = rollIn || (rr[d.grade] = rr[d.grade] ? rr[d.grade] + 1 : nextRoll(d.grade)); if (rollIn) rr[d.grade] = Math.max(rr[d.grade] || 0, rollIn);
        d.stdId = nid(); d.admissionDate = d.admissionDate || today(); d.status = d.status || 'active'; d.monthlyFee = d.monthlyFee ?? 0;
        plan.push({ id: col('students').doc().id, data: d, upd: false, name });
      }
    });
    return { plan, errs };
  }
  function planStaff(rows) {
    const objs = toObjs(rows), plan = [], errs = []; const extra = []; const nid0 = nextStaffId(); const nid = seq(nid0);
    const byT = {}, byPh = {}; S.staff.forEach(s => { if (s.tId) byT[String(s.tId).toUpperCase()] = s; if (s.phone) byPh[String(s.phone)] = s });
    const seen = new Set();
    objs.forEach(o => {
      const rowNo = o._row, name = cl(o['নাম']); if (!name) return errs.push(`সারি ${rowNo}: নাম নেই`);
      const idRaw = B2E(cl(o['আইডি'])).toUpperCase(), ph = fixPhone(o['মোবাইল']);
      let ex = idRaw ? byT[idRaw] : null; if (idRaw && !ex) return errs.push(`সারি ${rowNo} (${name}): আইডি "${idRaw}" সফটওয়্যারে নেই। নতুন হলে আইডি ঘর ফাঁকা রাখুন`);
      if (!ex && ph) ex = byPh[ph] || null;
      if (ph.length < 6) return errs.push(`সারি ${rowNo} (${name}): সঠিক মোবাইল নম্বর দিন`);
      if (seen.has(ph)) return errs.push(`সারি ${rowNo} (${name}): মোবাইল নম্বর ফাইলে আগেও আছে`); seen.add(ph);
      const rl = cl(o['ভূমিকা']), role = /এডমিন|অ্যাডমিন|admin/i.test(rl) ? 'admin' : /ম্যানেজার|manager/i.test(rl) ? 'manager' : 'teacher';
      if (!ex && role !== 'teacher' && S.role !== 'admin') return errs.push(`সারি ${rowNo} (${name}): ম্যানেজার/এডমিন ইমপোর্ট শুধু এডমিন করতে পারেন`);
      const d = { name, phone: ph }; const put = (k, v) => { if (v !== '' && v != null) d[k] = v };
      put('post', cl(o['পদবি'])); put('joinDate', fixDate(o['নিয়োগের তারিখ'])); put('address', cl(o['ঠিকানা'])); if (cl(o['বেতনের ধরন']) !== '') d.salaryType = salKey(o['বেতনের ধরন']);
      if (cl(o['ফিক্সড বেতন']) !== '') d.fixedPay = num(B2E(o['ফিক্সড বেতন'])); if (cl(o['রেট (প্রতি ক্লাস)']) !== '') d.rate = num(B2E(o['রেট (প্রতি ক্লাস)'])); if (cl(o['অবস্থা']) !== '') d.status = stuStatus(o['অবস্থা']);
      if (ex) plan.push({ id: ex.id, data: d, upd: true, name }); else { d.role = role; d.tId = nid(); d.salaryType = d.salaryType || 'fixed'; d.fixedPay = d.fixedPay ?? 0; d.rate = d.rate ?? 0; d.status = d.status || 'active'; plan.push({ id: col('staff').doc().id, data: d, upd: false, name }) }
    });
    return { plan, errs };
  }

  function importModal(kind) {
    const isStu = kind === 'stu', title = isStu ? 'শিক্ষার্থী Excel ইমপোর্ট' : 'স্টাফ Excel ইমপোর্ট'; let PL = null;
    const m = modal(title, `<p class="mut">প্রথমে নমুনা ফাইল নামিয়ে তথ্য বসান, তারপর এখানে আপলোড করুন। আইডি ফাঁকা রাখলে নিজে তৈরি হবে।</p>
      <div class="bar"><button type="button" class="btn" data-act="${isStu ? 'xlsStuDemo' : 'xlsStaffDemo'}">📄 নমুনা (ডেমো) ফাইল নামান</button></div>
      <label class="f"><span>Excel ফাইল (.xlsx) বা CSV</span><input type="file" id="xf" accept=".xlsx,.csv"></label><div id="xpv" class="mut"></div>`,
      async () => {
        if (!PL || !PL.plan.length) throw new Error('আগে ঠিক ফাইল বাছাই করুন');
        await applyImport(isStu, PL.plan);
      }, { wide: true, saveText: 'ইমপোর্ট করুন' });
    $('#xf', m).onchange = async e => {
      const f = e.target.files[0]; if (!f) return; const pv = $('#xpv', m); pv.textContent = 'ফাইল পড়া হচ্ছে…'; PL = null;
      try {
        const rows = await readSheetFile(f); PL = isStu ? planStudents(rows) : planStaff(rows);
        const nn = PL.plan.filter(x => !x.upd).length, uu = PL.plan.length - nn;
        pv.innerHTML = `<div class="cards"><div class="card"><div class="n">${bn(nn)}</div><div class="l">নতুন</div></div><div class="card"><div class="n">${bn(uu)}</div><div class="l">আপডেট</div></div><div class="card ${PL.errs.length ? 'red' : ''}"><div class="n">${bn(PL.errs.length)}</div><div class="l">ভুল সারি (বাদ যাবে)</div></div></div>` +
          (PL.errs.length ? `<div class="panel" style="border-color:#e0b252;max-height:180px;overflow:auto;text-align:left">${PL.errs.slice(0, 40).map(x => `<div>• ${esc(x)}</div>`).join('')}${PL.errs.length > 40 ? '<div>…আরও আছে</div>' : ''}</div>` : '') +
          (PL.plan.length ? `<p>শুরুর ক'জন: ${PL.plan.slice(0, 5).map(x => esc(x.name)).join(', ')}${PL.plan.length > 5 ? '…' : ''}</p>` : '<p style="color:#b42318">ইমপোর্ট করার মতো সঠিক সারি পাওয়া যায়নি।</p>');
      } catch (er) { pv.innerHTML = `<span style="color:#b42318">${esc(er.message || String(er))}</span>` }
    };
  }
  async function applyImport(isStu, plan) {
    const coll = isStu ? 'students' : 'staff', fresh = plan.filter(x => !x.upd);
    if (!isStu) { /* স্টাফ ডেটায় নতুন ডক আইডি আগেই তৈরি */ }
    saveMany(coll, plan.map(x => ({ id: x.id, data: x.data })), `Excel ইমপোর্ট: ${isStu ? 'শিক্ষার্থী' : 'স্টাফ'} (${plan.length})`);
    toast(`${bn(plan.length)} জনের তথ্য সেভ হচ্ছে…`);
    if (!navigator.onLine) { toast('অফলাইন: তথ্য জমা আছে। নেট এলে "ইউজার ও রোল" → লগইন তৈরি করুন'); return }
    if (!fresh.length) { toast('আপডেট সম্পন্ন'); return }
    await waitFor(() => fresh.every(x => (isStu ? S.students : S.staff).some(s => s.id === x.id)));
    const done = [], fail = [];
    for (let i = 0; i < fresh.length; i++) {
      const x = fresh[i], d = x.data; toast(`লগইন তৈরি হচ্ছে… ${bn(i + 1)}/${bn(fresh.length)}`);
      try {
        done.push(await window.__createLogin(isStu
          ? { loginId: lid(d.stdId), name: d.name, role: 'student', studentId: x.id, pw: phonePw(d) }
          : { loginId: lid(d.tId), name: d.name, role: d.role, staffId: x.id, pw: d.phone }));
      } catch (e) { fail.push(`${x.name}: ${e.message}`) }
    }
    if (done.length) window.__showCreds(done);
    toast(`${bn(plan.length)} জন ইমপোর্ট হয়েছে${fail.length ? ' · ' + bn(fail.length) + 'টির লগইন তৈরি হয়নি: ' + fail[0] : ''}`, fail.length > 0);
    setTimeout(() => S.refresh && S.refresh(), 800);
  }
  A.xlsStuImp = () => importModal('stu');
  A.xlsStaffImp = () => importModal('staff');

  /* ================= পুরনো আইডিতে S / T যোগ (একবার) ================= */
  A.migrateIds = async () => {
    if (S.role !== 'admin') return;
    const stu = S.students.filter(s => /^\d{6}$/.test(String(s.stdId || '')));
    const stf = S.staff.filter(s => !s.tId && String(s.phone || '').replace(/\D/g, '').length >= 6);
    if (!stu.length && !stf.length) return toast('সবার আইডি আগে থেকেই নতুন নিয়মে আছে');
    if (!confirm(`${bn(stu.length)} জন শিক্ষার্থীর আইডির আগে S বসবে (লগইন আগের মতোই চলবে, শুধু S সহ লিখলেও ঢুকবে)।\n${bn(stf.length)} জন স্টাফের নতুন T আইডি হবে এবং তাদের লগইন নতুন করে তৈরি হবে (পাসওয়ার্ড = মোবাইল নম্বর)। চলবে?`)) return;
    if (stf.length && !navigator.onLine) return toast('স্টাফের লগইন তৈরিতে ইন্টারনেট লাগবে', 1);
    if (stu.length) {
      saveMany('students', stu.map(s => ({ id: s.id, data: { stdId: 'S' + s.stdId } })), `আইডিতে S যোগ (${stu.length})`);
      try { const us = await getAll('users'); for (const u of us) { if (!u.studentId) continue; const s = stu.find(x => x.id === u.studentId); if (s) await col('users').doc(u.id).set({ loginId: lid('S' + s.stdId) }, { merge: true }) } } catch (e) { toast('লগইন দেখানোর আইডি বদলাতে সমস্যা: ' + e.message, 1) }
    }
    const creds = [];
    if (stf.length) {
      const nid = seq(nextStaffId()), items = stf.map(s => ({ s, tId: nid() }));
      saveMany('staff', items.map(x => ({ id: x.s.id, data: { tId: x.tId } })), `স্টাফে T আইডি (${items.length})`);
      let us = []; try { us = await getAll('users') } catch (e) { }
      for (let i = 0; i < items.length; i++) {
        const { s, tId } = items[i]; toast(`স্টাফের লগইন তৈরি হচ্ছে… ${bn(i + 1)}/${bn(items.length)}`);
        try {
          const old = us.filter(u => u.staffId === s.id); let role = s.role === 'accountant' ? 'manager' : (s.role || 'teacher');
          for (const u of old) { await col('users').doc(u.id).delete(); if (u.loginId) await col('loginMap').doc(u.loginId).set({ v: (u.ver || 1) + 1 }).catch(() => { }) }
          creds.push(await window.__createLogin({ loginId: lid(tId), name: s.name, role, staffId: s.id, pw: String(s.phone).replace(/\D/g, ''), active: s.status !== 'inactive' }));
        } catch (e) { toast(`${s.name}: ${e.message}`, 1) }
      }
    }
    if (creds.length) window.__showCreds(creds);
    toast('আইডি আপডেট সম্পন্ন'); setTimeout(() => S.refresh && S.refresh(), 800);
  };
  const _set = P.settings;
  P.settings = async () => {
    await _set();
    if (S.role === 'admin') main().insertAdjacentHTML('beforeend', '<div class="panel"><h3>🆔 পুরনো আইডিতে S / T যোগ করুন</h3><p class="mut">শিক্ষার্থীর আইডির আগে S এবং স্টাফের জন্য নতুন T আইডি দিতে একবার চালান। নতুন ভর্তি/স্টাফ নিজে থেকেই নতুন নিয়মে আইডি পায়।</p><button class="btn" data-act="migrateIds">আইডি আপডেট করুন</button></div>');
  };
})();
