# สร้างไอคอนหน้าจอโฮม 3 ขนาดจาก icons/icon.svg (แม่แบบเดียว: โลโก้ R2 Refined)
# รัน: python3 dev/make_icons.py   (ต้องมี Pillow และ rsvg-convert)
# พื้นทึบเต็มสี่เหลี่ยม ไม่วาดมุมโค้ง — ระบบของเครื่องตัดมุมเอง
import io, os, subprocess
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'icons')
BG = '#69A9D8'      # Sky Blue F2 (แบรนด์อนุมัติ 29 ธ.ค. / ซันอนุมัติใช้ในแอพ 31 ธ.ค. 2569) — ไม่มีเงา
S = 2048; H = round(S * 0.78)
png = subprocess.run(['rsvg-convert', '-h', str(H), '-a', os.path.join(ROOT, 'icon.svg')], check=True, capture_output=True).stdout
logo = Image.open(io.BytesIO(png)).convert('RGBA')
logo = logo.crop(logo.getchannel('A').getbbox())   # จัดกึ่งกลางที่ตัวสมุด ไม่ใช่กรอบ SVG
x, y = (S - logo.width) // 2, (S - logo.height) // 2
im = Image.new('RGB', (S, S), BG)
im.paste(logo, (x, y), logo)
for size, name in [(180, 'apple-touch-icon.png'), (192, 'icon-192.png'), (512, 'icon-512.png')]:
    im.resize((size, size), Image.LANCZOS).save(os.path.join(ROOT, name))
