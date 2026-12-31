// ชื่อ "สมุดเกษียณสุข" บนหัวแอพ: จอ 320 px ขึ้นไปต้องอยู่บรรทัดเดียว · ขยายตัวอักษรแล้วตัดได้เฉพาะหลัง "สมุด" (0.5.0)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const T = JSON.parse(fs.readFileSync(path.join(__dirname, '../test-data/testing-ledger.json'), 'utf8')).data;
const data = JSON.stringify({ schema: 1, ...T, meta: {} });
let ok = 0, bad = 0; const check = (n, c, x) => { if (c) ok++; else { bad++; console.log('ไม่ผ่าน |', n, '|', JSON.stringify(x)); } };
(async () => {
  const b = await chromium.launch();
  for (const start of [true, false]) for (const [w, z] of [[320, 1], [360, 1], [375, 1], [390, 1], [430, 1], [320, 1.5], [390, 1.5], [390, 2]]) {
    const c = await b.newContext({ viewport: { width: w, height: 844 } }); if (!start) await c.addInitScript(d => localStorage.setItem('kasiansuk.data', d), data);
    const p = await c.newPage(); await p.goto('http://localhost:8765/' + (start ? '' : '#/home')); await p.waitForSelector('.brand-name'); await p.evaluate(() => document.fonts.ready);
    const r = await p.evaluate(z => {
      if (z > 1) { const els = [...document.querySelectorAll('body *')], s = els.map(e => parseFloat(getComputedStyle(e).fontSize)); els.forEach((e, i) => e.style.fontSize = s[i] * z + 'px'); }
      const parts = [...document.querySelectorAll('.brand-name > span')].map(e => e.getBoundingClientRect()), art = document.querySelectorAll('.app-head .art').length;
      return { lines: new Set(parts.map(x => Math.round(x.top))).size, h: parts[1].height, fs: parseFloat(getComputedStyle(document.querySelector('.brand-name')).fontSize), right: Math.max(...parts.map(x => x.right)), art, over: document.documentElement.scrollWidth > innerWidth };
    }, z);
    const n = `${start ? 'เริ่มใช้' : 'หน้าหลัก'} ${w}px ×${z}`;
    if (z === 1) check(n + ' ชื่ออยู่บรรทัดเดียว', r.lines === 1, r);
    check(n + ' "เกษียณสุข" ไม่ถูกตัดกลางคำ', r.h < r.fs * 2.2, r);
    if (z === 1) check(n + ' ไม่มีภาพท้องฟ้า (ซ่อนใน 0.5.0) และชื่อไม่ล้นจอ', r.art === 0 && r.right <= w && !r.over, r);
    await c.close();
  }
  await b.close(); console.log(`รวม ผ่าน ${ok} / ไม่ผ่าน ${bad}`); process.exit(bad ? 1 : 0);
})();
