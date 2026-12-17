// ตรวจหน้าตาอัตโนมัติ — UX v1.4 หัวข้อ 5.10 (งานที่ 3 ก่อน Beta · Testing-สรุปผล v1.0 หัวข้อ 6.2)
// 1) ค่าความต่างสีตัวอักษรกับพื้น ≥ 4.5:1 (ตัวใหญ่ ≥ 3:1 ตามเกณฑ์ WCAG 2.x) — วัดจากหน้าจอจริงทุกข้อความที่มองเห็น
// 2) จอกว้าง 320 / 375 / 390 / 414 / 430 px (iPhone เล็กถึงใหญ่): ไม่มีอะไรล้นขวา · ตัวเลขในกล่องกำไร/% ไม่ซ้อนกัน · ป้ายช่องกรอกไม่ถูกตัด
// 3) ข้อมูล 6 ชุด (ตัวเลขสมมติทั้งหมด): ชุด T01, ยอดยาว 12,345,678.90, ปีขาดทุน (+ป้ายอาจสูงเกินจริง), ยอดยาว + ขาดทุนยาว,
//    กำไร / ขาดทุน 6 หลักพอดี (±999,999.99 — ขอบก่อนถึงหลักล้าน)
// ตรวจว่าชุดนี้จับปัญหาได้จริง: SELFTEST=1 node dev/e2e-visual.js (ใส่สีจางและตัวเลขใหญ่โดยตั้งใจ → ต้องไม่ผ่าน)
// รัน: `python3 -m http.server 8765` ที่โฟลเดอร์แอพ แล้ว `node dev/e2e-visual.js`
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const URL = 'http://localhost:8765/';
let pass = 0, fail = 0;
const check = (id, name, ok, info = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'ผ่าน' : 'ไม่ผ่าน'} | ${id} | ${name}${info ? ' | ' + info : ''}`); };

const T01 = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'test-data', 'testing-ledger.json'), 'utf8')).data;
const st = (ye, recs, ledger = []) => ({ schema: 1, yearEnds: [ye], records: recs, ledger, meta: {} });
const SETS = {
  'T01': { schema: 1, ...T01, meta: {} },
  'ยอดยาว': st({ year: 2025, date: '2025-12-31', v: 1100000000, pm: 400000000, pg: 400000000 },
    [{ date: '2026-10-15', v: 1220000000, pm: 409000000, pg: 409000000, note: '' },
     { date: '2026-11-15', v: 1234567890, pm: 410000000, pg: 410000000, note: 'ตัวเลขสมมติ' }]),
  'ปีขาดทุน': st({ year: 2025, date: '2025-12-31', v: 90000000, pm: 30000000, pg: 30000000 },
    [{ date: '2026-10-15', v: 88000000, pm: 31000000, pg: 31000000, note: '' },
     { date: '2026-11-15', v: 87000000, pm: 31000000, pg: 31000000, note: '' }],
    [{ id: 'v-dep', type: 'deposit', date: '2026-10-27', a: 450000, note: '' }]),
  'ยอดยาว+ขาดทุนยาว': st({ year: 2025, date: '2025-12-31', v: 1360000000, pm: 400000000, pg: 400000000 },
    [{ date: '2026-10-15', v: 1300000000, pm: 409000000, pg: 409000000, note: '' },
     { date: '2026-11-15', v: 1234567890, pm: 410000000, pg: 410000000, note: '' }]),
  // ขอบ 6 หลัก: กำไร 999,999.99 / ขาดทุน −999,999.99 (ยอดเงินต้นเท่าเดิมทั้งปี เพื่อให้กำไร = ยอดที่เปลี่ยน)
  'กำไร 6 หลัก': st({ year: 2025, date: '2025-12-31', v: 800000000, pm: 300000000, pg: 300000000 },
    [{ date: '2026-11-15', v: 899999999, pm: 300000000, pg: 300000000, note: '' }]),
  'ขาดทุน 6 หลัก': st({ year: 2025, date: '2025-12-31', v: 900000000, pm: 300000000, pg: 300000000 },
    [{ date: '2026-11-15', v: 800000001, pm: 300000000, pg: 300000000, note: '' }]),
};
const PAGES = ['#/home', '#/history', '#/history/b/2026-11-15', '#/record', '#/record/balance', '#/record/deposit',
  '#/record/plan', '#/record/saving', '#/record/yearend', '#/data'];

// ---------- วัดในหน้า ----------
function measure(W) {   // W = ความกว้างจอที่ตั้งไว้ (ไม่ใช้ innerWidth — จอมือถือจำลองจะซูมออกเมื่อเนื้อหาล้น ทำให้ innerWidth กว้างตาม)
  const parse = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
  const blend = (top, under) => { const a = top[3]; return [0, 1, 2].map(i => top[i] * a + under[i] * (1 - a)).concat(1); };
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const bgOf = el => {           // พื้นจริงหลังตัวอักษร: ไล่ขึ้นไปจนเจอพื้นทึบ แล้วผสมชั้นโปร่งแสงทับ
    const layers = []; let e = el;
    while (e && e.nodeType === 1) {
      const cs = getComputedStyle(e);
      if (cs.backgroundImage && cs.backgroundImage !== 'none' && !/gradient/.test(cs.backgroundImage)) return { img: true };
      const c = parse(cs.backgroundColor); if (c && c[3] > 0) { layers.push(c); if (c[3] >= 1) break; }
      e = e.parentElement;
    }
    let base = [255, 255, 255, 1];
    for (let i = layers.length - 1; i >= 0; i--) base = blend(layers[i], base);
    return { c: base };
  };
  const visible = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity !== 0 && !el.closest('[hidden],[aria-hidden="true"]:not(svg)'); };
  const out = { contrast: [], overflow: [], clipped: [], overlap: [], scrollW: document.documentElement.scrollWidth, innerW: W };
  for (const el of document.querySelectorAll('body *')) {
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.right > W + 0.5 && !el.closest('svg')) out.overflow.push(`${el.tagName.toLowerCase()}.${el.className && el.className.baseVal === undefined ? el.className : ''} right=${Math.round(r.right)}`);
    const own = [...el.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim()).map(n => n.textContent.trim()).join(' ');
    if (!own) continue;
    const cs = getComputedStyle(el);
    if (!el.closest('svg')) {   // ตัวอักษรเองล้นขวา (กล่องไม่ล้นแต่ข้อความเลยกล่องออกไป)
      const rg = document.createRange(); rg.selectNodeContents(el); const tr = rg.getBoundingClientRect();
      if (tr.width && tr.right > W + 0.5 && cs.overflow === 'visible') out.overflow.push(`ข้อความ "${own.slice(0, 20)}" right=${Math.round(tr.right)}`);
    }
    // ป้ายช่องกรอก / ตัวเลข ถูกตัด (กล่องแคบกว่าข้อความ และซ่อนส่วนเกิน)
    if ((cs.overflow !== 'visible' || cs.textOverflow === 'ellipsis') && el.scrollWidth > el.clientWidth + 1 && el.tagName !== 'SELECT' && el.tagName !== 'TEXTAREA')
      out.clipped.push(`${el.tagName.toLowerCase()} "${own.slice(0, 30)}"`);
    const inSvg = el.closest('svg');
    let fg = parse(inSvg ? (el.getAttribute('fill') && /^#/.test(el.getAttribute('fill')) ? (() => { const h = el.getAttribute('fill'); return `rgb(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)})`; })() : cs.fill) : cs.color);
    if (!fg) continue;
    const bg = bgOf(inSvg ? inSvg : el);
    if (bg.img) continue;
    if (fg[3] < 1) fg = blend(fg, bg.c);
    const size = parseFloat(cs.fontSize), bold = +cs.fontWeight >= 700;
    const large = size >= 24 || (bold && size >= 18.66);
    const need = large ? 3 : 4.5;
    const disabled = el.closest('button:disabled, [aria-disabled="true"]');
    const rr = ratio(fg, bg.c);
    out.contrast.push({ t: own.slice(0, 40), fg: fg.slice(0, 3).map(Math.round).join(','), bg: bg.c.slice(0, 3).map(Math.round).join(','), r: Math.round(rr * 100) / 100, need, disabled: !!disabled });
  }
  // กล่องกำไร / % : ข้อความในกล่องไม่ทับกัน และไม่ทับกล่องข้าง ๆ
  const tiles = [...document.querySelectorAll('.tile')];
  const textRect = k => { const rg = document.createRange(); rg.selectNodeContents(k); return rg.getBoundingClientRect(); };   // ขอบของตัวอักษรจริง ไม่ใช่ขอบกล่อง
  const kids = tiles.flatMap((t, ti) => [...t.children].map(k => ({ ti, k, r: textRect(k), tr: t.getBoundingClientRect() })));
  for (const a of kids) {
    if (a.r.right > a.tr.right + 1 || a.r.left < a.tr.left - 1) out.overlap.push(`"${a.k.innerText.slice(0, 20)}" ล้นกล่อง`);
    for (const b of kids) if (a !== b && a.ti !== b.ti && a.r.left < b.r.right && b.r.left < a.r.right && a.r.top < b.r.bottom && b.r.top < a.r.bottom) out.overlap.push(`"${a.k.innerText.slice(0, 20)}" ทับ "${b.k.innerText.slice(0, 20)}"`);
  }
  return out;
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  const errs = [];
  const bad = {};               // คู่สีที่ไม่ผ่าน (นับไม่ซ้ำ)
  const allPairs = {};
  let n = 0;
  const run = async (label, width, data, hash, prep) => {
    const ctx = await browser.newContext({ viewport: { width, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'th-TH', timezoneId: 'Asia/Bangkok',
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' });
    await ctx.addInitScript(d => { if (d) localStorage.setItem('kasiansuk.data', d); }, data ? JSON.stringify(data) : null);
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.clock.setFixedTime(new Date('2026-12-16T10:00:00+07:00'));
    await p.goto(URL + '?v=' + (++n) + hash); await p.waitForSelector('main'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);   // รอตัวอักษรที่ฝังไว้โหลดครบ ความกว้างตัวเลขจึงตรงจริง
    if (process.env.SELFTEST) await p.addStyleTag({ content: ':root{--text-2:#A3B5AF} .tile-value{white-space:nowrap;font-size:60px} .tiles{grid-template-columns:130px 130px!important} .tile{min-width:0} label{display:block;width:70px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .big-money{width:400px}' });
    if (prep) await prep(p);
    const m = await p.evaluate(measure, width);
    await ctx.close();
    const where = `${label} · ${width}px · ${hash}${prep ? ' (เปิดเพิ่ม)' : ''}`;
    for (const c of m.contrast) {
      const key = `${c.fg} บน ${c.bg}`;
      allPairs[key] = allPairs[key] || { r: c.r, need: c.need, t: c.t };
      if (c.r < c.need && !c.disabled) (bad[key] = bad[key] || { r: c.r, need: c.need, t: c.t, where });
    }
    return { where, m };
  };
  const results = [];
  // หน้าเริ่มใช้ (ไม่มีข้อมูล) + 4 ชุดข้อมูล × 10 หน้า × 3 ขนาดจอ
  for (const w of [320, 375, 390, 414, 430]) {
    results.push(await run('เครื่องเปล่า', w, null, '#/start'));
    for (const [label, data] of Object.entries(SETS)) {
      for (const h of PAGES) results.push(await run(label, w, data, h));
      // หน้าหลักเปิดส่วนเพิ่ม: "กำไรมาจากไหน?" + แผ่นคำช่วย %
      results.push(await run(label, w, data, '#/home', async p => { const b = await p.$('[data-why], .why-btn, button:has-text("มาจากไหน")'); if (b) await b.click(); await p.waitForTimeout(100); }));
      results.push(await run(label, w, data, '#/home', async p => { const b = await p.$('[data-help="pct"]'); if (b) { await b.click(); await p.waitForSelector('#sheet'); await p.waitForTimeout(100); } }));
    }
    // ข้อความผิดสีแดงในฟอร์ม (กดบันทึกโดยไม่กรอก)
    results.push(await run('T01', w, SETS.T01, '#/record/deposit', async p => { await p.click('main button[type=submit]'); await p.waitForTimeout(150); }));
  }

  // ---------- สรุป ----------
  const over = results.filter(x => x.m.scrollW > x.m.innerW + 1 || x.m.overflow.length);
  check('5.10', `ไม่มีอะไรล้นขวา — ${results.length} หน้าจอ (320/375/390/414/430 px · 6 ชุดข้อมูล + เครื่องเปล่า)`, !over.length, over.slice(0, 5).map(x => `${x.where}: ${x.m.overflow.slice(0, 2).join('; ') || 'scrollWidth ' + x.m.scrollW}`).join(' || '));
  const ovl = results.filter(x => x.m.overlap.length);
  check('5.10', 'กล่องกำไร / % : ตัวเลขไม่ล้นกล่อง ไม่ทับกัน (ยอดยาว ขาดทุนยาว จอ 320)', !ovl.length, ovl.slice(0, 5).map(x => `${x.where}: ${x.m.overlap.join('; ')}`).join(' || '));
  const clip = results.filter(x => x.m.clipped.length);
  check('5.10', 'ป้ายช่องกรอกและตัวเลขไม่ถูกตัด (รวมป้ายเงินต้น 2 ช่องบนจอ 320)', !clip.length, clip.slice(0, 5).map(x => `${x.where}: ${x.m.clipped.join('; ')}`).join(' || '));
  const badList = Object.entries(bad).sort((a, b) => a[1].r - b[1].r);
  check('5.10', `ค่าความต่างสีตัวอักษรกับพื้น ≥ 4.5:1 (ตัวใหญ่ ≥ 3:1) — วัด ${Object.keys(allPairs).length} คู่สีที่พบบนจอ`, !badList.length,
    badList.map(([k, v]) => `${k} = ${v.r}:1 (ต้อง ${v.need}) เช่น "${v.t}" [${v.where}]`).join(' || '));
  console.log('\nคู่สีทั้งหมดที่พบ (ตัวอักษร บน พื้น = ค่า):');
  Object.entries(allPairs).sort((a, b) => a[1].r - b[1].r).forEach(([k, v]) => console.log(`  ${v.r < v.need ? '✗' : '✓'} ${k} = ${v.r}:1 · "${v.t}"`));
  check('5.10', 'ไม่มีข้อผิดพลาดในหน้า', !errs.length, errs.slice(0, 3).join(' | '));
  console.log(`\nรวม ผ่าน ${pass} · ไม่ผ่าน ${fail}`);
  await browser.close();
  process.exit(fail ? 1 : 0);
})();
