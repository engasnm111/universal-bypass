# Universal Video Ad Skipper & Cleaner

[English](README.md) | **ภาษาไทย**

[![CI](https://github.com/engasnm111/universal-bypass/actions/workflows/ci.yml/badge.svg)](https://github.com/engasnm111/universal-bypass/actions/workflows/ci.yml)
[![Latest Release](https://img.shields.io/github/v/release/engasnm111/universal-bypass)](https://github.com/engasnm111/universal-bypass/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

ส่วนขยายเบราว์เซอร์ (Manifest V3) และสคริปต์ Tampermonkey สำหรับข้ามโฆษณาวิดีโอ pre-roll บายพาสหน้าต่างบังคับปิดตัวบล็อกโฆษณา ดักคำขอโฆษณา HTML/VAST ซ่อนแบนเนอร์เว็บพนัน และบล็อกป๊อปอัปบนเว็บสตรีมมิ่ง

## คุณสมบัติหลัก

- ข้ามโฆษณาวิดีโอ pre-roll ทันทีด้วยการลบ ad schedule จำลองคำตอบ VAST/VMAP ปลดล็อกปุ่มนับถอยหลังที่ถูก `disabled` และเร่งคลิปโฆษณาสั้นที่ 16x
- ทำงานใน `MAIN` world ครอบคลุมทุก iframe ซ้อน (`all_frames: true` และ `match_about_blank: true` ในส่วนขยาย) ตั้งแต่ `document_start`
- ปิดหน้าต่างแบนเนอร์คั่นก่อนเล่นวิดีโอ (`#banners`) และปุ่มปิดแบนเนอร์ลอยได้แม้ `<video>` ยังไม่ถูกสร้าง
- ดักคำขอ `fetch` และ `XMLHttpRequest` สำหรับชิ้นส่วนแบนเนอร์ `/ads/player-*.html` คำขอ VAST/VMAP API โฆษณาวิดีโอ และสคริปต์ตรวจจับ AdBlock โดยตอบกลับ `200 OK` แบบว่าง
- บายพาสระบบ DeBlocker และ Anti-DevTools ด้วยการล็อกแฟล็ก สร้าง element หลอก จำลองตัวตรวจจับ DevTools และล้างโมดัลกับคลาสเบลอหน้าจอ
- ซ่อนแถบแบนเนอร์ซ้าย-ขวา-บน-ล่าง กล่องโปรโมชันใต้ตัวเล่น และกรอบแบนเนอร์คงที่ โดยไม่กระทบกรอบ player facade
- ตรวจสอบลิงก์โฆษณาและลิงก์ย่อที่ hostname แทนการใช้ substring ของ URL ตรวจซ้ำเมื่อลิงก์ดักคลิกที่ถูกนำกลับมาใช้เปลี่ยน `href` หรือ `display` และบล็อก `window.open` ที่ชี้ไปยังโดเมนโฆษณา
- ไม่คลิกปุ่มบนหน้าที่ไม่มี `<video>` และเว้นลิงก์ช่วยการเข้าถึง (`Skip to content`) รวมถึงปุ่มกรอหรือข้ามช่วงเนื้อหา (`Skip forward`, `Skip backward`, `Skip Intro`)
- มีทั้งส่วนขยาย Manifest V3 และ userscript ที่สร้างจากโค้ดต้นฉบับชุดเดียวกัน

## รูปแบบตัวเล่นและโฆษณาที่รองรับ

| รูปแบบระบบ | ลักษณะโฆษณา | วิธีจัดการ |
| :--- | :--- | :--- |
| ตัวเล่นที่ห่อด้วยคิวโฆษณาหลายคลิป | โมดัลแบนเนอร์คั่นก่อนเล่น คลิปสปอนเซอร์ MP4 หลายคลิปต่อเนื่อง เลเยอร์ดักคลิก (`#click`) ที่นำกลับมาใช้ซ้ำ ปุ่ม `#skip` ที่ติด `disabled` | ปิดโมดัล `#banners` ก่อน `<video>` โหลด ซ่อน `#click` ใหม่ทุกครั้งที่เปลี่ยน `href` หรือ `display` ปลดล็อกและคลิก `#skip` เร่งคลิปโฆษณา และตรวจซ้ำใน 80ms |
| JWPlayer แบบ VAST / Preroll | คอนฟิก `advertising`, `adschedule`, `schedule`, แท็ก VAST XML และอีเวนต์ `adPlay` | ครอบ `window.jwplayer` ด้วย `Proxy` ลบคอนฟิกโฆษณาใน `setup()` สั่ง `complete` เมื่อเป็นแหล่งโฆษณา และเรียก `skipAd()` เมื่อเกิดอีเวนต์โฆษณา |
| ตัวเล่นมาตรฐาน VAST / VMAP | คำขอที่มี path segment หรือ query key ของ VAST/VMAP/ad-tag | ตอบกลับ `<VAST version="3.0"></VAST>` หรือ `Document` ตาม `responseType` โดยปล่อยคำขอ `arraybuffer` และ `blob` ผ่านตามปกติ |
| ตัวโหลดช่องแบนเนอร์ HTML แบบไดนามิก | คำขอ `fetch` หรือ XHR ไปยัง `/ads/player-*.html` เพื่อเติมแบนเนอร์รอบตัวเล่น | ตอบกลับ HTML ว่างสถานะ `200 OK` เพื่อให้สคริปต์ของหน้าเว็บลบช่องโฆษณาออกเอง ร่วมกับกฎ CSS |
| API โฆษณา JSON และแฟล็ก preroll | ตัวแปรเปิดคิวเพลย์ลิสต์โฆษณาและ endpoint โฆษณาวิดีโอ | ล็อก `PLAYER_PRE_PLAYLIST_ENABLED` เป็น `false` และคืน `{}` สำหรับ endpoint ที่ตรงเงื่อนไข |
| แถบแบนเนอร์ลอย กล่องโปรโมชัน และกรอบโฆษณาคงที่ | แถบซ้าย-ขวา-ล่าง ตารางแบนเนอร์บน-ล่าง กล่องโปรโมชันใต้ตัวเล่น และแบนเนอร์เว็บพนัน | ซ่อนด้วย CSS และยุบกรอบ wrapper เฉพาะกรณีที่ทุกลิงก์ภายในเป็นโฆษณาและไม่มีข้อความปกติอยู่ด้านนอก |
| ระบบบังคับปิด AdBlock / Anti-DevTools | โมดัลเบลอหน้าจอของ `mdpDeBlocker` การยิง probe `adsbygoogle.js` และการตรวจจับ `devtoolsDetector` | ล็อก `mdpDeBlockerDestroyer` เป็น `true` สร้าง `#mdp-deblocker-ads` จำลอง `devtoolsDetector` ตอบ probe หลอก และล้างโมดัลเบลอ |
| ตัวเล่น HLS โดยตรงที่ไม่มีโฆษณา | โหลดสตรีมหลักผ่าน facade หรือ iframe ซ้อนพร้อมปุ่มกรอและข้ามอินโทร | ไม่ซ่อน container ของ facade และไม่คลิกปุ่มควบคุมการเล่นหรือ skip link |

## การติดตั้ง

### ส่วนขยายเบราว์เซอร์ (Chrome, Edge, Brave, Opera)

1. ดาวน์โหลดไฟล์ `universal-bypass-extension-vX.Y.Z.zip` จากหน้า [Release ล่าสุด](https://github.com/engasnm111/universal-bypass/releases/latest) แล้วแตกไฟล์ไว้ในโฟลเดอร์ที่ต้องการ
   - หาก clone repository มาแล้ว สามารถเลือกโฟลเดอร์ `extension` ได้โดยตรง
2. เปิด `chrome://extensions` (หรือ `edge://extensions`)
3. เปิด **Developer mode (โหมดนักพัฒนา)**
4. กด **Load unpacked (โหลดส่วนขยายที่แตกไฟล์แล้ว)** แล้วเลือกโฟลเดอร์ที่มีไฟล์ `manifest.json` อยู่ด้านใน
   - ต้องเลือกโฟลเดอร์ที่แตกไฟล์แล้ว ไม่ใช่เลือกไฟล์ `.zip` โดยตรง

### Tampermonkey / Violentmonkey Userscript

- ลิงก์ติดตั้งตรง: [video-ad-skipper.user.js](https://raw.githubusercontent.com/engasnm111/universal-bypass/main/userscript/video-ad-skipper.user.js)
- การติดตั้งแบบวางโค้ดเอง:
  1. เปิด Dashboard ของ Tampermonkey แล้วกดสร้างสคริปต์ใหม่ (`+`)
  2. ลบโค้ดตัวอย่างทั้งหมด แล้ววางเนื้อหาจาก [`userscript/video-ad-skipper.user.js`](userscript/video-ad-skipper.user.js)
  3. ตรวจว่าบรรทัดสุดท้ายคือ `})();` แล้วบันทึก

สคริปต์กำหนด `@updateURL` และ `@downloadURL` ชี้ไปยัง branch `main` ทำให้ Tampermonkey ตรวจอัปเดตอัตโนมัติได้

### Android

Chrome และ Edge รุ่นปกติบน Android ไม่รองรับการโหลด unpacked extension ให้ใช้เบราว์เซอร์ฐาน Chromium ที่รองรับส่วนขยายหรือ userscript (ต้องเป็น Chromium 111 ขึ้นไปเพราะใช้ `world: "MAIN"`)

- **ติดตั้งเป็นส่วนขยาย:** ดาวน์โหลดและแตกไฟล์ `.zip` จาก Release เปิด `chrome://extensions` เปิด **Developer mode** กด **Load unpacked** แล้วเลือกโฟลเดอร์ที่มี `manifest.json` การเลือกไฟล์ `.zip` โดยตรงจะไม่ทำงาน และบางเบราว์เซอร์บนมือถืออาจล้างส่วนขยายชั่วคราวเมื่อปิดแอป
- **ติดตั้งผ่าน Tampermonkey (5.3+):** เปิด **Developer mode** ในหน้าจัดการส่วนขยายของเบราว์เซอร์ เปิด **Allow User Scripts** ในตั้งค่า Tampermonkey แล้วติดตั้งจากลิงก์ raw หรือวางโค้ดทั้งหมดเอง ทั้งนี้ userscript แทน `match_about_blank` ของส่วนขยายไม่ได้ จึงแนะนำให้ใช้ส่วนขยายหากตัวเล่นอยู่ใน `about:blank` iframe

## การพัฒนาและทดสอบ

ต้องใช้ Node.js 22 ขึ้นไป (ไม่มี dependency ภายนอก)

```bash
npm run sync        # สร้าง userscript/video-ad-skipper.user.js จาก extension/
npm run check:sync  # ตรวจสอบว่า extension/ และ userscript/ ตรงกัน
npm test            # รันชุดทดสอบ unit และ DOM simulation ของทั้งสองฝั่ง
npm run verify      # รัน check:sync และ test
npm run package     # สร้างไฟล์ zip, สำเนา userscript และ SHA256SUMS.txt ใน dist/
```

GitHub Actions จะรัน `check:sync`, `test`, `package` และ `unzip -t` ทุกครั้งที่ push หรือเปิด PR เข้า `dev` และ `main` เมื่อ push tag `vX.Y.Z` ที่ตรงกับเวอร์ชันใน `extension/manifest.json` ระบบจะสร้าง GitHub Release พร้อมแนบไฟล์ zip, userscript และ checksum ให้อัตโนมัติ

## โครงสร้างโปรเจกต์

```text
universal-bypass/
├── .github/workflows/
│   ├── ci.yml                       # ตรวจสอบ sync ทดสอบ และตรวจความสมบูรณ์ของไฟล์ zip
│   └── release.yml                  # สร้าง GitHub Release อัตโนมัติเมื่อ push tag v*.*.*
├── extension/                       # ส่วนขยายเบราว์เซอร์ Manifest V3
│   ├── manifest.json                # ไฟล์ตั้งค่าส่วนขยาย (all_frames, MAIN world)
│   ├── content.js                   # สคริปต์หลักสำหรับข้ามโฆษณา ดักคำขอ และล้างหน้าเว็บ
│   ├── styles.css                   # กฎ CSS สำหรับซ่อนเลเยอร์และแบนเนอร์โฆษณา
│   └── icons/                       # ไอคอนส่วนขยาย (16, 48, 128)
├── scripts/
│   ├── sync-userscript.mjs          # สร้าง userscript จากโค้ดใน extension/
│   └── package-extension.mjs        # บรรจุไฟล์ zip และสร้าง SHA256SUMS.txt
├── tests/
│   └── engine.test.mjs              # ชุดทดสอบ unit, network mock, DOM และ packaging
├── userscript/
│   └── video-ad-skipper.user.js     # ไฟล์ userscript ที่สร้างอัตโนมัติ
├── package.json                     # สคริปต์ npm แบบไร้ dependency
├── LICENSE                          # สัญญาอนุญาต MIT
├── README.md                        # เอกสารภาษาอังกฤษ (ค่าเริ่มต้น)
└── README.th.md                     # เอกสารภาษาไทย
```

## หลักการทำงาน

1. **ทำงานใน `MAIN` world ตั้งแต่ต้น:** `styles.css` และ `content.js` ทำงานที่ `document_start` ในบริบท JavaScript หลักของทุกเฟรมก่อนสคริปต์ตัวเล่นเริ่มทำงาน
2. **Global hooks:** ล็อก `mdpDeBlockerDestroyer` และ `PLAYER_PRE_PLAYLIST_ENABLED` จำลอง `devtoolsDetector` สร้าง `#mdp-deblocker-ads` และครอบ `window.jwplayer` ด้วย `Proxy`
3. **ดักคำขอเครือข่าย:** ครอบ `window.fetch` และ `XMLHttpRequest` เพื่อคืนคำตอบว่าง `200 OK` สำหรับชิ้นส่วนแบนเนอร์ HTML โพรบตรวจจับ AdBlock แท็ก VAST/VMAP และ API โฆษณา โดยจัดรูปแบบข้อมูลตาม `responseType`
4. **ล้างโฆษณาก่อนและระหว่างเล่นวิดีโอ:** ปิดโมดัล `#banners` และปุ่มปิดแบนเนอร์ตั้งแต่ก่อนมี `<video>` ซ่อนลิงก์ overlay ซ้ำเมื่อ `href` หรือ `display` เปลี่ยน ยุบ wrapper ที่เป็นโฆษณาล้วน คลิกปุ่มข้ามที่ไม่ใช่ปุ่มกรอหรือข้ามอินโทร และเร่งคลิปโฆษณาที่มี `duration` จำกัด
5. **บล็อกป๊อปอัปตาม hostname:** กรอง `window.open` และการซ่อนลิงก์จากชื่อ hostname และ label เพื่อให้ลิงก์ปกติที่มีคำอย่าง `bet` หรือ `slot` ใน path หรือ query ยังทำงานตามปกติ

## สัญญาอนุญาต

เผยแพร่ภายใต้ [MIT License](LICENSE)
