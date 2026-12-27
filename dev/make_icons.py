# สร้างไอคอนหน้าจอโฮม 3 ขนาดจาก icons/icon.svg (แม่แบบเดียว: โลโก้ R2 Refined)
# รัน: python3 dev/make_icons.py   (ต้องมี Pillow และ rsvg-convert)
# พื้นทึบเต็มสี่เหลี่ยม ไม่วาดมุมโค้ง — ระบบของเครื่องตัดมุมเอง
import io, os, subprocess
from PIL import Image, ImageFilter
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'icons')
BG = '#FFF5E4'      # ครีม Warm Cream (ซันอนุมัติ 27 ธ.ค. 2569)
S = 2048; H = round(S * 0.78)
png = subprocess.run(['rsvg-convert', '-h', str(H), '-a', os.path.join(ROOT, 'icon.svg')], check=True, capture_output=True).stdout
logo = Image.open(io.BytesIO(png)).convert('RGBA')
x, y = (S - logo.width) // 2, (S - logo.height) // 2
a = Image.new('L', (S, S), 0); a.paste(logo.getchannel('A'), (x, y + round(S * 0.02)))
a = a.filter(ImageFilter.GaussianBlur(S * 0.02)).point(lambda v: v * 0.18)
im = Image.new('RGB', (S, S), BG)
im.paste(Image.new('RGB', (S, S), '#124E49'), (0, 0), a)   # เงานุ่มใต้สมุด
im.paste(logo, (x, y), logo)
for size, name in [(180, 'apple-touch-icon.png'), (192, 'icon-192.png'), (512, 'icon-512.png')]:
    im.resize((size, size), Image.LANCZOS).save(os.path.join(ROOT, name))
