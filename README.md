# Universal Video Ad Skipper & Cleaner

<p align="center">
  <b>ส่วนขยายและสคริปต์บล็อก/ข้ามโฆษณาวิดีโออัตโนมัติ สำหรับเว็บดูหนัง อนิเมะ คลิป และสตรีมมิ่ง</b><br>
  โหลดคลิปหลักทันที 0 วินาที | ตัดโฆษณา Pre-roll 4 ตัวซ้อน | ซ่อนป้ายแบนเนอร์กวนใจ | บล็อกป๊อปอัปเว็บพนัน
</p>

---

## ✨ คุณสมบัติเด่น (Features)

- ⚡ **ข้ามโฆษณาในตัวเล่นวิดีโอ 0 วินาที:** ไม่ต้องรอเลขนับถอยหลัง สลับเข้าสู่วิดีโอหลักทันที (รองรับ Kokora Player, JWPlayer, Upnerd, Lumierecore)
- 🛡️ **เจาะลึกผ่าน iframe ทุกระดับ (`all_frames`):** ทำงานได้สมบูรณ์แม้ตัวเล่นจะถูกฝังซ้อน iframe หลายชั้น
- 🎯 **ปลดล็อกระบบ Preroll Gate และ Click-Jacking Overlay:** บายพาสหน้าต่างครอบก่อนดูคลิป (`#first-gate`, `#play-overlay`, `.overlay`, `div[id^="overlay-"]`)
- 🧹 **ลบแบนเนอร์รอบตัวเล่น (Clean UI):** ซ่อนปุ่มกระพริบ ป๊อปอัปหน้าต่างลอย (`#light`, `.white_content*`), ป้ายโฆษณาแนวตั้งซ้าย-ขวา, และแบนเนอร์ภาพเว็บพนันรอบเว็บ
- 🚫 **บล็อกป๊อปอัป / ดักคลิก (Anti-Popup):** ป้องกันการแอบเปิดหน้าต่างเว็บพนันหรือลิงก์แปลกปลอมในแท็บใหม่เมื่อกดที่ตัวเล่นวิดีโอ
- 📦 **เลือกติดตั้งได้ 2 รูปแบบ:** ติดตั้งเป็น **Browser Extension (Manifest V3)** โดยตรง หรือติดตั้งผ่าน **Tampermonkey Userscript**

---

## 🌐 ตัวเล่นและเว็บไซต์ที่รองรับ (Supported Players & Sites)

| ระบบเครื่องเล่น / เว็บไซต์ | รูปแบบโฆษณา | วิธีการจัดการของส่วนขยาย |
| :--- | :--- | :--- |
| **Kokora Player (`kokora.js`)**<br>*(เช่น `suba-anime.com`, `anime-suba.co` และเว็บอนิเมะ/ดูหนัง)* | โฆษณาวิดีโอเว็บพนัน 4 ตัวซ้อน, เลเยอร์ดักคลิก `.overlay`, ปุ่มนับเวลา `.skip-btn`, ป๊อปอัป `#light` | Hook เข้าที่ `jwplayer` สั่งข้ามคิวโฆษณา 4 ตัวทันทีใน 0 วินาที เข้าสู่ iframe คลิปจริงโดยตรง พร้อมลบเลเยอร์ดักคลิก |
| **JWPlayer VAST / Preroll**<br>*(เว็บดูหนังและอนิเมะทั่วไป)* | โฆษณา VAST XML, ป้ายแบนเนอร์คั่นก่อนเล่น, Ad Schedule | Hook ลบ `config.advertising`, `config.adschedule` ออกตั้งแต่ต้นทาง และดักจับเหตุการณ์ `adPlay` สั่ง `skipAd()` อัตโนมัติ |
| **Upnerd Player (`player.upnerd.net`)**<br>*(เช่น inwporn.co และเว็บในเครือ)* | วิดีโอโฆษณา 1-4 ตัว, ปุ่ม "ข้ามโฆษณาใน 3 วิ", ปุ่ม "สมัครสมาชิก กด!" | ดักจับ API `jsonads` / `linkads` ทำให้ตัวเล่นข้ามไปเล่นคลิปหลักทันที |
| **Lumierecore Player (`lumierecore.com`)**<br>*(เช่น คลิปหลุด.com, ดูคลิป.com ฯลฯ)* | โฆษณา JWPlayer Pre-roll Playlist, ปุ่ม `#skip_btn`, ป้าย `#x9q` | Hook ค่า `PLAYER_PRE_PLAYLIST_ENABLED = false` ตัดคิวโฆษณาตั้งแต่โหลดหน้า |
| **Preroll Gate System**<br>*(เช่น ดูคลิปโป๊.com, play2porn)* | ป้ายปิดกั้น `#first-gate`, หน้ากากครอบ `#play-overlay`, วิดีโอสปอนเซอร์ | ปิดการแสดงผล Gate ทันที และบังคับแสดง `#main-video-container` โดยอัตโนมัติ |
| **เครื่องเล่นวิดีโอทั่วไป (HTML5 / JWPlayer / Fluid / Dood)** | โฆษณานับถอยหลัง, ปุ่ม "ข้ามโฆษณา / Skip Ad" | ตรวจจับปุ่มข้ามทันทีที่โผล่มา และเร่งความเร็วคลิปโฆษณา 16x ไปยังวินาทีสุดท้าย |

---

## 🚀 วิธีการติดตั้ง (Installation)

