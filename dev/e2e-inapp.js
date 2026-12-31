// เปิดจากเบราว์เซอร์ในแอพอื่น → เตือนให้ไป Safari/Chrome · เบราว์เซอร์ปกติต้องไม่เห็นคำเตือน (0.5.0)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const T = JSON.parse(fs.readFileSync(path.join(__dirname, '../test-data/testing-ledger.json'), 'utf8')).data;
const data = JSON.stringify({ schema: 1, ...T, meta: {} }), U = 'http://localhost:8765/';
const ios = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)', and = 'Mozilla/5.0 (Linux; Android 14; SM-A155F) AppleWebKit/537.36 (KHTML, like Gecko)';
const IN = [
  ['Facebook', 'Safari', ios + ' Mobile/15E148 [FBAN/FBIOS;FBAV/480.0.0.0.0;FBDV/iPhone15,2]'],
  ['Facebook', 'Chrome', and + ' Version/4.0 Chrome/130.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/480.0.0.0;]'],
  ['Messenger', 'Safari', ios + ' Mobile/15E148 [FBAN/MessengerForiOS;FBAV/480.0.0.0.0]'],
  ['Messenger', 'Chrome', and + ' Version/4.0 Chrome/130.0.0.0 Mobile Safari/537.36 [FB_IAB/Orca-Android;FBAV/480.0.0.0;]'],
  ['Instagram', 'Safari', ios + ' Mobile/15E148 Instagram 350.0.0.0.0 (iPhone15,2; iOS 18_0)'],
  ['LINE', 'Safari', ios + ' Mobile/15E148 Safari Line/15.20.0'],
  ['LINE', 'Chrome', and + ' Version/4.0 Chrome/130.0.0.0 Mobile Safari/537.36 Line/15.20.0/IAB'],
];
const NORMAL = [['Safari', ios + ' Version/18.0 Mobile/15E148 Safari/604.1'], ['Chrome iPhone', ios + ' CriOS/130.0.0.0 Mobile/15E148 Safari/604.1'], ['Chrome Android', and + ' Chrome/130.0.0.0 Mobile Safari/537.36']];
let ok = 0, bad = 0; const check = (n, c, x) => { if (c) ok++; else { bad++; console.log('ไม่ผ่าน |', n, '|', x || ''); } };
(async () => {
  const b = await chromium.launch();
  const open = async (ua, d, w = 390) => { const c = await b.newContext({ userAgent: ua, viewport: { width: w, height: 844 } }); if (d) await c.addInitScript(x => localStorage.setItem('kasiansuk.data', x), d); const p = await c.newPage(); return p; };
  for (const [name, br, ua] of IN) {
    let p = await open(ua); await p.goto(U); await p.waitForSelector('.install'); const t = await p.innerText('.install');
    check(`${name}/${br} เริ่มใช้: เตือนให้เปิดในเบราว์เซอร์`, t.includes(`เปิดใน ${br} ก่อนเริ่มจด`) && t.includes(`อยู่ใน ${name} `) && !t.includes('เพิ่มไปยังหน้าจอ'), t);
    check(`${name}/${br} ยังกรอกต่อได้`, await p.isVisible('#start-form button[type=submit]')); await p.context().close();
    p = await open(ua, data, 320); await p.goto(U + '#/home'); await p.waitForSelector('.install'); const h = await p.innerText('.install');
    check(`${name}/${br} หน้าหลักมีข้อมูล: บอกให้สำรอง + จอ 320 ไม่ล้น`, h.includes('จดไว้ตรงนี้แล้ว') && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), h); await p.context().close();
  }
  for (const [n, ua] of NORMAL) { const p = await open(ua); await p.goto(U); await p.waitForSelector('.install'); const t = await p.innerText('.install'); check(`${n}: ไม่เตือน แสดงวิธีเพิ่มไอคอนเหมือนเดิม`, t.includes('ใช้แบบไอคอน') && !t.includes('ก่อนเริ่มจด'), t); await p.context().close(); }
  // คัดลอกไม่ได้ → แสดงลิงก์ · คัดลอกได้ → ลิงก์สะอาด ไม่มีส่วนต่อท้ายของ Facebook
  let p = await open(IN[0][2]); await p.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject() } })); await p.goto(U + '?fbclid=abc'); await p.click('#copy-link'); await p.waitForSelector('#copy-note:not([hidden])');
  check('คัดลอกไม่ได้ → แสดงลิงก์', (await p.innerText('#copy-note')).endsWith(U)); await p.context().close();
  p = await open(IN[0][2]); await p.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { window.__c = t; return Promise.resolve(); } } })); await p.goto(U + '?fbclid=abc'); await p.click('#copy-link'); await p.waitForSelector('#copy-note:not([hidden])');
  check('คัดลอกลิงก์สะอาด', await p.evaluate(() => window.__c) === U); await p.context().close();
  if (process.env.SHOT) { p = await open(IN[0][2]); await p.goto(U); await p.waitForTimeout(500); await p.screenshot({ path: process.env.SHOT }); await p.context().close(); }
  await b.close(); console.log(`รวม ผ่าน ${ok} / ไม่ผ่าน ${bad}`); process.exit(bad ? 1 : 0);
})();
