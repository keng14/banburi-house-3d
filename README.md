# บ้านบานบุรี 3D · Ban Buri House 3D

เว็บแอปดูโมเดล 3 มิติของทาวน์เฮาส์ 3 ชั้น "บานบุรี" (แบบบ้านอิ่มเพื่อประชาชน สำนักการโยธา กทม. 38 แผ่น) ดูได้ทั้งตัวบ้าน โครงสร้าง และเหล็กเสริม

An interactive three.js viewer for the 3-storey Ban Buri townhouse (BMA standard design): architecture, concrete structure and rebar.

## ฟีเจอร์ · Features

- มุมมองตัวบ้านพร้อมเปิด/ปิดชั้น (หลังคา ชั้น 3 ชั้น 2 ชั้น 1) และโครงสร้าง (เสาเข็ม ฐานราก คาน เสา พื้น บันได โครงหลังคา) พร้อมเหล็กเสริม
- หลังมุม / หลังกลาง / แถว 4 หลัง (สลับด้านแบบ mirror)
- ผัง รูปด้าน ภาพตัด (3 มิติหรือแบบ 2 มิติ)
- ชื่อห้องและพื้นที่ใช้สอย (เปิด/ปิดแยกกันได้)
- ภาพเคลื่อนไหวลำดับการก่อสร้าง 21 ขั้น ตั้งแต่ฐานราก เสาเข็ม ผูกเหล็กเสา ไปจนถึงหลังคา
- BOQ ประมาณราคา (`boq.html`) แก้ราคาต่อหน่วยได้
- เปลี่ยนสีหลังคา ผนัง และไม้ระแนง · แสงแดดตามเวลา · ธีมมืด · ไทย/อังกฤษ

## เริ่มใช้งาน · Getting started

```powershell
npm install
npm run dev      # http://localhost:5173
npm run build    # output in dist/
```

## แก้โมเดล · Editing the model

ต้นฉบับ Blender 5.3 อยู่ที่ `model/banburi_house.blend` หลังแก้ให้ส่งออกใหม่ (ไฟล์จะไปที่ `public/models/`):

```powershell
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" model\banburi_house.blend --background --python-exit-code 1 --python tools/export_web.py
```

## เผยแพร่ด้วย GitHub Pages · Deploy

Push ไปที่ branch `main` แล้วเปิด Settings → Pages → Source: **GitHub Actions** workflow `.github/workflows/deploy.yml` จะ build และ deploy ให้เอง

## ข้อจำกัด · Notes

- เป็นโมเดลเพื่อการแสดงผล ไม่ใช่แบบก่อสร้าง ตัวเลขใน BOQ ใช้ราคาสมมติและเหล็กเสริมเป็นค่าประมาณ ต้องให้ผู้ประมาณราคาตรวจก่อนใช้จริง
- เสาเข็มในโมเดลยาว 5.25 ม. (ย่อจากแบบเพื่อการแสดงผล)
- โครงเว็บและ UI ดัดแปลงจาก Kannikar House 3D
