// ชื่อ โลโก้ และไอคอนต้องตรงกันทุกจุด (0.5.0)
const fs = require('fs'), path = require('path');
const rd = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
let ok = 0, bad = 0;
const t = (n, c) => { if (c) ok++; else { bad++; console.log('ไม่ผ่าน', n); } };
const js = rd('js/app.js'), html = rd('index.html'), man = JSON.parse(rd('manifest.webmanifest')), svg = rd('icons/icon.svg');
const body = s => s.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>[\s\S]*$/, '').trim();
const V = js.match(/VERSION = '([^']+)'/)[1];
t('โลโก้ในแอพตรงกับ icons/icon.svg', body(js.slice(js.indexOf('const LOGO'))) === body(svg));
t('ชื่อใต้ไอคอน iPhone', html.includes('apple-mobile-web-app-title" content="สมุดเกษียณสุข"'));
t('ชื่อใน manifest', man.short_name === 'สมุดเกษียณสุข' && man.name.startsWith('สมุดเกษียณสุข'));
t('ที่อยู่เดิม (ข้อมูลเดิมต้องเปิดได้)', man.start_url === './' && man.scope === './' && !man.id);
t('ชื่อที่เก็บข้อมูลไม่เปลี่ยน', rd('js/store.js').includes("'kasiansuk.data'"));
t('เลขรุ่นใน index.html ตรงกับแอพ', [...html.matchAll(/\?v=([\d.]+)/g)].every(m => m[1] === V));
t('ไม่มีชื่อเดิมค้างบนจอ', !/(^|[^ดพ])เกษียณสุข/.test(html + JSON.stringify(man)) && !js.includes('สมุดบันทึกเงิน กบข. ของคุณ'));
t('สีพื้นไอคอนตรงกันทุกจุด (F2)', man.background_color === '#69A9D8' && rd('dev/make_icons.py').includes("BG = '#69A9D8'"));
for (const [f, n] of [['apple-touch-icon', 180], ['icon-192', 192], ['icon-512', 512]]) {
  const b = fs.readFileSync(path.join(__dirname, '..', 'icons', f + '.png'));
  t(f + ' ขนาดถูกและพื้นทึบ', b.readUInt32BE(16) === n && b[25] === 2);
}
console.log(`รวม ${ok + bad} ข้อ · ผ่าน ${ok} · ไม่ผ่าน ${bad}`);
process.exit(bad ? 1 : 0);
