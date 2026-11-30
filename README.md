# cloud-cicd-056450405007-6

เว็บไซต์ตัวอย่างสำหรับ Lab 4 วิชา Cloud Computing: CI/CD ด้วย GitHub และ Cloudflare Pages
ทุกครั้งที่ push เข้า `main` Cloudflare จะ build และ deploy ขึ้น production อัตโนมัติ และ GitHub Actions จะตรวจโค้ดคู่กันไป

- เว็บไซต์: https://cloud-cicd-056450405007-6.pages.dev
- API สถานะ: https://cloud-cicd-056450405007-6.pages.dev/api/status
- ผู้จัดทำ: ณัฐภาคย์ พงษาโคตร (056450405007-6)

## โครงสร้างไฟล์

| ไฟล์ | หน้าที่ |
|---|---|
| `public/index.html` | หน้าเว็บหลัก แสดงเวอร์ชันหน้าเว็บ และดึงสถานะจาก `/api/status` |
| `public/_headers` | กำหนด HTTP security headers ให้ไฟล์นิ่งทุกไฟล์ |
| `functions/api/status.js` | Pages Function ตอบ JSON ที่ URL `/api/status` |
| `.github/workflows/ci.yml` | GitHub Actions ตรวจว่ามีหน้าเว็บ และตรวจไวยากรณ์ของ function |

## การทำงานของ CI/CD

```
แก้ไฟล์ / เปิด Pull Request
        │
        ├─► GitHub Actions (CI) ─► ตรวจ public/index.html และ node --check status.js
        │
        └─► Cloudflare Pages (CD)
              ├─ branch main  ─► Production  (cloud-cicd-056450405007-6.pages.dev)
              └─ branch อื่น   ─► Preview     (<branch>.cloud-cicd-056450405007-6.pages.dev)
```

- **Continuous Integration:** workflow `CI` ทำงานทุก push และ pull request ถ้าไวยากรณ์ของ `status.js` ผิด จะขึ้น ✗ ทันที
- **Continuous Deployment:** Cloudflare Pages เชื่อมกับ repo นี้ deploy อัตโนมัติโดยไม่ต้องกดปุ่ม
- **Preview:** branch อื่นที่ไม่ใช่ `main` ได้ URL ของตัวเองไว้ตรวจก่อน merge
- **Rollback:** ใน Cloudflare Pages ไปที่ Deployments → ⋯ ของ deployment ก่อนหน้า → Rollback to this deployment (production กลับเป็นรุ่นเดิมทันทีโดยไม่ build ใหม่ แต่ต้องแก้โค้ดใน repo ตามด้วย ไม่อย่างนั้น commit ถัดไปจะนำปัญหากลับมา)

## API

`GET /api/status`

```json
{
  "status": "ok",
  "version": "1.0.0",
  "time": "2026-11-30T13:00:00.000Z"
}
```

## ความปลอดภัย

| ส่วน | การตั้งค่า | เหตุผล |
|---|---|---|
| หน้าเว็บ (`public/_headers`) | `Content-Security-Policy` อนุญาตเฉพาะ style และ script ในหน้านี้ด้วย sha256 hash, `connect-src 'self'`, `frame-ancestors 'none'` | กันโค้ดแปลกปลอม (XSS) และกันเว็บอื่นนำหน้าไปฝังใน iframe |
| หน้าเว็บ (`public/_headers`) | `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy` ปิดกล้อง ไมโครโฟน ตำแหน่ง | ลดช่องทางที่ไม่จำเป็นของเบราว์เซอร์ |
| API (`status.js`) | `nosniff` และ `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'` | `_headers` มีผลเฉพาะไฟล์นิ่ง คำตอบจาก Function จึงกำหนดในโค้ด |
| CI (`ci.yml`) | `permissions: contents: read` | token ของ CI อ่าน repo ได้อย่างเดียว |
| GitHub App ของ Cloudflare | เข้าถึงเฉพาะ repo นี้ (Only select repositories) | หลักสิทธิ์น้อยที่สุด |

**ข้อควรระวังเมื่อแก้หน้าเว็บ:** ถ้าแก้เนื้อหาใน `<style>` หรือ `<script>` ของ `index.html` ต้องคำนวณ sha256 ใหม่แล้วอัปเดตใน `public/_headers` ไม่อย่างนั้นเบราว์เซอร์จะไม่โหลด style หรือ script นั้น

```bash
python -c "import re,hashlib,base64;s=open('public/index.html',encoding='utf8').read();[print(t,base64.b64encode(hashlib.sha256(m.encode()).digest()).decode()) for t in ('style','script') for m in re.findall(f'<{t}>(.*?)</{t}>',s,re.S)]"
```

## พัฒนาต่อ

1. แก้ไฟล์ใน branch ใหม่ แล้วเปิด Pull Request
2. รอ CI ✓ และเปิด Preview URL ที่ Cloudflare แนบมาใน PR
3. Merge เข้า `main` เพื่อ deploy ขึ้น production
4. ลบ branch หลัง merge เพื่อไม่ให้มี Preview เก่าค้าง