### วิธีที่ 1: ติดตั้งเป็น Browser Extension (แนะนำ - ไม่ต้องใช้ Tampermonkey)

รองรับ **Google Chrome**, **Microsoft Edge**, **Brave**, **Opera** และเบราว์เซอร์ Chromium ทั้งหมด:

1. ดาวน์โหลดหรือ Clone repository นี้ลงในเครื่องของคุณ:
   ```bash
   git clone https://github.com/engasnm111/universal-bypass.git
   ```
2. เปิดเบราว์เซอร์แล้วไปที่หน้าจัดการส่วนขยาย:
   - **Chrome / Brave:** พิมพ์ `chrome://extensions` ในช่อง URL
   - **Edge:** พิมพ์ `edge://extensions` ในช่อง URL
3. เปิดสวิตช์ **"โหมดนักพัฒนา" (Developer mode)** ที่มุมบนขวา
4. กดที่ปุ่ม **"โหลดส่วนขยายที่แยกไฟล์แล้ว" (Load unpacked)** ที่มุมซ้ายบน
5. เลือกโฟลเดอร์ **`extension`** ที่อยู่ภายในโปรเจกต์นี้:
   ```text
   E:\universal-bypass\extension
   ```
6. เสร็จสิ้น! ส่วนขยายจะเริ่มทำงานโดยอัตโนมัติบนทุกเว็บไซต์ที่รองรับ

---

### วิธีที่ 2: ติดตั้งผ่าน Tampermonkey (Userscript)

หากคุณติดตั้งส่วนขยาย **Tampermonkey** หรือ **Violentmonkey** อยู่แล้ว:

1. เปิด **Dashboard** ของ Tampermonkey
2. กดแท็บ **`+` (สร้างสคริปต์ใหม่)**
3. คัดลอกโค้ดทั้งหมดจากไฟล์ [`userscript/video-ad-skipper.user.js`](userscript/video-ad-skipper.user.js) ไปวางแทนที่
4. กด **Ctrl + S** เพื่อบันทึก

---

## 📁 โครงสร้างโปรเจกต์ (Project Structure)

```text
universal-bypass/
├── extension/                       # ไฟล์ส่วนขยายสำหรับเบราว์เซอร์ (Manifest V3)
│   ├── manifest.json                # กำหนดค่า Extension (Manifest V3)
│   ├── content.js                   # สคริปต์หลักที่รันใน MAIN World เพื่อดักโฆษณา
│   ├── styles.css                   # สไตล์ชีตสำหรับซ่อนแบนเนอร์และเลเยอร์โฆษณา
│   └── icons/                       # ไอคอนส่วนขยาย (16x16, 48x48, 128x128)
│       ├── icon16.png
│       ├── icon48.png
│       └── icon128.png
├── userscript/                      # สคริปต์สำหรับ Tampermonkey
│   └── video-ad-skipper.user.js     # Userscript ตัวเต็มพร้อม Metadata
├── .gitignore
├── LICENSE                          # สิทธิ์การใช้งานแบบ MIT
└── README.md                        # เอกสารแนะนำการใช้งาน
```

---

## 🛠️ รายละเอียดการทำงานเชิงเทคนิค (How It Works)

1. **MAIN World Execution:** สคริปต์ทำงานในระดับ Main JavaScript Context ของเว็บที่จุดเริ่มต้น (`document_start`) เพื่อให้สามารถเข้าถึงและดักจับการทำงานของตัวเล่นวิดีโอได้ก่อนที่โค้ดโฆษณาจะทำงาน
2. **Global JWPlayer & Kokora Hooking:** ดักจับ `window.jwplayer` ตั้งแต่เริ่มโหลดหน้าเว็บ ตัด Ad Schedule ของ VAST/Preroll และสำหรับ Kokora Player จะดักจับ `config.sources` ที่มีป้าย `AD` หรือลิงก์โฆษณาเพื่อสั่งข้ามลูปโฆษณาทันทีไปยังวิดีโอหลัก
3. **Network Request Neutralization:** ดักฟังก์ชัน `window.fetch` และ `XMLHttpRequest` หากตรวจพบ URL ของเซิร์ฟเวอร์โฆษณาจะตอบกลับด้วยอ็อบเจกต์ว่างเปล่า (`{}`) ทำให้เครื่องเล่นมองว่าไม่มีโฆษณาในคิว
4. **Player Variable Hooking:** ใช้ `Object.defineProperty` ดักจับตัวแปรคอนฟิกของระบบตัวเล่น เช่น `PLAYER_PRE_PLAYLIST_ENABLED` เพื่อป้องกันการโหลดเพลย์ลิสต์โฆษณา
5. **DOM Mutation & Smart Visibility Detection:** ตรวจสอบปุ่มข้ามโฆษณาทั้งหมดในหน้าเว็บ ปลดล็อกสถานะ `disabled` และสั่งคลิกโดยไม่ต้องรอเวลา พร้อมลบเลเยอร์ดักคลิก (`.overlay`) และเร่งความเร็ววิดีโอโฆษณาที่มีความยาวสั้น

---

## 📜 ข้อกำหนดและสิทธิ์การใช้งาน (License)

โปรเจกต์นี้เผยแพร่ภายใต้สัญญาอนุญาต [MIT License](LICENSE) จัดทำขึ้นเพื่อการศึกษาและการปรับปรุงประสบการณ์การท่องเว็บของผู้ใช้ทั่วไป
